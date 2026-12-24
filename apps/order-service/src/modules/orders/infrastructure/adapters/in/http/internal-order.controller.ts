import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import { OrderService } from '../../../../application/services/order.service';

const verifySchema = z.object({
  userId: z.string().min(1),
  productId: z.string().min(1),
});

@ApiTags('internal')
@Public()
@Controller('internal/orders')
export class InternalOrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post('verify-purchase')
  @HttpCode(200)
  @ApiOperation({ summary: 'Service-to-service: check if user bought a product' })
  verify(@Body({ schema: verifySchema }) body: z.infer<typeof verifySchema>) {
    return this.orderService.verifyPurchase(body.userId, body.productId);
  }
}
