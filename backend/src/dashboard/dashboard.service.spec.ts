import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from './dashboard.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { Role } from '@prisma/client';

describe('DashboardService', () => {
  let service: DashboardService;
  let mockPrisma: any;
  let mockRedis: any;

  beforeEach(async () => {
    mockPrisma = {
      project: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      task: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      user: {
        findMany: jest.fn(),
      },
    };

    mockRedis = {
      get: jest.fn(),
      set: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getStats', () => {
    it('should return cached value if present', async () => {
      const cachedData = { projects: { total: 5 } };
      mockRedis.get.mockResolvedValue(cachedData);

      const result = await service.getStats('user-1', Role.MEMBER);

      expect(result).toEqual(cachedData);
      expect(mockRedis.get).toHaveBeenCalledWith('dashboard:stats:user-1:MEMBER');
      expect(mockPrisma.project.count).not.toHaveBeenCalled();
    });

    it('should query database, cache result, and return stats if not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.project.findMany.mockResolvedValue([{ id: 'p-1' }]);
      mockPrisma.project.count.mockResolvedValue(1);
      mockPrisma.task.count.mockResolvedValue(2);

      const result = await service.getStats('user-1', Role.MEMBER);

      expect(mockPrisma.project.findMany).toHaveBeenCalledWith({
        where: { OR: [{ ownerId: 'user-1' }, { memberIds: { has: 'user-1' } }] },
        select: { id: true, status: true },
      });
      expect(mockPrisma.task.count).toHaveBeenCalledWith({
        where: { projectId: { in: ['p-1'] } },
      });
      expect(mockRedis.set).toHaveBeenCalledWith(
        'dashboard:stats:user-1:MEMBER',
        expect.any(Object),
        300,
      );
      expect(result.projects.total).toBe(1);
      expect(result.tasks.total).toBe(2);
    });
  });

  describe('getWorkload', () => {
    it('should return cached value if present', async () => {
      const cachedData = [{ id: 'u-1', total: 5 }];
      mockRedis.get.mockResolvedValue(cachedData);

      const result = await service.getWorkload('user-1', Role.MEMBER);

      expect(result).toEqual(cachedData);
      expect(mockRedis.get).toHaveBeenCalledWith('dashboard:workload:user-1:MEMBER');
      expect(mockPrisma.user.findMany).not.toHaveBeenCalled();
    });

    it('should query workload, cache, and return workload if not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.project.findMany.mockResolvedValue([{ id: 'p-1' }]);
      mockPrisma.user.findMany.mockResolvedValue([{ id: 'u-1', name: 'Alice' }]);
      mockPrisma.task.count.mockResolvedValue(3);

      const result = await service.getWorkload('user-1', Role.MEMBER);

      expect(result).toEqual([{ id: 'u-1', name: 'Alice', total: 3, completed: 3, inProgress: 3, todo: 3 }]);
      expect(mockRedis.set).toHaveBeenCalledWith(
        'dashboard:workload:user-1:MEMBER',
        expect.any(Object),
        300,
      );
    });
  });

  describe('getOverdue', () => {
    it('should return cached value if present', async () => {
      const cachedData = [{ id: 't-1', title: 'Overdue' }];
      mockRedis.get.mockResolvedValue(cachedData);

      const result = await service.getOverdue('user-1', Role.MEMBER);

      expect(result).toEqual(cachedData);
      expect(mockRedis.get).toHaveBeenCalledWith('dashboard:overdue:user-1:MEMBER');
      expect(mockPrisma.task.findMany).not.toHaveBeenCalled();
    });

    it('should query database, cache, and return overdue tasks if not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.project.findMany.mockResolvedValue([{ id: 'p-1' }]);
      mockPrisma.task.findMany.mockResolvedValue([{ id: 't-1', title: 'Overdue task' }]);

      const result = await service.getOverdue('user-1', Role.MEMBER);

      expect(result).toEqual([{ id: 't-1', title: 'Overdue task' }]);
      expect(mockPrisma.task.findMany).toHaveBeenCalledWith({
        where: {
          projectId: { in: ['p-1'] },
          dueDate: { lt: expect.any(Date) },
          status: { not: 'COMPLETED' },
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
      expect(mockRedis.set).toHaveBeenCalledWith(
        'dashboard:overdue:user-1:MEMBER',
        expect.any(Object),
        300,
      );
    });
  });
});
