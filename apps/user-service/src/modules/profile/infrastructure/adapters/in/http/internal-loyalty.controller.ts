import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { LoyaltyService } from 'src/modules/profile/application/services/loyalty.service';
import { internalEarnSchema, type InternalEarnDto } from './loyalty.schemas';

@ApiTags('internal')
@Public()
@Controller('internal/loyalty')
export class InternalLoyaltyController {
  constructor(private readonly loyalty: LoyaltyService) {}

  @Post('earn')
  @HttpCode(201)
  @ApiOperation({ summary: 'Internal: award Huella points after a paid order' })
  earn(@Body({ schema: internalEarnSchema }) body: InternalEarnDto) {
    return this.loyalty.earn(body.userId, body.basePoints, { tier: body.tier, orderId: body.orderId });
  }
}