import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { MulterFile } from '../common/interfaces/multer-file.interface';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';

// 10 MB limit
const MAX_FILE_SIZE = 10 * 1024 * 1024;

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async upload(
    taskId: string,
    userId: string,
    file: MulterFile,
  ) {
    // Verify task exists
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        title: true,
        projectId: true,
        project: { select: { name: true } },
      },
    });
    if (!task) throw new NotFoundException('Task not found');

    // File size guard
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File size must not exceed 10 MB');
    }

    // Upload buffer to Cloudinary
    const result = await this.cloudinary.uploadBuffer(file.buffer, file.originalname);

    // Save to DB
    const attachment = await this.prisma.attachment.create({
      data: {
        taskId,
        uploadedBy: userId,
        filename: file.originalname,
        cloudinaryUrl: result.secure_url,
        publicId: result.public_id,
        fileSize: file.size,
      },
      select: {
        id: true,
        filename: true,
        cloudinaryUrl: true,
        fileSize: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
    });

    await this.activityLogs.log({
      userId,
      projectId: task.projectId,
      projectName: task.project.name,
      action: 'CREATED',
      entity: 'ATTACHMENT',
      description: `uploaded attachment '${file.originalname}' to task '${task.title}'`,
    });

    return attachment;
  }

  async findByTask(taskId: string) {
    return this.prisma.attachment.findMany({
      where: { taskId },
      select: {
        id: true,
        filename: true,
        cloudinaryUrl: true,
        fileSize: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async remove(attachmentId: string, userId: string, userRole: string) {
    const attachment = await this.prisma.attachment.findUnique({
      where: { id: attachmentId },
      select: {
        id: true,
        uploadedBy: true,
        publicId: true,
        filename: true,
        task: {
          select: {
            title: true,
            projectId: true,
            project: { select: { name: true } },
          },
        },
      },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');

    // Only uploader or Admin can delete
    if (attachment.uploadedBy !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('You can only delete your own attachments');
    }

    // Delete from Cloudinary first
    await this.cloudinary.deleteFile(attachment.publicId);

    await this.activityLogs.log({
      userId,
      projectId: attachment.task.projectId,
      projectName: attachment.task.project.name,
      action: 'DELETED',
      entity: 'ATTACHMENT',
      description: `deleted attachment '${attachment.filename}' from task '${attachment.task.title}'`,
    });

    return this.prisma.attachment.delete({ where: { id: attachmentId } });
  }
}
