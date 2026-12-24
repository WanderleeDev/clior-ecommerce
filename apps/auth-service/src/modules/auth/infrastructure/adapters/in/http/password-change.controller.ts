import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { PasswordChangeService } from 'src/modules/auth/application/services/password-change.service';

const changeSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});
type ChangeDto = z.infer<typeof changeSchema>;

@ApiTags('auth')
@ApiBearerAuth()
@Controller('auth/password')
export class PasswordChangeController {
  constructor(private readonly passwordChange: PasswordChangeService) {}

  @Post('change')
  @HttpCode(200)
  @ApiOperation({ summary: 'Change password (authenticated, requires current password)' })
  @ApiResponse({ status: 200, description: 'Password changed' })
  @ApiResponse({ status: 400, description: 'Current password incorrect or policy violation' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async change(@CurrentUser() user: { id: string }, @Body({ schema: changeSchema }) body: ChangeDto) {
    await this.passwordChange.change(user.id, body.currentPassword, body.newPassword);
    return { ok: true };
  }
}
