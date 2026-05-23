import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsScheduler {
  private readonly logger = new Logger(NotificationsScheduler.name);

  constructor(private prisma: PrismaService) {}

  // Runs every day at 8:00 AM — notifies assignees of tasks due within 24 hours
  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async notifyTasksDueSoon() {
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const tasks = await this.prisma.task.findMany({
      where: {
        deletedAt: null,
        status: { not: 'COMPLETADO' },
        dueDate: { gte: now, lte: in24h },
        assignedToId: { not: null },
      },
      select: { id: true, title: true, assignedToId: true, dueDate: true },
    });

    if (tasks.length === 0) return;

    for (const task of tasks) {
      const alreadyNotified = await this.prisma.notification.findFirst({
        where: {
          taskId: task.id,
          userId: task.assignedToId!,
          type: 'TASK_DUE_SOON',
          createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
        },
      });

      if (!alreadyNotified) {
        await this.prisma.notification.create({
          data: {
            userId: task.assignedToId!,
            taskId: task.id,
            title: 'Tarea próxima a vencer',
            message: `La tarea "${task.title}" vence en menos de 24 horas.`,
            type: 'TASK_DUE_SOON',
          },
        });
      }
    }

    this.logger.log(`Due-soon notifications sent for ${tasks.length} task(s)`);
  }
}
