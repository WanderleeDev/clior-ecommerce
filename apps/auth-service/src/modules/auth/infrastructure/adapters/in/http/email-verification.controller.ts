import { BadRequestException, Body, ConflictException, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, EmailVerificationService, Public } from '@nestjs/authentication';
import { z } from 'zod';
import type { User } from '../../../../domain/models/user';

const tokenSchema = z.object({ token: z.string() });
type TokenDto = z.infer<typeof tokenSchema>;

@ApiTags('auth')
@Controller('auth/email')
export class EmailVerificationController {
  constructor(private readonly emailVerificationService: EmailVerificationService) {}

  @Public()
  @Post('verify')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify email with token from link' })
  @ApiResponse({ status: 200, description: 'Email verified' })
  @ApiResponse({ status: 400, description: 'Invalid or expired link' })
  async verify(@Body('token') token: string) {
    const verified = await this.emailVerificationService.verify(token);
    if (!verified) throw new BadRequestException('Invalid or expired link');
    return { email: verified.email, emailVerified: true };
  }

  @Post('verification')
  @HttpCode(202)
  @ApiOperation({ summary: 'Resend verification link (authenticated)' })
  @ApiResponse({ status: 202, description: 'Link sent' })
  @ApiResponse({ status: 409, description: 'Already verified' })
  async resend(@CurrentUser() user: User) {
    if (user.emailVerified) throw new ConflictException('Email already verified');
    await this.emailVerificationService.send(user);
  }
}