import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '@nestjs/authentication';
import { SubscriptionService } from 'src/modules/subscriptions/application/services/subscription.service';
import { checkoutSchema, type CheckoutDto } from './subscription.schemas';

@ApiTags('subscriptions')
@Controller()
export class SubscriptionController {
  constructor(private readonly service: SubscriptionService) {}

  @Get('tiers')
  @Public()
  @ApiOperation({ summary: 'List subscription tiers' })
  listTiers() {
    return this.service.listTiers();
  }

  @Get('subscriptions/me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Current user subscription' })
  mySub(@CurrentUser() user: { id: string }) {
    return this.service.getMySubscription(user.id);
  }

  @Post('subscriptions/checkout')
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Polar checkout session' })
  checkout(@CurrentUser() user: { id: string }, @Body({ schema: checkoutSchema }) body: CheckoutDto) {
    return this.service.createCheckout(user.id, body.email, body.tierId, body.successUrl ?? 'http://localhost:4200/cuenta');
  }

  @Post('subscriptions/portal-link')
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Polar Customer Portal URL to manage/cancel subscription' })
  portalLink(@CurrentUser() user: { id: string }) {
    return this.service.createPortalLink(user.id);
  }
}