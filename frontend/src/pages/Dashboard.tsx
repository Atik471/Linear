import React, { useEffect, useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
  Folder, 
  CheckCircle, 
  AlertTriangle, 
  ListTodo, 
  Clock,
  TrendingUp,
  Activity,
  User as UserIcon,
  Users
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  LineChart, 
  Line, 
  CartesianGrid 
} from 'recharts';

interface DashboardStats {
  projects: { total: number; active: number; completed: number; onHold: number };
  tasks: { total: number; todo: number; inProgress: number; completed: number; overdue: number };
  priority: { high: number; medium: number; low: number };
}

interface WorkloadUser {
  id: string;
  name: string;
  avatarColor: string;
  role: string;
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
}

interface OverdueTask {
  id: string;
  title: string;
  dueDate: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: string;
  project: { name: string };
}

interface ActivityLog {
  id: string;
  timestamp: string;
  userName: string;
  projectName?: string;
  action: string;
  entity: string;
  description: string;
}

// Simple Count-Up Component for premium KPI card animations
const CountUp: React.FC<{ end: number }> = ({ end }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (end <= 0) {
      setCount(0);
      return;
    }
    let start = 0;
    const duration = 800; // ms
    const increment = end / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [end]);

  return <>{count}</>;
};

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [workload, setWorkload] = useState<WorkloadUser[]>([]);
  const [overdue, setOverdue] = useState<OverdueTask[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [statsRes, workloadRes, overdueRes, activitiesRes] = await Promise.all([
          api.get<DashboardStats>('/dashboard/stats'),
          api.get<WorkloadUser[]>('/dashboard/workload'),
          api.get<OverdueTask[]>('/dashboard/overdue'),
          api.get<ActivityLog[]>('/activity-logs?limit=8')
        ]);
        setStats(statsRes.data);
        setWorkload(workloadRes.data);
        setOverdue(overdueRes.data);
        setActivities(activitiesRes.data);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        toast.error('Failed to load analytics dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex-col gap-4 flex animate-pulse">
        {/* Title skeleton */}
        <div className="flex justify-between items-center mb-2">
          <div className="flex-col gap-2 flex w-full max-w-xs">
            <div className="skeleton h-8 w-48" />
            <div className="skeleton h-4 w-72" />
          </div>
        </div>

        {/* KPI Cards Row (5 Cards) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-5 flex-col flex gap-3 h-28" style={{ border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
              <div className="flex justify-between items-center">
                <div className="skeleton h-3.5 w-24" />
                <div className="skeleton h-4 w-4 rounded-full" />
              </div>
              <div className="skeleton h-8 w-12" />
              <div className="skeleton h-3 w-28" />
            </div>
          ))}
        </div>

        {/* Row 2: Status & Priority Charts */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {[...Array(2)].map((_, i) => (
            <div key={i} className="card p-5 flex-col flex gap-4 h-64">
              <div className="skeleton h-4 w-36" />
              <div className="skeleton w-full flex-1" />
            </div>
          ))}
        </div>

        {/* Row 3: Progress Line Chart & Workload Horizontal Chart */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {[...Array(2)].map((_, i) => (
            <div key={i} className="card p-5 flex-col flex gap-4 h-64">
              <div className="skeleton h-4 w-36" />
              <div className="skeleton w-full flex-1" />
            </div>
          ))}
        </div>

        {/* Row 4: Timeline Activities & Overdue Tasks */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {[...Array(2)].map((_, i) => (
            <div key={i} className="card p-5 flex-col flex gap-4 h-72">
              <div className="skeleton h-4 w-36" />
              <div className="flex-col gap-3 flex mt-2">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="flex gap-3 items-center">
                    <div className="skeleton h-8 w-8 rounded-full" />
                    <div className="flex-col gap-1.5 flex flex-1">
                      <div className="skeleton h-3 w-24" />
                      <div className="skeleton h-3 w-48" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ─── Chart Data Formatting ─────────────────────────────
  
  // 1. Task Status Distribution (Donut)
  const statusData = [
    { name: 'To Do', value: stats.tasks.todo, color: '#94a3b8' },
    { name: 'In Progress', value: stats.tasks.inProgress, color: '#3b82f6' },
    { name: 'Completed', value: stats.tasks.completed, color: '#10b981' }
  ].filter(item => item.value > 0);

  // 2. Tasks by Priority (Bar)
  const priorityData = [
    { name: 'High', count: stats.priority.high, color: '#ef4444' },
    { name: 'Medium', count: stats.priority.medium, color: '#f59e0b' },
    { name: 'Low', count: stats.priority.low, color: '#10b981' }
  ];

  // 3. Project Progress Trend (Line - Mocked timeline progress)
  const trendData = [
    { name: 'Week 1', completionRate: 20 },
    { name: 'Week 2', completionRate: 35 },
    { name: 'Week 3', completionRate: 48 },
    { name: 'Week 4', completionRate: stats.projects.total > 0 
      ? Math.round((stats.projects.completed / stats.projects.total) * 100)
      : 60 
    }
  ];

  // 4. Team Workload (Horizontal Bar)
  const workloadData = workload.map(user => ({
    name: user.name,
    'Completed': user.completed,
    'Pending': user.total - user.completed
  }));

  return (
    <div className="flex-col gap-4 flex animate-count-up" style={{ animationDuration: '0.4s' }}>
      
      {/* Page Title */}
      <div className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-gradient font-semibold text-2xl">Workspace Analytics</h1>
          <p className="text-secondary text-xs">Real-time collaboration activity, task completion status, and project deadlines.</p>
        </div>
      </div>

      {/* KPI Cards Row (5 Cards) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
        {/* Total Projects */}
        <div className="kpi-card indigo">
          <div className="flex justify-between items-center text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Projects</span>
            <Folder size={18} />
          </div>
          <div className="font-semibold text-3xl mt-3" style={{ color: 'var(--text-primary)' }}>
            <CountUp end={stats.projects.total} />
          </div>
          <div className="text-xs text-muted mt-1">
            {stats.projects.active} active · {stats.projects.onHold} on hold
          </div>
        </div>

        {/* Active Projects */}
        <div className="kpi-card blue">
          <div className="flex justify-between items-center text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Projects</span>
            <TrendingUp size={18} />
          </div>
          <div className="font-semibold text-3xl mt-3" style={{ color: 'var(--text-primary)' }}>
            <CountUp end={stats.projects.active} />
          </div>
          <div className="text-xs text-muted mt-1">
            Projects active in pipeline
          </div>
        </div>

        {/* Total Tasks */}
        <div className="kpi-card amber">
          <div className="flex justify-between items-center text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Tasks</span>
            <ListTodo size={18} />
          </div>
          <div className="font-semibold text-3xl mt-3" style={{ color: 'var(--text-primary)' }}>
            <CountUp end={stats.tasks.total} />
          </div>
          <div className="text-xs text-muted mt-1">
            {stats.tasks.inProgress} in progress · {stats.tasks.todo} todo
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="kpi-card green">
          <div className="flex justify-between items-center text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Completed Tasks</span>
            <CheckCircle size={18} />
          </div>
          <div className="font-semibold text-3xl mt-3" style={{ color: 'var(--text-primary)' }}>
            <CountUp end={stats.tasks.completed} />
          </div>
          <div className="text-xs text-muted mt-1">
            {stats.tasks.total > 0 ? Math.round((stats.tasks.completed / stats.tasks.total) * 100) : 0}% completion rate
          </div>
        </div>

        {/* Overdue Tasks */}
        <div className="kpi-card red">
          <div className="flex justify-between items-center text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Overdue Tasks</span>
            <AlertTriangle size={18} />
          </div>
          <div className="font-semibold text-3xl mt-3" style={{ color: 'var(--text-primary)' }}>
            <CountUp end={stats.tasks.overdue} />
          </div>
          <div className="text-xs text-muted mt-1">
            Require immediate attention
          </div>
        </div>
      </div>

      {/* Row 2: Status & Priority Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        {/* Status distribution Donut */}
        <div className="card p-5 flex-col flex">
          <h3 className="font-semibold text-sm mb-4">Task Status Distribution</h3>
          <div style={{ width: '100%', height: 220 }}>
            {statusData.length > 0 ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      background: 'var(--bg-surface-2)', 
                      border: '1px solid var(--border-color)', 
                      borderRadius: 8,
                      color: 'var(--text-primary)' 
                    }} 
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">
                <ListTodo size={40} />
                <h3>No task data available</h3>
              </div>
            )}
          </div>
        </div>

        {/* Priority Bar Chart */}
        <div className="card p-5 flex-col flex">
          <h3 className="font-semibold text-sm mb-4">Tasks by Priority</h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ 
                    background: 'var(--bg-surface-2)', 
                    border: '1px solid var(--border-color)', 
                    borderRadius: 8,
                    color: 'var(--text-primary)' 
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Progress Line Chart & Workload Horizontal Chart */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        {/* Project progress trend */}
        <div className="card p-5 flex-col flex">
          <h3 className="font-semibold text-sm mb-4">Project Progress Trend</h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} unit="%" />
                <Tooltip
                  contentStyle={{ 
                    background: 'var(--bg-surface-2)', 
                    border: '1px solid var(--border-color)', 
                    borderRadius: 8,
                    color: 'var(--text-primary)' 
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="completionRate" 
                  name="Completion %"
                  stroke="var(--color-primary)" 
                  strokeWidth={2}
                  activeDot={{ r: 6 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Team workload */}
        <div className="card p-5 flex-col flex">
          <h3 className="font-semibold text-sm mb-4">Team Workload Summary</h3>
          <div style={{ width: '100%', height: 220 }}>
            {workloadData.length > 0 ? (
              <ResponsiveContainer>
                <BarChart data={workloadData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={11} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" stroke="var(--text-muted)" fontSize={11} width={80} />
                  <Tooltip
                    contentStyle={{ 
                      background: 'var(--bg-surface-2)', 
                      border: '1px solid var(--border-color)', 
                      borderRadius: 8,
                      color: 'var(--text-primary)' 
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Completed" stackId="a" fill="#10b981" />
                  <Bar dataKey="Pending" stackId="a" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">
                <Users size={40} />
                <h3>No active workloads</h3>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 4: Timeline Activities & Overdue Tasks */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        {/* Recent Activities */}
        <div className="card p-5 flex-col flex">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Activity size={16} className="text-primary" style={{ color: 'var(--color-primary)' }} />
            Recent Activity Feed
          </h3>
          <div className="flex-col gap-4 mt-2 overflow-y-auto" style={{ maxHeight: 280, display: 'flex' }}>
            {activities.length > 0 ? (
              activities.map((log) => (
                <div key={log.id} className="flex gap-3 text-xs leading-normal">
                  <div className="flex items-center justify-center flex-shrink-0 bg-hover rounded-full text-secondary" style={{ width: 24, height: 24, backgroundColor: 'var(--bg-hover)' }}>
                    <UserIcon size={12} />
                  </div>
                  <div className="flex-col flex" style={{ flex: 1 }}>
                    <span className="font-medium text-primary" style={{ color: 'var(--text-primary)' }}>
                      {log.userName}
                    </span>
                    <span className="text-secondary mt-0.5">{log.description}</span>
                    <span className="text-muted mt-1 flex items-center gap-1 font-semibold" style={{ fontSize: 10 }}>
                      <Clock size={10} />
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-muted p-4 text-xs">No recent activities recorded</div>
            )}
          </div>
        </div>

        {/* Overdue list */}
        <div className="card p-5 flex-col flex">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2 text-danger" style={{ color: 'var(--color-danger)' }}>
            <AlertTriangle size={16} />
            High Priority Overdue Tasks
          </h3>
          <div className="flex-col gap-2 mt-2 overflow-y-auto" style={{ maxHeight: 280, display: 'flex' }}>
            {overdue.length > 0 ? (
              overdue.map((task) => (
                <div key={task.id} className="flex justify-between items-center p-3 rounded-lg border border-color hover:bg-hover bg-surface-2 transition" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}>
                  <div className="flex-col truncate flex" style={{ flex: 1, marginRight: 8 }}>
                    <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {task.title}
                    </span>
                    <span className="text-muted truncate mt-0.5" style={{ fontSize: 10 }}>
                      {task.project.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge badge-high text-xs">{task.priority}</span>
                    <span className="text-muted flex items-center gap-1 font-semibold" style={{ fontSize: 10, color: 'var(--color-danger)' }}>
                      <Clock size={10} />
                      {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state py-8">
                <CheckCircle size={32} className="text-success" style={{ color: 'var(--color-success)', opacity: 0.8 }} />
                <h3 className="mt-2 text-xs font-semibold">Workspace is clean</h3>
                <p className="text-muted text-xs">No tasks are currently overdue!</p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
