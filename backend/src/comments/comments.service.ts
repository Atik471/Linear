import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async create(taskId: string, userId: string, dto: CreateCommentDto) {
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

    const comment = await this.prisma.comment.create({
      data: { taskId, userId, content: dto.content },
      select: {
        id: true,
        content: true,
        createdAt: true,
        user: { select: { id: true, name: true, avatarColor: true, role: true } },
      },
    });

    await this.activityLogs.log({
      userId,
      projectId: task.projectId,
      projectName: task.project.name,
      action: 'CREATED',
      entity: 'COMMENT',
      description: `commented on task '${task.title}': "${dto.content.substring(0, 60)}${dto.content.length > 60 ? '...' : ''}"`,
    });

    return comment;
  }

  async findByTask(taskId: string) {
    return this.prisma.comment.findMany({
      where: { taskId },
      select: {
        id: true,
        content: true,
        createdAt: true,
        user: { select: { id: true, name: true, avatarColor: true, role: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async remove(commentId: string, userId: string, userRole: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        userId: true,
        task: {
          select: {
            title: true,
            projectId: true,
            project: { select: { name: true } },
          },
        },
      },
    });
    if (!comment) throw new NotFoundException('Comment not found');

    // Only owner or Admin can delete
    if (comment.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.activityLogs.log({
      userId,
      projectId: comment.task.projectId,
      projectName: comment.task.project.name,
      action: 'DELETED',
      entity: 'COMMENT',
      description: `deleted a comment from task '${comment.task.title}'`,
    });

    return this.prisma.comment.delete({ where: { id: commentId } });
  }
}
