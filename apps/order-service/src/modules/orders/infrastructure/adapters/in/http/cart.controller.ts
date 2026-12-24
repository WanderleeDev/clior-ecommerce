import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import { CartService } from 'src/modules/orders/application/services/cart.service';
import { addItemSchema, updateQtySchema, type AddItemDto, type UpdateQtyDto } from './shop.schemas';

@ApiTags('cart')
@ApiBearerAuth()
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Get current user cart' })
  get(@CurrentUser() user: { id: string }) {
    return this.cartService.getCart(user.id);
  }

  @Post('items')
  @HttpCode(201)
  @ApiOperation({ summary: 'Add item to cart' })
  add(@CurrentUser() user: { id: string }, @Body({ schema: addItemSchema }) body: AddItemDto) {
    return this.cartService.addItem(user.id, body.productId, body.qty);
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update item quantity (0 removes)' })
  update(@CurrentUser() user: { id: string }, @Param('itemId') itemId: string, @Body({ schema: updateQtySchema }) body: UpdateQtyDto) {
    return this.cartService.updateQty(user.id, itemId, body.qty);
  }

  @Delete('items/:itemId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Remove item from cart' })
  remove(@CurrentUser() user: { id: string }, @Param('itemId') itemId: string) {
    return this.cartService.removeItem(user.id, itemId);
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Clear cart' })
  clear(@CurrentUser() user: { id: string }) {
    return this.cartService.clear(user.id);
  }
}