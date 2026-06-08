import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { AddMemberDto } from './dto/add-member.dto';

// Fields returned for every project in list views
const projectSelect = {
  id: true,
  name: true,
  description: true,
  deadline: true,
  status: true,
  memberIds: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  owner: {
    select: { id: true, name: true, email: true, avatarColor: true },
  },
  _count: { select: { tasks: true } },
};

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Create ───────────────────────────────────────────────

  async create(dto: CreateProjectDto, ownerId: string) {
    // Always include the creator as a member
    const memberIds = Array.from(
      new Set([ownerId, ...(dto.memberIds ?? [])]),
    );

    return this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
        status: dto.status,
        ownerId,
        memberIds,
      },
      select: projectSelect,
    });
  }

  // ─── Find All ─────────────────────────────────────────────

  async findAll(userId: string, role: string) {
    // Admins see all projects; PM and Member see only their projects
    const where =
      role === 'ADMIN'
        ? {}
        : {
            OR: [
              { ownerId: userId },
              { memberIds: { has: userId } },
            ],
          };

    return this.prisma.project.findMany({
      where,
      select: projectSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── Find One ─────────────────────────────────────────────

  async findOne(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      select: {
        ...projectSelect,
        tasks: {
          select: {
            id: true,
            title: true,
            description: true,
            assignedTo: true,
            dueDate: true,
            priority: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            _count: { select: { comments: true, attachments: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project not found`);
    }

    return project;
  }

  // ─── Update ───────────────────────────────────────────────

  async update(id: string, dto: UpdateProjectDto) {
    await this.findOne(id); // throws if not found

    return this.prisma.project.update({
      where: { id },
      data: {
        ...dto,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
      },
      select: projectSelect,
    });
  }

  // ─── Delete ───────────────────────────────────────────────

  async remove(id: string) {
    await this.findOne(id); // throws if not found

    // Tasks and their comments/attachments cascade via Prisma onDelete
    return this.prisma.project.delete({ where: { id } });
  }

  // ─── Members ─────────────────────────────────────────────

  async addMember(projectId: string, dto: AddMemberDto) {
    const project = await this.findOne(projectId);

    // Verify user exists
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');

    // Idempotent: only add if not already a member
    if (project.memberIds.includes(dto.userId)) {
      throw new BadRequestException('User is already a member of this project');
    }

    return this.prisma.project.update({
      where: { id: projectId },
      data: { memberIds: { push: dto.userId } },
      select: projectSelect,
    });
  }

  async removeMember(projectId: string, userId: string) {
    const project = await this.findOne(projectId);

    // Cannot remove the owner
    if (project.ownerId === userId) {
      throw new BadRequestException('Cannot remove the project owner');
    }

    const updatedMemberIds = project.memberIds.filter((id) => id !== userId);

    return this.prisma.project.update({
      where: { id: projectId },
      data: { memberIds: updatedMemberIds },
      select: projectSelect,
    });
  }

  // ─── Stats (for dashboard) ────────────────────────────────

  async getStats(userId: string, role: string) {
    const where =
      role === 'ADMIN'
        ? {}
        : { OR: [{ ownerId: userId }, { memberIds: { has: userId } }] };

    const [total, active, completed, onHold] = await Promise.all([
      this.prisma.project.count({ where }),
      this.prisma.project.count({ where: { ...where, status: 'ACTIVE' } }),
      this.prisma.project.count({ where: { ...where, status: 'COMPLETED' } }),
      this.prisma.project.count({ where: { ...where, status: 'ON_HOLD' } }),
    ]);

    return { total, active, completed, onHold };
  }
}
