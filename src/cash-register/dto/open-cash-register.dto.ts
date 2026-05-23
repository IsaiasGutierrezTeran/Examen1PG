import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class OpenCashRegisterDto {
  @ApiProperty({ example: 5000, description: 'Monto inicial en caja (efectivo)' })
  @IsNumber()
  @Min(0)
  initialAmount: number;

  @ApiPropertyOptional({ example: 'Apertura de caja turno mañana' })
  @IsString()
  @IsOptional()
  notes?: string;
}
