import { PrismaClient, Role, ProjectStatus, Priority, TaskStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ─── Clean existing data ──────────────────────────────
  await prisma.notification.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();
  console.log('🗑️  Cleared existing data');

  // ─── Users ────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Admin@123', 10);
  const pmHash = await bcrypt.hash('Pm@123', 10);
  const memberHash = await bcrypt.hash('Member@123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@linear.dev',
      passwordHash,
      name: 'Alex Admin',
      role: Role.ADMIN,
      avatarColor: '#4f46e5',
    },
  });

  const pm = await prisma.user.create({
    data: {
      email: 'pm@linear.dev',
      passwordHash: pmHash,
      name: 'Parker PM',
      role: Role.PM,
      avatarColor: '#0891b2',
    },
  });

  const member = await prisma.user.create({
    data: {
      email: 'member@linear.dev',
      passwordHash: memberHash,
      name: 'Morgan Member',
      role: Role.MEMBER,
      avatarColor: '#059669',
    },
  });

  console.log('👤 Created 3 demo users');

  // ─── Projects ─────────────────────────────────────────
  const project1 = await prisma.project.create({
    data: {
      name: 'E-Commerce Platform',
      description: 'A full-featured online store with payment integration and inventory management.',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      status: ProjectStatus.ACTIVE,
      ownerId: admin.id,
      memberIds: [admin.id, pm.id, member.id],
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Mobile Banking App',
      description: 'Cross-platform mobile application for secure banking and financial transactions.',
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
      status: ProjectStatus.ACTIVE,
      ownerId: pm.id,
      memberIds: [pm.id, member.id],
    },
  });

  const project3 = await prisma.project.create({
    data: {
      name: 'Analytics Dashboard',
      description: 'Business intelligence dashboard with real-time data visualization.',
      deadline: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago (overdue)
      status: ProjectStatus.ON_HOLD,
      ownerId: admin.id,
      memberIds: [admin.id, pm.id],
    },
  });

  console.log('📁 Created 3 projects');

  // ─── Tasks — Project 1 ────────────────────────────────
  const tasks1 = await prisma.task.createMany({
    data: [
      {
        title: 'Setup API Gateway',
        description: 'Configure API gateway with rate limiting and authentication middleware.',
        projectId: project1.id,
        assignedTo: pm.id,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        priority: Priority.HIGH,
        status: TaskStatus.IN_PROGRESS,
      },
      {
        title: 'Design Product Catalog UI',
        description: 'Create responsive product listing and detail pages.',
        projectId: project1.id,
        assignedTo: member.id,
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        priority: Priority.HIGH,
        status: TaskStatus.TODO,
      },
      {
        title: 'Integrate Stripe Payments',
        description: 'Implement secure payment flow with Stripe SDK including webhooks.',
        projectId: project1.id,
        assignedTo: pm.id,
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        priority: Priority.HIGH,
        status: TaskStatus.TODO,
      },
      {
        title: 'Setup CI/CD Pipeline',
        description: 'Configure GitHub Actions for automated testing and deployment.',
        projectId: project1.id,
        assignedTo: admin.id,
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        priority: Priority.MEDIUM,
        status: TaskStatus.COMPLETED,
      },
      {
        title: 'Write API Documentation',
        description: 'Document all REST endpoints using Swagger/OpenAPI specification.',
        projectId: project1.id,
        assignedTo: member.id,
        dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        priority: Priority.LOW,
        status: TaskStatus.TODO,
      },
    ],
  });

  // ─── Tasks — Project 2 ────────────────────────────────
  const tasks2 = await prisma.task.createMany({
    data: [
      {
        title: 'Implement Biometric Auth',
        description: 'Add Face ID and fingerprint authentication for mobile app.',
        projectId: project2.id,
        assignedTo: member.id,
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        priority: Priority.HIGH,
        status: TaskStatus.IN_PROGRESS,
      },
      {
        title: 'Transaction History Screen',
        description: 'Build paginated transaction history with filtering and export.',
        projectId: project2.id,
        assignedTo: pm.id,
        dueDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
        priority: Priority.MEDIUM,
        status: TaskStatus.TODO,
      },
      {
        title: 'Push Notification Service',
        description: 'Integrate Firebase Cloud Messaging for transaction alerts.',
        projectId: project2.id,
        assignedTo: member.id,
        dueDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        priority: Priority.MEDIUM,
        status: TaskStatus.COMPLETED,
      },
    ],
  });

  // ─── Tasks — Project 3 ────────────────────────────────
  const tasks3 = await prisma.task.createMany({
    data: [
      {
        title: 'Data Pipeline Architecture',
        description: 'Design ETL pipeline for ingesting multiple data sources.',
        projectId: project3.id,
        assignedTo: admin.id,
        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        priority: Priority.HIGH,
        status: TaskStatus.IN_PROGRESS,
      },
      {
        title: 'Chart Component Library',
        description: 'Build reusable chart components using Recharts.',
        projectId: project3.id,
        assignedTo: pm.id,
        dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        priority: Priority.MEDIUM,
        status: TaskStatus.TODO,
      },
    ],
  });

  console.log(`✅ Created ${tasks1.count + tasks2.count + tasks3.count} tasks`);

  // ─── Comments (on first task) ─────────────────────────
  const firstTask = await prisma.task.findFirst({ where: { projectId: project1.id } });
  if (firstTask) {
    await prisma.comment.createMany({
      data: [
        {
          taskId: firstTask.id,
          userId: pm.id,
          content: 'Started working on the rate limiting middleware. Should be done by EOD.',
        },
        {
          taskId: firstTask.id,
          userId: admin.id,
          content: 'Great progress! Make sure to handle the JWT refresh token flow as well.',
        },
      ],
    });
    console.log('💬 Created sample comments');
  }

  // ─── Activity Logs ────────────────────────────────────
  const logs = [
    { userId: admin.id, userName: admin.name, projectId: project1.id, projectName: project1.name, action: 'CREATED', entity: 'PROJECT', description: `Project "${project1.name}" was created` },
    { userId: pm.id, userName: pm.name, projectId: project2.id, projectName: project2.name, action: 'CREATED', entity: 'PROJECT', description: `Project "${project2.name}" was created` },
    { userId: admin.id, userName: admin.name, projectId: project1.id, projectName: project1.name, action: 'ASSIGNED', entity: 'TASK', description: `Task "Setup API Gateway" assigned to ${pm.name}` },
    { userId: admin.id, userName: admin.name, projectId: project1.id, projectName: project1.name, action: 'ASSIGNED', entity: 'MEMBER', description: `${member.name} added to "${project1.name}"` },
    { userId: pm.id, userName: pm.name, projectId: project1.id, projectName: project1.name, action: 'UPDATED', entity: 'TASK', description: `Task "Setup CI/CD Pipeline" marked as Completed` },
    { userId: pm.id, userName: pm.name, projectId: project2.id, projectName: project2.name, action: 'UPDATED', entity: 'TASK', description: `Task "Push Notification Service" marked as Completed` },
    { userId: admin.id, userName: admin.name, projectId: project3.id, projectName: project3.name, action: 'UPDATED', entity: 'PROJECT', description: `Project "${project3.name}" status changed to On Hold` },
  ];

  await prisma.activityLog.createMany({ data: logs });
  console.log('📋 Created activity logs');

  // ─── Notifications ────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      { userId: pm.id,     title: 'Task Assigned',   message: 'You have been assigned "Setup API Gateway" in E-Commerce Platform', isRead: false },
      { userId: member.id, title: 'Task Assigned',   message: 'You have been assigned "Design Product Catalog UI" in E-Commerce Platform', isRead: false },
      { userId: member.id, title: 'Task Assigned',   message: 'You have been assigned "Implement Biometric Auth" in Mobile Banking App', isRead: true },
      { userId: admin.id,  title: 'Project Updated', message: 'Analytics Dashboard status changed to On Hold', isRead: false },
    ],
  });
  console.log('🔔 Created notifications');

  console.log('\n✨ Seed complete!\n');
  console.log('Demo credentials:');
  console.log('  Admin  → admin@linear.dev  / Admin@123');
  console.log('  PM     → pm@linear.dev     / Pm@123');
  console.log('  Member → member@linear.dev / Member@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
