import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import { OrderService } from 'src/modules/orders/application/services/order.service';
import { checkoutSchema, type CheckoutDto } from './shop.schemas';

@ApiTags('orders')
@ApiBearerAuth()
@Controller()
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post('orders/checkout')
  @HttpCode(201)
  @ApiOperation({ summary: 'Create order from cart' })
  checkout(@CurrentUser() user: { id: string }, @Body({ schema: checkoutSchema }) body: CheckoutDto) {
    return this.orderService.checkout(user.id, body.addressSnapshot ?? null, body.idempotencyKey);
  }

  @Get('orders')
  @ApiOperation({ summary: 'List my orders' })
  list(@CurrentUser() user: { id: string }) {
    return this.orderService.listMine(user.id);
  }

  @Get('orders/:id')
  @ApiOperation({ summary: 'Order detail (owner)' })
  detail(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.orderService.getMine(user.id, id);
  }
}