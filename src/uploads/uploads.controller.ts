import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { randomBytes } from 'crypto';
import { Response } from 'express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UploadsService } from './uploads.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('Uploads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private uploadsService: UploadsService) {}

  @Post()
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${randomBytes(8).toString('hex')}${extname(file.originalname)}`;
          cb(null, unique);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowed = /jpeg|jpg|png|gif|webp|pdf|doc|docx/;
        const ext = allowed.test(extname(file.originalname).toLowerCase());
        const mime = allowed.test(file.mimetype);
        if (ext || mime) return cb(null, true);
        cb(new BadRequestException('Tipo de archivo no permitido'), false);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Subir archivo' })
  uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any,
    @Query('announcementId') announcementId?: string,
  ) {
    if (!file) throw new BadRequestException('No se recibió ningún archivo');
    return this.uploadsService.saveFile(file, user.id, announcementId);
  }

  @Get('announcement/:announcementId')
  @ApiOperation({ summary: 'Listar archivos de una publicación' })
  findByAnnouncement(@Param('announcementId') announcementId: string) {
    return this.uploadsService.findByAnnouncement(announcementId);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Descargar archivo' })
  async download(@Param('id') id: string, @Res() res: Response) {
    const upload = await this.uploadsService.findOne(id);
    return res.download(join(process.cwd(), upload.path), upload.originalName);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar archivo' })
  remove(@Param('id') id: string) {
    return this.uploadsService.remove(id);
  }
}
