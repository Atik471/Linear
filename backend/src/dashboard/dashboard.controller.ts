import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';

interface AuthUser {
  id: string;
  role: Role;
}

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /**
   * GET /api/dashboard/stats
   */
  @Get('stats')
  getStats(@CurrentUser() user: AuthUser) {
    return this.dashboardService.getStats(user.id, user.role);
  }

  /**
   * GET /api/dashboard/workload
   */
  @Get('workload')
  getWorkload(@CurrentUser() user: AuthUser) {
    return this.dashboardService.getWorkload(user.id, user.role);
  }

  /**
   * GET /api/dashboard/overdue
   */
  @Get('overdue')
  getOverdue(@CurrentUser() user: AuthUser) {
    return this.dashboardService.getOverdue(user.id, user.role);
  }
}
