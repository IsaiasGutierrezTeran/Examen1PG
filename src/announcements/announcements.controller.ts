import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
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
import { AnnouncementCategory, Role } from '@prisma/client';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Announcements')
@Controller('announcements')
export class AnnouncementsController {
  constructor(private announcementsService: AnnouncementsService) {}

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'Listar publicaciones publicadas (público)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'category', required: false, enum: AnnouncementCategory })
  findPublished(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('category') category?: AnnouncementCategory,
  ) {
    return this.announcementsService.findPublished({ page, limit, category });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get()
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @ApiOperation({ summary: 'Listar todas las publicaciones (ADMIN, ENCARGADO)' })
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('category') category?: AnnouncementCategory,
    @Query('isPublished') isPublished?: string,
    @Query('search') search?: string,
  ) {
    return this.announcementsService.findAll({
      page,
      limit,
      category,
      isPublished: isPublished !== undefined ? isPublished === 'true' : undefined,
      search,
    });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Obtener publicación por ID' })
  findOne(@Param('id') id: string) {
    return this.announcementsService.findOne(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post()
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @ApiOperation({ summary: 'Crear publicación (ADMIN, ENCARGADO)' })
  create(@Body() dto: CreateAnnouncementDto, @CurrentUser() user: any) {
    return this.announcementsService.create(dto, user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Patch(':id')
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @ApiOperation({ summary: 'Actualizar publicación' })
  update(@Param('id') id: string, @Body() dto: UpdateAnnouncementDto, @CurrentUser() user: any) {
    return this.announcementsService.update(id, dto, user.id, user.role);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Patch(':id/publish')
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @ApiOperation({ summary: 'Publicar anuncio' })
  publish(@Param('id') id: string, @CurrentUser() user: any) {
    return this.announcementsService.publish(id, user.id, user.role);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Patch(':id/unpublish')
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @ApiOperation({ summary: 'Despublicar anuncio' })
  unpublish(@Param('id') id: string, @CurrentUser() user: any) {
    return this.announcementsService.unpublish(id, user.id, user.role);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete(':id')
  @Roles(Role.ADMIN, Role.ENCARGADO)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar publicación (soft delete)' })
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.announcementsService.remove(id, user.id, user.role);
  }
}
