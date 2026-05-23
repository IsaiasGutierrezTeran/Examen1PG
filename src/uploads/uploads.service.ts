import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UploadsService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  async saveFile(
    file: Express.Multer.File,
    uploadedById: string,
    announcementId?: string,
  ) {
    if (announcementId) {
      const announcement = await this.prisma.announcement.findFirst({
        where: { id: announcementId, deletedAt: null },
      });
      if (!announcement) throw new NotFoundException('Publicación no encontrada');
    }

    return this.prisma.upload.create({
      data: {
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        path: file.path,
        uploadedById,
        announcementId,
      },
    });
  }

  async findByAnnouncement(announcementId: string) {
    return this.prisma.upload.findMany({
      where: { announcementId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const upload = await this.prisma.upload.findUnique({ where: { id } });
    if (!upload) throw new NotFoundException('Archivo no encontrado');
    return upload;
  }

  async remove(id: string) {
    const upload = await this.findOne(id);

    try {
      if (fs.existsSync(upload.path)) {
        fs.unlinkSync(upload.path);
      }
    } catch {
      // ignore fs errors, still remove DB record
    }

    await this.prisma.upload.delete({ where: { id } });
    return { message: 'Archivo eliminado' };
  }

  getUploadPath(): string {
    const dest = this.configService.get<string>('upload.dest') ?? './uploads';
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    return path.resolve(dest);
  }

  validateMimetype(mimetype: string) {
    const allowed = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowed.includes(mimetype)) {
      throw new BadRequestException(`Tipo de archivo no permitido: ${mimetype}`);
    }
  }
}
