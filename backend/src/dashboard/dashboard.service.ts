import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { TaskStatus, Role } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /**
   * Get KPI statistics for projects and tasks (cached).
   */
  async getStats(userId: string, role: Role) {
    const cacheKey = `dashboard:stats:${userId}:${role}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    // Get project filter
    const projectWhere = role === Role.ADMIN ? {} : { OR: [{ ownerId: userId }, { memberIds: { has: userId } }] };
    const projects = await this.prisma.project.findMany({
      where: projectWhere,
      select: { id: true, status: true },
    });
    const projectIds = projects.map((p) => p.id);

    const taskWhere = role === Role.ADMIN ? {} : { projectId: { in: projectIds } };

    const [
      totalProjects,
      activeProjects,
      completedProjects,
      onHoldProjects,
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks,
      highPriorityTasks,
      mediumPriorityTasks,
      lowPriorityTasks,
      overdueTasks,
    ] = await Promise.all([
      this.prisma.project.count({ where: projectWhere }),
      this.prisma.project.count({ where: { ...projectWhere, status: 'ACTIVE' } }),
      this.prisma.project.count({ where: { ...projectWhere, status: 'COMPLETED' } }),
      this.prisma.project.count({ where: { ...projectWhere, status: 'ON_HOLD' } }),
      this.prisma.task.count({ where: taskWhere }),
      this.prisma.task.count({ where: { ...taskWhere, status: 'TODO' } }),
      this.prisma.task.count({ where: { ...taskWhere, status: 'IN_PROGRESS' } }),
      this.prisma.task.count({ where: { ...taskWhere, status: 'COMPLETED' } }),
      this.prisma.task.count({ where: { ...taskWhere, priority: 'HIGH' } }),
      this.prisma.task.count({ where: { ...taskWhere, priority: 'MEDIUM' } }),
      this.prisma.task.count({ where: { ...taskWhere, priority: 'LOW' } }),
      this.prisma.task.count({ where: { ...taskWhere, dueDate: { lt: new Date() }, status: { not: 'COMPLETED' } } }),
    ]);

    const stats = {
      projects: {
        total: totalProjects,
        active: activeProjects,
        completed: completedProjects,
        onHold: onHoldProjects,
      },
      tasks: {
        total: totalTasks,
        todo: todoTasks,
        inProgress: inProgressTasks,
        completed: completedTasks,
        overdue: overdueTasks,
      },
      priority: {
        high: highPriorityTasks,
        medium: mediumPriorityTasks,
        low: lowPriorityTasks,
      },
    };

    await this.redis.set(cacheKey, stats, 300); // cache for 5 minutes
    return stats;
  }

  /**
   * Get workload distribution per member (cached).
   */
  async getWorkload(userId: string, role: Role) {
    const cacheKey = `dashboard:workload:${userId}:${role}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const projectWhere = role === Role.ADMIN ? {} : { OR: [{ ownerId: userId }, { memberIds: { has: userId } }] };
    const projects = await this.prisma.project.findMany({
      where: projectWhere,
      select: { id: true },
    });
    const projectIds = projects.map((p) => p.id);

    const taskWhere = role === Role.ADMIN ? {} : { projectId: { in: projectIds } };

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

    const filteredWorkload = workload.filter((u) => u.total > 0);

    await this.redis.set(cacheKey, filteredWorkload, 300);
    return filteredWorkload;
  }

  /**
   * Get list of overdue tasks (cached).
   */
  async getOverdue(userId: string, role: Role) {
    const cacheKey = `dashboard:overdue:${userId}:${role}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const projectWhere = role === Role.ADMIN ? {} : { OR: [{ ownerId: userId }, { memberIds: { has: userId } }] };
    const projects = await this.prisma.project.findMany({
      where: projectWhere,
      select: { id: true },
    });
    const projectIds = projects.map((p) => p.id);

    const taskWhere = role === Role.ADMIN ? {} : { projectId: { in: projectIds } };

    const overdueTasks = await this.prisma.task.findMany({
      where: {
        ...taskWhere,
        dueDate: { lt: new Date() },
        status: { not: TaskStatus.COMPLETED },
      },
      select: {
        id: true,
        title: true,
        dueDate: true,
        priority: true,
        status: true,
        project: { select: { name: true } },
      },
      orderBy: { dueDate: 'asc' },
    });

    await this.redis.set(cacheKey, overdueTasks, 300);
    return overdueTasks;
  }
}
