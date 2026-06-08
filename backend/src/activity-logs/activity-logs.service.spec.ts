import { Test, TestingModule } from '@nestjs/testing';
import { ActivityLogsService } from './activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ActivityLogsService', () => {
  let service: ActivityLogsService;
  let prisma: PrismaService;

  const mockPrisma = {
    activityLog: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ActivityLogsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ActivityLogsService>(ActivityLogsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('log', () => {
    it('should create an activity log with the user name fetched from the database if not provided', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ name: 'Alice Smith' });
      mockPrisma.activityLog.create.mockResolvedValue({ id: 'log-1' });

      await service.log({
        userId: 'user-1',
        projectId: 'project-1',
        projectName: 'Project A',
        action: 'CREATED',
        entity: 'TASK',
        description: 'created task A',
      });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: { name: true },
      });
      expect(mockPrisma.activityLog.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          userName: 'Alice Smith',
          projectId: 'project-1',
          projectName: 'Project A',
          action: 'CREATED',
          entity: 'TASK',
          description: 'created task A',
        },
      });
    });

    it('should use provided userName if present', async () => {
      mockPrisma.activityLog.create.mockResolvedValue({ id: 'log-1' });

      await service.log({
        userId: 'user-1',
        userName: 'Alice Smith',
        projectId: 'project-1',
        projectName: 'Project A',
        action: 'CREATED',
        entity: 'TASK',
        description: 'created task A',
      });

      expect(mockPrisma.user.findUnique).not.toHaveBeenCalled();
      expect(mockPrisma.activityLog.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          userName: 'Alice Smith',
          projectId: 'project-1',
          projectName: 'Project A',
          action: 'CREATED',
          entity: 'TASK',
          description: 'created task A',
        },
      });
    });
  });

  describe('findAll', () => {
    it('should query activity logs optionally filtered by project ID', async () => {
      mockPrisma.activityLog.findMany.mockResolvedValue([]);

      await service.findAll(10, 'project-1');

      expect(mockPrisma.activityLog.findMany).toHaveBeenCalledWith({
        where: { projectId: 'project-1' },
        orderBy: { timestamp: 'desc' },
        take: 10,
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
    });
  });
});
