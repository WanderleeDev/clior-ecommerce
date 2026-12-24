import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { ProfileService } from 'src/modules/profile/application/services/profile.service';
import { internalProfileSchema, type InternalProfileDto } from './profile.schemas';

@ApiTags('internal')
@Public()
@Controller('internal/profiles')
export class InternalProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Internal: create profile (called by auth-service)' })
  async create(@Body({ schema: internalProfileSchema }) body: InternalProfileDto) {
    return this.profileService.create(body.userId, body.name);
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Internal: get profile display data (service-to-service)' })
  async getOne(@Param('userId') userId: string) {
    const profile = await this.profileService.get(userId);
    return profile ? { userId: profile.userId, name: profile.name } : { userId, name: null };
  }
}
