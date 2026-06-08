import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskQueryDto, TaskSortBy } from './dto/task-query.dto';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RedisService } from '../redis/redis.service';

const taskSelect = {
  id: true,
  title: true,
  description: true,
  projectId: true,
  assignedTo: true,
  dueDate: true,
  priority: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true } },
  _count: { select: { comments: true, attachments: true } },
};

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogs: ActivityLogsService,
    private readonly notifications: NotificationsService,
    private readonly redis: RedisService,
  ) {}

  // ─── Create ───────────────────────────────────────────────

  async create(dto: CreateTaskDto, userId: string) {
    // ① Validate: project exists
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      select: { id: true, name: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    // ② Validation: no past due dates
    if (dto.dueDate) {
      const due = new Date(dto.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (due < today) {
        throw new BadRequestException('Please select a valid deadline — due date cannot be in the past');
      }
    }

    // ③ Validation: no duplicate title in same project
    const existing = await this.prisma.task.findFirst({
      where: {
        projectId: dto.projectId,
        title: { equals: dto.title, mode: 'insensitive' },
      },
    });
    if (existing) {
      throw new ConflictException('This task already exists in the project');
    }

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        projectId: dto.projectId,
        assignedTo: dto.assignedTo,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        priority: dto.priority,
        status: dto.status,
      },
      select: taskSelect,
    });

    // Activity Log: Created Task
    await this.activityLogs.log({
      userId,
      projectId: task.projectId,
      projectName: project.name,
      action: 'CREATED',
      entity: 'TASK',
      description: `created task '${task.title}' under project '${project.name}'`,
    });

    // If assigned on creation, send notification and log assignment
    if (task.assignedTo) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: task.assignedTo },
        select: { name: true },
      });

      await this.activityLogs.log({
        userId,
        projectId: task.projectId,
        projectName: project.name,
        action: 'ASSIGNED',
        entity: 'TASK',
        description: `assigned task '${task.title}' to ${assignee?.name || 'someone'}`,
      });

      await this.notifications.create(
        task.assignedTo,
        `New Task Assigned`,
        `You have been assigned to task '${task.title}' in project '${project.name}'.`,
      );
    }

    await this.redis.invalidateDashboard();

    return task;
  }

  // ─── Find All (with filters) ──────────────────────────────

  async findAll(query: TaskQueryDto) {
    const { projectId, status, priority, assignedTo, search, sortBy, overdueOnly } = query;

    // Build where clause
    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assignedTo) where.assignedTo = assignedTo;

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (overdueOnly === 'true') {
      where.dueDate = { lt: new Date() };
      where.status = { not: TaskStatus.COMPLETED };
    }

    // Build orderBy
    const orderBy = this.resolveSort(sortBy);

    return this.prisma.task.findMany({
      where,
      select: taskSelect,
      orderBy,
    });
  }

  // ─── Find One ─────────────────────────────────────────────

  async findOne(id: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      select: {
        ...taskSelect,
        comments: {
          select: {
            id: true,
            content: true,
            createdAt: true,
            user: { select: { id: true, name: true, avatarColor: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        attachments: {
          select: {
            id: true,
            filename: true,
            cloudinaryUrl: true,
            fileSize: true,
            createdAt: true,
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  // ─── Update ───────────────────────────────────────────────

  async update(id: string, dto: UpdateTaskDto, userId: string) {
    const task = await this.findOne(id);

    // ① Validation: cannot reassign a completed task
    if (
      task.status === TaskStatus.COMPLETED &&
      dto.assignedTo !== undefined &&
      dto.assignedTo !== task.assignedTo
    ) {
      throw new BadRequestException('Completed tasks cannot be reassigned');
    }

    // ② Validation: no past due dates
    if (dto.dueDate) {
      const due = new Date(dto.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (due < today) {
        throw new BadRequestException('Please select a valid deadline — due date cannot be in the past');
      }
    }

    // ③ Validation: duplicate title check (if title is being changed)
    if (dto.title && dto.title.toLowerCase() !== task.title.toLowerCase()) {
      const duplicate = await this.prisma.task.findFirst({
        where: {
          projectId: task.projectId,
          title: { equals: dto.title, mode: 'insensitive' },
          id: { not: id },
        },
      });
      if (duplicate) {
        throw new ConflictException('This task already exists in the project');
      }
    }

    const updatedTask = await this.prisma.task.update({
      where: { id },
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
      select: taskSelect,
    });

    // Check what changed to create appropriate logs and notifications
    const assignedToChanged = dto.assignedTo !== undefined && dto.assignedTo !== task.assignedTo;
    const statusChanged = dto.status !== undefined && dto.status !== task.status;

    if (assignedToChanged) {
      if (updatedTask.assignedTo) {
        const assignee = await this.prisma.user.findUnique({
          where: { id: updatedTask.assignedTo },
          select: { name: true },
        });

        await this.activityLogs.log({
          userId,
          projectId: updatedTask.projectId,
          projectName: task.project.name,
          action: 'ASSIGNED',
          entity: 'TASK',
          description: `assigned task '${updatedTask.title}' to ${assignee?.name || 'someone'}`,
        });

        await this.notifications.create(
          updatedTask.assignedTo,
          `Task Assigned`,
          `You have been assigned to task '${updatedTask.title}' in project '${task.project.name}'.`,
        );
      } else {
        await this.activityLogs.log({
          userId,
          projectId: updatedTask.projectId,
          projectName: task.project.name,
          action: 'UPDATED',
          entity: 'TASK',
          description: `unassigned task '${updatedTask.title}'`,
        });
      }
    } else if (statusChanged) {
      const isCompleted = updatedTask.status === TaskStatus.COMPLETED;
      await this.activityLogs.log({
        userId,
        projectId: updatedTask.projectId,
        projectName: task.project.name,
        action: isCompleted ? 'COMPLETED' : 'UPDATED',
        entity: 'TASK',
        description: isCompleted 
          ? `completed task '${updatedTask.title}'`
          : `updated status of task '${updatedTask.title}' to ${updatedTask.status}`,
      });
    } else {
      // General update
      await this.activityLogs.log({
        userId,
        projectId: updatedTask.projectId,
        projectName: task.project.name,
        action: 'UPDATED',
        entity: 'TASK',
        description: `updated task '${updatedTask.title}'`,
      });
    }

    await this.redis.invalidateDashboard();

    return updatedTask;
  }

  // ─── Delete ───────────────────────────────────────────────

  async remove(id: string, userId: string) {
    const task = await this.findOne(id); // throws if not found

    await this.activityLogs.log({
      userId,
      projectId: task.projectId,
      projectName: task.project.name,
      action: 'DELETED',
      entity: 'TASK',
      description: `deleted task '${task.title}'`,
    });

    await this.redis.invalidateDashboard();

    return this.prisma.task.delete({ where: { id } });
  }

  // ─── Workload Summary (dashboard) ─────────────────────────

  async getWorkloadSummary(projectId?: string) {
    const taskWhere = projectId ? { projectId } : {};

    const users = await this.prisma.user.findMany({
      select: { id: true, name: true, avatarColor: true, role: true },
    });

    const workload = await Promise.all(
      users.map(async (user) => {
        const base = { ...taskWhere, assignedTo: user.id };
        const [total, completed, inProgress, todo] = await Promise.all([
          this.prisma.task.count({ where: base }),
          this.prisma.task.count({ where: { ...base, status: 'COMPLETED' } }),
          this.prisma.task.count({ where: { ...base, status: 'IN_PROGRESS' } }),
          this.prisma.task.count({ where: { ...base, status: 'TODO' } }),
        ]);
        return { ...user, total, completed, inProgress, todo };
      }),
    );

    // Only return users that have at least one task
    return workload.filter((u) => u.total > 0);
  }

  // ─── Helpers ──────────────────────────────────────────────

  private resolveSort(sortBy?: TaskSortBy) {
    switch (sortBy) {
      case TaskSortBy.DUE_DATE_ASC:
        return { dueDate: 'asc' as const };
      case TaskSortBy.DUE_DATE_DESC:
        return { dueDate: 'desc' as const };
      case TaskSortBy.PRIORITY:
        return { priority: 'asc' as const };
      case TaskSortBy.UPDATED_DESC:
        return { updatedAt: 'desc' as const };
      case TaskSortBy.CREATED_ASC:
        return { createdAt: 'asc' as const };
      case TaskSortBy.CREATED_DESC:
      default:
        return { createdAt: 'desc' as const };
    }
  }
}
