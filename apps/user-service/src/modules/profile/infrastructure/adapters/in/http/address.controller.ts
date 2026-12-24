import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import { AddressService } from 'src/modules/profile/application/services/address.service';
import { createAddressSchema, updateAddressSchema, type CreateAddressDto, type UpdateAddressDto } from './profile.schemas';

@ApiTags('addresses')
@ApiBearerAuth()
@Controller('addresses')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get()
  @ApiOperation({ summary: 'List addresses of current user' })
  async list(@CurrentUser() user: { id: string }) {
    return this.addressService.list(user.id);
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Create address' })
  async create(@CurrentUser() user: { id: string }, @Body({ schema: createAddressSchema }) body: CreateAddressDto) {
    return this.addressService.create(user.id, body);
  }

  @Patch(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Update address (owner only)' })
  async update(@CurrentUser() user: { id: string }, @Param('id') id: string, @Body({ schema: updateAddressSchema }) body: UpdateAddressDto) {
    return this.addressService.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete address (owner only)' })
  async remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    await this.addressService.remove(user.id, id);
  }

  @Patch(':id/default')
  @HttpCode(200)
  @ApiOperation({ summary: 'Set address as default' })
  async setDefault(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.addressService.setDefault(user.id, id);
  }
}