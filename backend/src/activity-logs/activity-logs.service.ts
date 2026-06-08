import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface LogActivity {
  userId: string;
  userName?: string;
  projectId?: string;
  projectName?: string;
  action: string;   // 'CREATED' | 'UPDATED' | 'DELETED' | 'ASSIGNED' | 'COMPLETED'
  entity: string;   // 'PROJECT' | 'TASK' | 'MEMBER' | 'COMMENT' | 'ATTACHMENT'
  description: string;
}

@Injectable()
export class ActivityLogsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Write a new activity log entry.
   * Called internally by Projects, Tasks, Comments services.
   */
  async log(data: LogActivity): Promise<void> {
    let userName = data.userName;
    if (!userName) {
      const user = await this.prisma.user.findUnique({
        where: { id: data.userId },
        select: { name: true },
      });
      userName = user?.name || 'Unknown User';
    }
    await this.prisma.activityLog.create({
      data: {
        userId: data.userId,
        userName,
        projectId: data.projectId,
        projectName: data.projectName,
        action: data.action,
        entity: data.entity,
        description: data.description,
      },
    });
  }

  /**
   * GET /api/activity-logs
   * Returns latest logs — optionally scoped to a project.
   */
  async findAll(limit = 20, projectId?: string) {
    const where = projectId ? { projectId } : {};

    return this.prisma.activityLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: Math.min(limit, 100),
      select: {
        id: true,
        timestamp: true,
        userName: true,
        projectId: true,
        projectName: true,
        action: true,
        entity: true,
        description: true,
      },
    });
  }

  /**
   * Dashboard: recent activity count grouped by action type.
   */
  async getSummary() {
    const recent = await this.prisma.activityLog.findMany({
      orderBy: { timestamp: 'desc' },
      take: 10,
      select: {
        id: true,
        timestamp: true,
        userName: true,
        projectName: true,
        action: true,
        entity: true,
        description: true,
      },
    });
    return recent;
  }
}
