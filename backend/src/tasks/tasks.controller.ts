import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  /**
   * POST /api/tasks
   * Admin & PM can create tasks; Members cannot
   */
  @Post()
  @Roles(Role.ADMIN, Role.PM)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateTaskDto) {
    return this.tasksService.create(dto);
  }

  /**
   * GET /api/tasks?projectId=&status=&priority=&assignedTo=&search=&sortBy=
   * All authenticated users
   */
  @Get()
  findAll(@Query() query: TaskQueryDto) {
    return this.tasksService.findAll(query);
  }

  /**
   * GET /api/tasks/workload
   * Workload summary per member (for dashboard)
   */
  @Get('workload')
  getWorkload(@Query('projectId') projectId?: string) {
    return this.tasksService.getWorkloadSummary(projectId);
  }

  /**
   * GET /api/tasks/:id
   * Full task detail including comments and attachments
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tasksService.findOne(id);
  }

  /**
   * PATCH /api/tasks/:id
   * All authenticated users can update (e.g. status change by Member)
   */
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(id, dto);
  }

  /**
   * DELETE /api/tasks/:id
   * Admin & PM only
   */
  @Delete(':id')
  @Roles(Role.ADMIN, Role.PM)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.tasksService.remove(id);
  }
}
