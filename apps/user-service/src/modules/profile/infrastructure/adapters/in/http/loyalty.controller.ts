import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import { LoyaltyService } from 'src/modules/profile/application/services/loyalty.service';
import { redeemSchema, type RedeemDto } from './loyalty.schemas';

@ApiTags('loyalty')
@ApiBearerAuth()
@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly loyalty: LoyaltyService) {}

  @Get()
  @ApiOperation({ summary: 'Huella points balance' })
  balance(@CurrentUser() user: { id: string }) {
    return this.loyalty.getAccount(user.id);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Points history' })
  transactions(@CurrentUser() user: { id: string }) {
    return this.loyalty.listTransactions(user.id);
  }

  @Post('redeem')
  @HttpCode(200)
  @ApiOperation({ summary: 'Redeem points for a discount' })
  redeem(@CurrentUser() user: { id: string }, @Body({ schema: redeemSchema }) body: RedeemDto) {
    return this.loyalty.redeem(user.id, body.points, { orderId: body.orderId });
  }
}