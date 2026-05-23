import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CashRegisterService } from './cash-register.service';
import { OpenCashRegisterDto } from './dto/open-cash-register.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CloseCashRegisterDto } from './dto/close-cash-register.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Cash Register')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.ENCARGADO)
@Controller('cash-register')
export class CashRegisterController {
  constructor(private cashRegisterService: CashRegisterService) {}

  // ── Cash Register ──────────────────────────

  @Get()
  @ApiOperation({ summary: 'Listar historial de cajas' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.cashRegisterService.findAll({ page, limit });
  }

  @Get('active')
  @ApiOperation({ summary: 'Obtener caja actualmente abierta' })
  getActive() {
    return this.cashRegisterService.getActiveCashRegister();
  }

  @Get(':id/report')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Reporte detallado de una caja (ADMIN)' })
  getReport(@Param('id') id: string) {
    return this.cashRegisterService.getRegisterReport(id);
  }

  @Post('open')
  @ApiOperation({ summary: 'Abrir caja' })
  open(@Body() dto: OpenCashRegisterDto, @CurrentUser() user: any) {
    return this.cashRegisterService.open(dto, user.id);
  }

  @Patch(':id/close')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar caja y generar reporte final' })
  close(
    @Param('id') id: string,
    @Body() dto: CloseCashRegisterDto,
    @CurrentUser() user: any,
  ) {
    return this.cashRegisterService.close(id, dto, user.id);
  }

  // ── Sales ──────────────────────────────────

  @Get('sales')
  @ApiOperation({ summary: 'Listar ventas' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'cashRegisterId', required: false })
  @ApiQuery({ name: 'sellerId', required: false })
  getSales(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('cashRegisterId') cashRegisterId?: string,
    @Query('sellerId') sellerId?: string,
  ) {
    return this.cashRegisterService.getSales({ page, limit, cashRegisterId, sellerId });
  }

  @Get('sales/:id')
  @ApiOperation({ summary: 'Detalle de una venta' })
  getSaleById(@Param('id') id: string) {
    return this.cashRegisterService.getSaleById(id);
  }

  @Post('sales')
  @ApiOperation({ summary: 'Registrar venta (descuenta stock automáticamente)' })
  createSale(@Body() dto: CreateSaleDto, @CurrentUser() user: any) {
    return this.cashRegisterService.createSale(dto, user.id);
  }
}
