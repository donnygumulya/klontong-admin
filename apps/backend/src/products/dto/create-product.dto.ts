import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @ApiProperty({ description: 'Unique stock keeping unit, e.g. MHZVTK' })
  @IsString()
  @Matches(/^[A-Z0-9-]{3,32}$/, {
    message:
      'SKU must be 3-32 uppercase alphanumeric characters or dashes',
  })
  sku: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  categoryId: number;

  @ApiPropertyOptional({ description: 'grams' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  weight?: number;

  @ApiPropertyOptional({ description: 'cm' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  width?: number;

  @ApiPropertyOptional({ description: 'cm' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  length?: number;

  @ApiPropertyOptional({ description: 'cm' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  height?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  image?: string;

  @ApiProperty({ description: 'Price in Rupiah (integer, no decimals)' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999_999_999)
  price: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock?: number;
}
