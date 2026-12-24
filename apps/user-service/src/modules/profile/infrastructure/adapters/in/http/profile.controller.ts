import { Body, Controller, Get, HttpCode, NotFoundException, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '@nestjs/authentication';
import { ProfileService } from 'src/modules/profile/application/services/profile.service';
import { updateProfileSchema, type UpdateProfileDto } from './profile.schemas';

@ApiTags('profile')
@ApiBearerAuth()
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async get(@CurrentUser() user: { id: string }) {
    const profile = await this.profileService.get(user.id);
    if (!profile) throw new NotFoundException('Profile not found');
    return {
      userId: profile.userId,
      name: profile.name,
      petType: profile.petType,
      memberSince: profile.createdAt,
    };
  }

  @Patch()
  @HttpCode(200)
  @ApiOperation({ summary: 'Update profile (name, petType)' })
  @ApiResponse({ status: 200, description: 'Updated profile' })
  async update(@CurrentUser() user: { id: string }, @Body({ schema: updateProfileSchema }) body: UpdateProfileDto) {
    const profile = await this.profileService.update(user.id, body);
    if (!profile) throw new NotFoundException('Profile not found');
    return { userId: profile.userId, name: profile.name, petType: profile.petType, memberSince: profile.createdAt };
  }
}