import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ListBrandsPort } from '../../../../application/ports/in/list-brands.port';
import type { Brand } from '../../../../domain/models/brand';
import { BrandDto } from './brand.dto';
import { Public } from '../../../../../../shared/infrastructure/http/public.decorator';

@ApiTags('Brands')
@Controller('api/brands')
export class BrandController {
  constructor(private readonly listBrands: ListBrandsPort) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List all brands ordered by name' })
  @ApiResponse({ status: 200, description: 'Brands ordered by name', type: [BrandDto] })
  async list(): Promise<Brand[]> {
    return this.listBrands.execute();
  }
}
