import { Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, TokenService } from '@nestjs/authentication';
import type { Request, Response } from 'express';

const REFRESH_COOKIE = 'refresh_token';

function setRefreshCookie(res: Response, token: string, secure: boolean) {
  res.cookie(REFRESH_COOKIE, token, { httpOnly: true, secure, sameSite: 'lax', path: '/auth', maxAge: 1000 * 60 * 60 * 24 * 30 });
}

@ApiTags('auth')
@Public()
@Controller('auth/token')
export class TokensController {
  constructor(private readonly tokenService: TokenService, private readonly config: ConfigService) {}

  private get isProd(): boolean {
    return this.config.get<string>('NODE_ENV') === 'production';
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Refresh access token using refresh cookie' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = (req as { cookies?: Record<string, string> }).cookies?.[REFRESH_COOKIE];
    if (!refreshToken) throw new UnauthorizedException('Missing refresh token');
    const result = await this.tokenService.refresh(refreshToken);
    setRefreshCookie(res, result.refreshToken, this.isProd);
    return { accessToken: result.accessToken, expiresIn: result.expiresIn };
  }
}