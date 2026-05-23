import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenCashRegisterDto } from './dto/open-cash-register.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CloseCashRegisterDto } from './dto/close-cash-register.dto';

@Injectable()
export class CashRegisterService {
  constructor(private prisma: PrismaService) {}

  // ── Cash Register ──────────────────────────

  async getActiveCashRegister() {
    return this.prisma.cashRegister.findFirst({
      where: { status: 'ABIERTA' },
      include: {
        openedBy: { select: { id: true, name: true } },
        _count: { select: { sales: true } },
      },
      orderBy: { openedAt: 'desc' },
    });
  }

  async findAll(params: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const [registers, total] = await Promise.all([
      this.prisma.cashRegister.findMany({
        skip,
        take: limit,
        include: {
          openedBy: { select: { id: true, name: true } },
          closedBy: { select: { id: true, name: true } },
          _count: { select: { sales: true } },
        },
        orderBy: { openedAt: 'desc' },
      }),
      this.prisma.cashRegister.count(),
    ]);

    return {
      data: registers,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async open(dto: OpenCashRegisterDto, userId: string) {
    const existing = await this.prisma.cashRegister.findFirst({
      where: { status: 'ABIERTA' },
    });
    if (existing) {
      throw new BadRequestException('Ya existe una caja abierta. Ciérrala antes de abrir una nueva.');
    }

    return this.prisma.cashRegister.create({
      data: {
        initialAmount: dto.initialAmount,
        notes: dto.notes,
        openedById: userId,
      },
      include: {
        openedBy: { select: { id: true, name: true } },
      },
    });
  }

  async close(id: string, dto: CloseCashRegisterDto, userId: string) {
    const register = await this.prisma.cashRegister.findFirst({
      where: { id, status: 'ABIERTA' },
      include: { sales: true },
    });
    if (!register) throw new NotFoundException('Caja abierta no encontrada');

    const totalSales = register.sales.reduce((sum, s) => sum + Number(s.totalAmount), 0);
    const totalAmount = Number(register.initialAmount) + totalSales;

    return this.prisma.cashRegister.update({
      where: { id },
      data: {
        status: 'CERRADA',
        closedAt: new Date(),
        closedById: userId,
        totalSales,
        totalAmount,
        notes: dto.notes ?? register.notes,
      },
      include: {
        openedBy: { select: { id: true, name: true } },
        closedBy: { select: { id: true, name: true } },
        sales: {
          include: {
            soldBy: { select: { id: true, name: true } },
            items: { include: { product: { select: { id: true, name: true } } } },
          },
        },
      },
    });
  }

  async getRegisterReport(id: string) {
    const register = await this.prisma.cashRegister.findUnique({
      where: { id },
      include: {
        openedBy: { select: { id: true, name: true } },
        closedBy: { select: { id: true, name: true } },
        sales: {
          include: {
            soldBy: { select: { id: true, name: true } },
            items: { include: { product: { select: { id: true, name: true, price: true } } } },
          },
        },
      },
    });
    if (!register) throw new NotFoundException('Caja no encontrada');

    const totalRevenue = register.sales.reduce((s, sale) => s + Number(sale.totalAmount), 0);

    const byPaymentMethod: Record<string, { count: number; amount: number }> = {};
    for (const sale of register.sales) {
      const pm = sale.paymentMethod;
      if (!byPaymentMethod[pm]) byPaymentMethod[pm] = { count: 0, amount: 0 };
      byPaymentMethod[pm].count++;
      byPaymentMethod[pm].amount += Number(sale.totalAmount);
    }

    const bySeller: Record<string, { name: string; sales: number; revenue: number }> = {};
    for (const sale of register.sales) {
      const uid = sale.soldById;
      if (!bySeller[uid]) bySeller[uid] = { name: sale.soldBy.name, sales: 0, revenue: 0 };
      bySeller[uid].sales++;
      bySeller[uid].revenue += Number(sale.totalAmount);
    }

    return {
      register,
      summary: {
        initialAmount: Number(register.initialAmount),
        totalSales: register.sales.length,
        totalRevenue,
        finalAmount: Number(register.initialAmount) + totalRevenue,
        byPaymentMethod,
        bySeller: Object.values(bySeller),
      },
    };
  }

  // ── Sales ──────────────────────────────────

  async createSale(dto: CreateSaleDto, sellerId: string) {
    const activeRegister = await this.prisma.cashRegister.findFirst({
      where: { status: 'ABIERTA' },
    });
    if (!activeRegister) {
      throw new BadRequestException('No hay una caja abierta. Abre la caja antes de registrar ventas.');
    }

    // Validate products and build items
    const itemsWithPrices: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
      subtotal: number;
    }> = [];

    for (const item of dto.items) {
      const product = await this.prisma.product.findFirst({
        where: { id: item.productId, deletedAt: null, isActive: true },
      });
      if (!product) throw new NotFoundException(`Producto ${item.productId} no encontrado`);
      if (product.stock < item.quantity) {
        throw new BadRequestException(`Stock insuficiente para "${product.name}". Stock actual: ${product.stock}`);
      }

      const unitPrice = Number(product.price);
      itemsWithPrices.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice,
        subtotal: unitPrice * item.quantity,
      });
    }

    const totalAmount = itemsWithPrices.reduce((sum, i) => sum + i.subtotal, 0);

    // Create sale and deduct stock in a transaction
    const sale = await this.prisma.$transaction(async (tx) => {
      const created = await tx.sale.create({
        data: {
          paymentMethod: dto.paymentMethod,
          totalAmount,
          notes: dto.notes,
          cashRegisterId: activeRegister.id,
          soldById: sellerId,
          items: {
            create: itemsWithPrices,
          },
        },
        include: {
          soldBy: { select: { id: true, name: true } },
          items: {
            include: { product: { select: { id: true, name: true, price: true } } },
          },
        },
      });

      // Deduct stock for each product
      for (const item of itemsWithPrices) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      // Update cash register totals
      await tx.cashRegister.update({
        where: { id: activeRegister.id },
        data: {
          totalSales: { increment: totalAmount },
          totalAmount: { increment: totalAmount },
        },
      });

      return created;
    });

    return sale;
  }

  async getSales(params: {
    page?: number;
    limit?: number;
    cashRegisterId?: string;
    sellerId?: string;
  }) {
    const { page = 1, limit = 20, cashRegisterId, sellerId } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(cashRegisterId && { cashRegisterId }),
      ...(sellerId && { soldById: sellerId }),
    };

    const [sales, total] = await Promise.all([
      this.prisma.sale.findMany({
        where,
        skip,
        take: limit,
        include: {
          soldBy: { select: { id: true, name: true } },
          items: { include: { product: { select: { id: true, name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.sale.count({ where }),
    ]);

    return {
      data: sales,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getSaleById(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        soldBy: { select: { id: true, name: true } },
        cashRegister: true,
        items: { include: { product: true } },
      },
    });
    if (!sale) throw new NotFoundException('Venta no encontrada');
    return sale;
  }
}
