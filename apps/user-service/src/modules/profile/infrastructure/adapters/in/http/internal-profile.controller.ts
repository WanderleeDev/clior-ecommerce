import { Body, Controller, HttpCode, Post } from '@nestjs/common';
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
}