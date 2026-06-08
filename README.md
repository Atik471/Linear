# Linear · Premium Collaboration & Task Workspace

A premium, full-stack Project & Task Collaboration Workspace inspired by Jira and Linear. Designed for high-velocity teams, this application offers role-based task scheduling, rich analytics, real-time-like notifications, kanban-style management, inline editing, task timelines, and robust file attachment management.

---

## ⚡ Core Features

### 🔑 1. Security & RBAC (Role-Based Access Control)
* **JWT Authentication**: Secure sessions with persistent JSON Web Tokens.
* **Granular Role Hierarchy**:
  * `ADMIN`: Full system CRUD access on projects, tasks, comments, and members.
  * `PM` (Project Manager): Create and manage projects, tasks, and member lists.
  * `MEMBER`: Work on assigned tasks, view projects, leave comments, and upload attachments.
* **Auto-validated Routes**: Robust route protection on both backend controllers (using NestJS Guards) and frontend components (React Protected Routes).

### 📊 2. Premium Analytics Dashboard
* **Dynamic KPI Counters**: Project totals, active pipelines, completed milestones, and immediate-attention overdue tasks. Includes smooth count-up visual animations.
* **Interactive Data Visualizations (Recharts)**:
  * **Task Status Distribution**: Circular donut display of Todo vs. In Progress vs. Completed tasks.
  * **Priority Load**: Vertical bar metrics showing task urgency breakdown.
  * **Project Timeline Trend**: Line projection analyzing sprint velocity.
  * **Workload Summary**: Split-stacked horizontal bar tracking task volumes per team member.
* **Recent Activity Feed**: Timeline list auditing workspace modifications.
* **Actionable Badges**: Highlights high-priority overdue tasks.

### 📋 3. Interactive Kanban Board & Projects
* **Project Pipelines**: View project grids featuring status tags, progress tracking bars, deadlines, and active member lists.
* **Column-based Board**: Tasks separated into `To Do`, `In Progress`, and `Completed` buckets.
* **Rich Task Details**: Cards showcase priority color tags, assignee heads, and deadline alerts.
* **Member Provisioning**: Slide members in or out of specific project instances on the fly.

### 🗄️ 4. Dynamic Tasks Table & Right Drawer Detailer
* **Robust Sorting & Filtering**: Instantly search by title/description, and filter tasks by project, assignee, status, or priority.
* **Task Drawer Slide-out**:
  * Detailed edit menu for description and titles.
  * Live **Comments Feed** to foster team conversation.
  * **Attachments Tray**: Drag-and-drop file upload to Cloudinary.
* **Inline Status Selectors**: Update tasks directly from the main list without entering detail modes.

### 🔔 5. Notification Center & Workloads
* **Topbar Inbox**: Bell icon detailing real-time unread items.
* **Unread Polling system**: Updates every 30 seconds to fetch newly assigned tasks.
* **Team Workload Page**: Visual workload cards tracking performance metrics per developer. Click cards to view the filtered task list of that specific user.

---

## ⚙️ Tech Stack & Middleware

| Layer | Technology |
|---|---|
| **Backend** | NestJS, TypeScript, Prisma ORM, Class Validator |
| **Frontend** | Vite, React 19, TypeScript, Vanilla CSS variables, Recharts |
| **Database** | MongoDB Atlas (Replica Set Cluster) |
| **Cache Store** | Redis (local container on port 6379) |
| **File Server** | Cloudinary API |
| **Scaffolding** | Docker Compose |

---

## 🚀 Step-by-Step Installation

### Prerequisites
* [Node.js](https://nodejs.org/) (v18+ recommended)
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for local Redis server)

---

### Step 1: Clone and Infrastructure Startup
1. Open Docker Desktop.
2. In the project root, start the local Redis instance:
   ```bash
   docker compose up -d
   ```

---

### Step 2: Configure Backend Environment
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Copy the template configuration file:
   ```bash
   cp .env.example .env
   ```
3. Edit backend `.env` variables:
   * **DATABASE_URL**: Input your MongoDB Atlas connection URL (e.g. `mongodb+srv://...`). Make sure the MongoDB cluster is a replica set (Atlas has this out-of-the-box).
   * **REDIS_URL**: Defaults to local instance `redis://localhost:6379`.
   * **JWT_SECRET**: Use a secure random string (minimum 32 characters).
   * **CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET**: Insert credentials from your [Cloudinary Console Dashboard](https://console.cloudinary.com/).

---

### Step 3: DB Setup and Seed
1. Install dependencies:
   ```bash
   npm install
   ```
2. Generate Prisma Client bindings:
   ```bash
   npm run prisma:generate
   ```
3. Push schema to MongoDB database:
   ```bash
   npm run prisma:push
   ```
4. Run the database seed to load demo workspace, users, and tasks:
   ```bash
   npm run prisma:seed
   ```

---

### Step 4: Run Backend Development Server
1. Start the hot-reload backend server:
   ```bash
   npm run start:dev
   ```
   The backend API will boot on `http://localhost:3000/api`.

---

### Step 5: Configure and Start Frontend
1. Open a new terminal tab and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment settings (if needed):
   ```bash
   # Make sure .env exists with VITE_API_URL pointing to '/api' or server port
   # VITE_API_URL is pre-configured to proxy to backend
   ```
4. Start the frontend Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## 👥 Demo Login Credentials

Pre-loaded accounts available right after running `npm run prisma:seed`. Quick-login buttons are also provided on the sign-in page to pre-populate these details:

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Admin** | `admin@linear.dev` | `AdminPass123` | Full CRUD permissions across all boards |
| **Project Manager** | `pm@linear.dev` | `PMPass123` | Create & modify projects/tasks |
| **Member** | `member@linear.dev` | `MemberPass123` | View assigned items, add comments & files |

---

## 🏛️ Project Directory Structure

```text
Linear/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma   # Mongoose-Prisma MongoDB schema (7 Models)
│   │   └── seed.ts         # Preloaded demo datasets
│   ├── src/
│   │   ├── auth/           # Passport JWT & Roles validation Guards
│   │   ├── projects/       # Projects CRUD controllers + membership handlers
│   │   ├── tasks/          # Tasks CRUD + custom validation rules
│   │   ├── comments/       # Comment threads
│   │   ├── attachments/    # File buffers → Cloudinary module
│   │   ├── activity-logs/  # Change audit service
│   │   ├── notifications/  # Topbar bell updates
│   │   └── redis/          # Redis connection client wrapper
│   └── .env.example        # Reference parameters
├── frontend/
│   ├── src/
│   │   ├── components/     # AppLayout, Sidebar, Topbar, TaskDrawer
│   │   ├── context/        # Auth, Theme contexts
│   │   ├── pages/          # Dashboard, Login, Projects, Register, Tasks, Team
│   │   ├── services/       # Axios API interceptor configurations
│   │   └── index.css       # Custom variables & mobile responsive layouts
│   └── package.json
└── docker-compose.yml      # Local Redis container setup
```
