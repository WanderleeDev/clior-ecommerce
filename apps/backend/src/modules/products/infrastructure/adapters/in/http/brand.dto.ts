import { ApiProperty } from '@nestjs/swagger';

export class BrandDto {
  @ApiProperty({ example: 'b1' })
  id!: string;

  @ApiProperty({ example: 'Clior' })
  name!: string;

  @ApiProperty({ example: 'clior' })
  slug!: string;

  @ApiProperty({ example: 'Alimento balanceado marca de la casa', nullable: true })
  description!: string | null;

  @ApiProperty({ example: 'https://example.com/clior.png', nullable: true })
  logoUrl!: string | null;
}
