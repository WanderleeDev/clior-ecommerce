import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { EmailVerificationService, Public, TokenService } from '@nestjs/authentication';
import type { Request, Response } from 'express';
import { CredentialsService } from '../../../../application/services/credentials.service';
import { signUpSchema, signInSchema, type SignUpDto, type SignInDto } from './auth.schemas';

const REFRESH_COOKIE = 'refresh_token';

function setRefreshCookie(res: Response, token: string, secure: boolean) {
  res.cookie(REFRESH_COOKIE, token, { httpOnly: true, secure, sameSite: 'lax', path: '/auth', maxAge: 1000 * 60 * 60 * 24 * 30 });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, { path: '/auth' });
}

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly tokenService: TokenService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly config: ConfigService,
  ) {}

  private get isProd(): boolean {
    return this.config.get<string>('NODE_ENV') === 'production';
  }

  @Post('sign-up')
  @HttpCode(201)
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User created' })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    const user = await this.credentialsService.register(body.email, body.password, body.name);
    // Create profile in user-service (sync HTTP for practice)
    const userServiceUrl = this.config.get<string>('USER_SERVICE_URL', 'http://localhost:3002');
    try {
      await fetch(`${userServiceUrl}/internal/profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, name: body.name ?? user.email.split('@')[0] }),
      });
    } catch {
      // best-effort: profile creation must not block registration
    }

    // Queue the email-verification link (best-effort). The handler persists the
    // token and publishes the event that notification-service delivers via Resend.
    try {
      await this.emailVerificationService.send(user);
    } catch {
      // best-effort: the account is already created; resend is available later.
    }

    return { id: user.id, email: user.email, name: user.name };
  }

  @Post('sign-in')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in (issues access token + refresh cookie)' })
  @ApiResponse({ status: 200, description: 'Access token issued, refresh cookie set' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async signIn(@Body({ schema: signInSchema }) body: SignInDto, @Res({ passthrough: true }) res: Response) {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) throw new UnauthorizedException('Invalid email or password');
    const result = await this.tokenService.issue(user.id, { method: 'password', claims: { amr: ['pwd'] } });
    setRefreshCookie(res, result.refreshToken, this.isProd);
    return { accessToken: result.accessToken, expiresIn: result.expiresIn };
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Logout (revoke refresh token family + clear cookie)' })
  @ApiResponse({ status: 204, description: 'Logged out' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = (req as any).cookies?.[REFRESH_COOKIE];
    if (refreshToken) {
      try { await this.tokenService.revoke(refreshToken); } catch { /* ignore */ }
    }
    clearRefreshCookie(res);
  }
}