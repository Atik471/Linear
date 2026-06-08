import { IsOptional, IsEnum, IsString } from 'class-validator';
import { Priority, TaskStatus } from '@prisma/client';

export enum TaskSortBy {
  CREATED_DESC = 'createdAt_desc',
  CREATED_ASC = 'createdAt_asc',
  DUE_DATE_ASC = 'dueDate_asc',
  DUE_DATE_DESC = 'dueDate_desc',
  PRIORITY = 'priority',
  UPDATED_DESC = 'updatedAt_desc',
}

export class TaskQueryDto {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsString()
  assignedTo?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(TaskSortBy)
  sortBy?: TaskSortBy;

  @IsOptional()
  @IsString()
  overdueOnly?: string; // 'true' | 'false'
}
