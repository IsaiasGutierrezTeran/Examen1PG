import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { AnnouncementCategory, Role } from '@prisma/client';

@Injectable()
export class AnnouncementsService {
  constructor(private prisma: PrismaService) {}

  async findAll(params: {
    page?: number;
    limit?: number;
    category?: AnnouncementCategory;
    isPublished?: boolean;
    search?: string;
    includeDeleted?: boolean;
  }) {
    const { page = 1, limit = 10, category, isPublished, search, includeDeleted = false } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(!includeDeleted && { deletedAt: null }),
      ...(category && { category }),
      ...(isPublished !== undefined && { isPublished }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { content: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [announcements, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where,
        skip,
        take: limit,
        include: {
          author: { select: { id: true, name: true, email: true } },
          uploads: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.announcement.count({ where }),
    ]);

    return {
      data: announcements,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findPublished(params: { page?: number; limit?: number; category?: AnnouncementCategory }) {
    return this.findAll({ ...params, isPublished: true });
  }

  async findOne(id: string) {
    const announcement = await this.prisma.announcement.findFirst({
      where: { id, deletedAt: null },
      include: {
        author: { select: { id: true, name: true, email: true } },
        uploads: true,
      },
    });
    if (!announcement) throw new NotFoundException(`Publicación ${id} no encontrada`);
    return announcement;
  }

  async create(dto: CreateAnnouncementDto, authorId: string) {
    return this.prisma.announcement.create({
      data: {
        ...dto,
        authorId,
        publishedAt: dto.isPublished ? new Date() : undefined,
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async update(id: string, dto: UpdateAnnouncementDto, userId: string, userRole: Role) {
    const announcement = await this.findOne(id);

    if (userRole !== Role.ADMIN && announcement.authorId !== userId) {
      throw new ForbiddenException('Solo puedes editar tus propias publicaciones');
    }

    const data: any = { ...dto };
    if (dto.isPublished === true && !announcement.isPublished) {
      data.publishedAt = new Date();
    } else if (dto.isPublished === false) {
      data.publishedAt = null;
    }

    return this.prisma.announcement.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, name: true, email: true } },
        uploads: true,
      },
    });
  }

  async publish(id: string, userId: string, userRole: Role) {
    return this.update(id, { isPublished: true }, userId, userRole);
  }

  async unpublish(id: string, userId: string, userRole: Role) {
    return this.update(id, { isPublished: false }, userId, userRole);
  }

  async remove(id: string, userId: string, userRole: Role) {
    const announcement = await this.findOne(id);

    if (userRole !== Role.ADMIN && announcement.authorId !== userId) {
      throw new ForbiddenException('Sin permisos para eliminar esta publicación');
    }

    // Nullify FK references before soft-deleting to prevent constraint issues
    await this.prisma.$transaction([
      this.prisma.notification.updateMany({
        where: { announcementId: id },
        data: { announcementId: null },
      }),
      this.prisma.announcement.update({
        where: { id },
        data: { deletedAt: new Date(), isPublished: false },
      }),
    ]);

    return { message: 'Publicación eliminada correctamente' };
  }
}
