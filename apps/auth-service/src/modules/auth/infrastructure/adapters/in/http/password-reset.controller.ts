import { BadRequestException, Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PasswordResetService, Public } from '@nestjs/authentication';
import { z } from 'zod';

const emailSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({ token: z.string(), password: z.string().min(8).max(128) });
type EmailDto = z.infer<typeof emailSchema>;
type ResetDto = z.infer<typeof resetSchema>;

@ApiTags('auth')
@Public()
@Controller('auth/password')
export class PasswordResetController {
  constructor(private readonly passwordResetService: PasswordResetService) {}

  @Post('forgot')
  @HttpCode(202)
  @ApiOperation({ summary: 'Request password reset link' })
  @ApiResponse({ status: 202, description: 'Request accepted (no enumeration)' })
  forgot(@Body({ schema: emailSchema }) body: EmailDto) {
    this.passwordResetService.request(body.email);
  }

  @Post('reset')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reset password with token' })
  @ApiResponse({ status: 200, description: 'Password reset' })
  @ApiResponse({ status: 400, description: 'Invalid or expired link' })
  async reset(@Body({ schema: resetSchema }) body: ResetDto) {
    const result = await this.passwordResetService.reset(body.token, body.password, { signIn: false });
    if (!result) throw new BadRequestException('Invalid or expired link');
    return { ok: true };
  }
}