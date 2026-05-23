import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdjustStockDto, StockOperation } from './dto/adjust-stock.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async findAll(params: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    includeInactive?: boolean;
  }) {
    const { page = 1, limit = 20, category, search, includeInactive = false } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      ...(!includeInactive && { isActive: true }),
      ...(category && { category: { contains: category, mode: 'insensitive' } }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!product) throw new NotFoundException(`Producto ${id} no encontrado`);
    return product;
  }

  async create(dto: CreateProductDto) {
    return this.prisma.product.create({
      data: {
        ...dto,
        price: dto.price,
        stock: dto.stock ?? 0,
      },
    });
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id);
    return this.prisma.product.update({
      where: { id },
      data: dto,
    });
  }

  async adjustStock(id: string, dto: AdjustStockDto) {
    const product = await this.findOne(id);

    let newStock: number;
    if (dto.operation === StockOperation.ADD) {
      newStock = product.stock + dto.quantity;
    } else if (dto.operation === StockOperation.SUBTRACT) {
      newStock = product.stock - dto.quantity;
      if (newStock < 0) throw new BadRequestException('Stock insuficiente');
    } else {
      newStock = dto.quantity;
    }

    return this.prisma.product.update({
      where: { id },
      data: { stock: newStock },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return { message: 'Producto eliminado correctamente' };
  }

  async getDailySalesReport(date?: string) {
    const target = date ? new Date(date) : new Date();
    const start = new Date(target);
    start.setHours(0, 0, 0, 0);
    const end = new Date(target);
    end.setHours(23, 59, 59, 999);

    const sales = await this.prisma.sale.findMany({
      where: { createdAt: { gte: start, lte: end } },
      include: {
        soldBy: { select: { id: true, name: true } },
        items: {
          include: { product: { select: { id: true, name: true } } },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const totalRevenue = sales.reduce((sum, s) => sum + Number(s.totalAmount), 0);
    const totalSales = sales.length;

    // Sales by user
    const byUser: Record<string, { name: string; sales: number; revenue: number }> = {};
    for (const sale of sales) {
      const uid = sale.soldById;
      if (!byUser[uid]) byUser[uid] = { name: sale.soldBy.name, sales: 0, revenue: 0 };
      byUser[uid].sales++;
      byUser[uid].revenue += Number(sale.totalAmount);
    }

    // Top products
    const productMap: Record<string, { name: string; quantity: number; revenue: number }> = {};
    for (const sale of sales) {
      for (const item of sale.items) {
        const pid = item.productId;
        if (!productMap[pid]) productMap[pid] = { name: item.product.name, quantity: 0, revenue: 0 };
        productMap[pid].quantity += item.quantity;
        productMap[pid].revenue += Number(item.subtotal);
      }
    }

    return {
      date: target.toISOString().split('T')[0],
      totalSales,
      totalRevenue,
      byUser: Object.values(byUser),
      topProducts: Object.values(productMap).sort((a, b) => b.revenue - a.revenue),
      sales,
    };
  }

  async getStockReport() {
    const products = await this.prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { stock: 'asc' },
    });

    const lowStock = products.filter((p) => p.stock <= 5);
    const outOfStock = products.filter((p) => p.stock === 0);

    return {
      total: products.length,
      active: products.filter((p) => p.isActive).length,
      outOfStock: outOfStock.length,
      lowStock: lowStock.length,
      products,
      alerts: lowStock,
    };
  }
}
