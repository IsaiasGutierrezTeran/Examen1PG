import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Cuaderno A4' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  name: string;

  @ApiPropertyOptional({ example: 'Cuaderno rayado 100 hojas' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 1500 })
  @IsNumber({}, { message: 'El precio debe ser un número' })
  @Min(0)
  price: number;

  @ApiPropertyOptional({ example: 50, default: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  stock?: number;

  @ApiPropertyOptional({ example: 'Útiles' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ example: 'https://example.com/imagen.jpg' })
  @IsString()
  @IsOptional()
  imageUrl?: string;
}
