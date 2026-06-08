import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from './redis.service';
import { ConfigService } from '@nestjs/config';

// Mock ioredis
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => {
    return {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      keys: jest.fn(),
      disconnect: jest.fn(),
    };
  });
});

describe('RedisService', () => {
  let service: RedisService;
  let mockRedisClient: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RedisService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('redis://localhost:6379'),
          },
        },
      ],
    }).compile();

    service = module.get<RedisService>(RedisService);
    service.onModuleInit();
    mockRedisClient = (service as any).client;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('get', () => {
    it('should parse JSON string from redis', async () => {
      mockRedisClient.get.mockResolvedValue(JSON.stringify({ a: 1 }));
      const result = await service.get<{ a: number }>('key');
      expect(result).toEqual({ a: 1 });
      expect(mockRedisClient.get).toHaveBeenCalledWith('key');
    });

    it('should return null if key not found', async () => {
      mockRedisClient.get.mockResolvedValue(null);
      const result = await service.get('key');
      expect(result).toBeNull();
    });
  });

  describe('set', () => {
    it('should store stringified value', async () => {
      await service.set('key', { a: 1 });
      expect(mockRedisClient.set).toHaveBeenCalledWith('key', JSON.stringify({ a: 1 }));
    });

    it('should store value with TTL', async () => {
      await service.set('key', { a: 1 }, 60);
      expect(mockRedisClient.set).toHaveBeenCalledWith('key', JSON.stringify({ a: 1 }), 'EX', 60);
    });
  });

  describe('del', () => {
    it('should delete a key', async () => {
      await service.del('key');
      expect(mockRedisClient.del).toHaveBeenCalledWith('key');
    });
  });

  describe('delPattern', () => {
    it('should delete all keys matching pattern', async () => {
      mockRedisClient.keys.mockResolvedValue(['key1', 'key2']);
      await service.delPattern('key:*');
      expect(mockRedisClient.keys).toHaveBeenCalledWith('key:*');
      expect(mockRedisClient.del).toHaveBeenCalledWith('key1', 'key2');
    });

    it('should do nothing if no keys match pattern', async () => {
      mockRedisClient.keys.mockResolvedValue([]);
      await service.delPattern('key:*');
      expect(mockRedisClient.keys).toHaveBeenCalledWith('key:*');
      expect(mockRedisClient.del).not.toHaveBeenCalled();
    });
  });

  describe('invalidateDashboard', () => {
    it('should invalidate dashboard keys', async () => {
      mockRedisClient.keys.mockResolvedValue(['dashboard:stats', 'dashboard:workload']);
      await service.invalidateDashboard();
      expect(mockRedisClient.keys).toHaveBeenCalledWith('dashboard:*');
      expect(mockRedisClient.del).toHaveBeenCalledWith('dashboard:stats', 'dashboard:workload');
    });
  });

  describe('invalidateProjects', () => {
    it('should invalidate user specific projects list key', async () => {
      await service.invalidateProjects('user-1');
      expect(mockRedisClient.del).toHaveBeenCalledWith('projects:list:user-1');
    });

    it('should invalidate all project lists', async () => {
      mockRedisClient.keys.mockResolvedValue(['projects:list:user1', 'projects:list:user2']);
      await service.invalidateProjects();
      expect(mockRedisClient.keys).toHaveBeenCalledWith('projects:list:*');
      expect(mockRedisClient.del).toHaveBeenCalledWith('projects:list:user1', 'projects:list:user2');
    });
  });
});
