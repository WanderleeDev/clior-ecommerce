import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ListCategoriesPort } from '../../../../application/ports/in/list-categories.port';
import type { Category } from '../../../../domain/models/category';
import { CategoryDto } from './category.dto';
import { Public } from '../../../../../../shared/infrastructure/http/public.decorator';

@ApiTags('Categories')
@Controller('api/categories')
export class CategoryController {
  constructor(private readonly listCategories: ListCategoriesPort) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List all categories ordered by name' })
  @ApiResponse({ status: 200, description: 'Categories ordered by name', type: [CategoryDto] })
  async list(): Promise<Category[]> {
    return this.listCategories.execute();
  }
}
