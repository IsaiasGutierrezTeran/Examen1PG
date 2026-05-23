import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Role, TaskPriority, TaskStatus } from '@prisma/client';

interface TaskQueryParams {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedToId?: string;
  search?: string;
  includeDeleted?: boolean;
}

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  async findAll(params: TaskQueryParams) {
    const { page = 1, limit = 10, status, priority, assignedToId, search, includeDeleted = false } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(!includeDeleted && { deletedAt: null }),
      ...(status && { status }),
      ...(priority && { priority }),
      ...(assignedToId && { assignedToId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findMyTasks(userId: string, params: TaskQueryParams) {
    return this.findAll({ ...params, assignedToId: userId });
  }

  async findOne(id: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, deletedAt: null },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });
    if (!task) throw new NotFoundException(`Tarea ${id} no encontrada`);
    return task;
  }

  async create(dto: CreateTaskDto, createdById: string) {
    if (dto.assignedToId) {
      const user = await this.prisma.user.findFirst({
        where: { id: dto.assignedToId, deletedAt: null, isActive: true },
      });
      if (!user) throw new NotFoundException('Usuario asignado no encontrado');
    }

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        createdById,
        assignedToId: dto.assignedToId,
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });

    if (dto.assignedToId) {
      await this.prisma.notification.create({
        data: {
          userId: dto.assignedToId,
          taskId: task.id,
          title: 'Nueva tarea asignada',
          message: `Se te ha asignado la tarea: ${task.title}`,
          type: 'TASK_ASSIGNED',
        },
      });
    }

    return task;
  }

  async update(id: string, dto: UpdateTaskDto, userId: string, userRole: Role) {
    const task = await this.findOne(id);

    if (userRole === Role.ESTUDIANTE) {
      throw new ForbiddenException('Sin permisos para modificar tareas');
    }

    if (userRole === Role.ENCARGADO && task.createdById !== userId) {
      throw new ForbiddenException('Solo puedes modificar tus propias tareas');
    }

    return this.prisma.task.update({
      where: { id },
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async remove(id: string, userId: string, userRole: Role) {
    const task = await this.findOne(id);

    if (userRole !== Role.ADMIN && task.createdById !== userId) {
      throw new ForbiddenException('Sin permisos para eliminar esta tarea');
    }

    await this.prisma.task.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { message: 'Tarea eliminada correctamente' };
  }

  async getStats() {
    const [total, byStatus, byPriority] = await Promise.all([
      this.prisma.task.count({ where: { deletedAt: null } }),
      this.prisma.task.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: true,
      }),
      this.prisma.task.groupBy({
        by: ['priority'],
        where: { deletedAt: null },
        _count: true,
      }),
    ]);
    return { total, byStatus, byPriority };
  }
}
