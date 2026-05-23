import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';

export enum StockOperation {
  ADD = 'ADD',
  SUBTRACT = 'SUBTRACT',
  SET = 'SET',
}

export class AdjustStockDto {
  @ApiProperty({ enum: StockOperation, example: StockOperation.ADD })
  @IsEnum(StockOperation)
  operation: StockOperation;

  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(0)
  quantity: number;

  @ApiPropertyOptional({ example: 'Reposición de stock mensual' })
  @IsString()
  @IsOptional()
  reason?: string;
}
