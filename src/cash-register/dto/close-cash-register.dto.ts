import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CloseCashRegisterDto {
  @ApiPropertyOptional({ example: 'Cierre de caja turno tarde' })
  @IsString()
  @IsOptional()
  notes?: string;
}
