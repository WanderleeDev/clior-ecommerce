import { ApiProperty } from '@nestjs/swagger';

export class CategoryDto {
  @ApiProperty({ example: 'c1' })
  id!: string;

  @ApiProperty({ example: 'Perros' })
  name!: string;

  @ApiProperty({ example: 'perros' })
  slug!: string;
}
