import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { CatalogService } from 'src/modules/catalog/application/services/catalog.service';
import { listProductsQuerySchema, type ListProductsQueryDto } from './catalog.schemas';

@ApiTags('catalog')
@Public()
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('products')
  @ApiOperation({ summary: 'List products with cursor pagination and filters' })
  listProducts(@Query({ schema: listProductsQuerySchema }) query: ListProductsQueryDto) {
    return this.catalog.listProducts(query);
  }

  @Get('products/:idOrSku')
  @ApiOperation({ summary: 'Product detail by id or sku' })
  getProduct(@Param('idOrSku') idOrSku: string) {
    return this.catalog.getProduct(idOrSku);
  }

  @Get('brands')
  @ApiOperation({ summary: 'List brands' })
  listBrands() {
    return this.catalog.listBrands();
  }

  @Get('categories')
  @ApiOperation({ summary: 'List categories' })
  listCategories() {
    return this.catalog.listCategories();
  }
}