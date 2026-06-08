import {
  Controller, Get, Post, Delete,
  Param, UseGuards, UseInterceptors,
  UploadedFile, HttpCode, HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AttachmentsService } from './attachments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { MulterFile } from '../common/interfaces/multer-file.interface';

interface AuthUser { id: string; role: string }

@Controller()
@UseGuards(JwtAuthGuard)
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  /**
   * POST /api/tasks/:taskId/attachments
   * Multipart file upload → Cloudinary
   */
  @Post('tasks/:taskId/attachments')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    }),
  )
  upload(
    @Param('taskId') taskId: string,
    @UploadedFile() file: MulterFile,
    @CurrentUser() user: AuthUser,
  ) {
    return this.attachmentsService.upload(taskId, user.id, file);
  }

  /**
   * GET /api/tasks/:taskId/attachments
   */
  @Get('tasks/:taskId/attachments')
  findByTask(@Param('taskId') taskId: string) {
    return this.attachmentsService.findByTask(taskId);
  }

  /**
   * DELETE /api/attachments/:id
   */
  @Delete('attachments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.attachmentsService.remove(id, user.id, user.role);
  }
}
