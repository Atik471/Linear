import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import TaskDrawer from '../components/TaskDrawer';
import toast from 'react-hot-toast';
import { 
  Search, 
  Plus, 
  Clock, 
  Calendar, 
  Users,
  Briefcase,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';

interface Project {
  id: string;
  name: string;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  projectId: string;
  assignedTo?: string;
  dueDate?: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  project: { id: string; name: string };
  createdAt: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

const Tasks: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('ALL');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('CREATED_DESC');

  // Task Drawer states
  const [drawerTaskId, setDrawerTaskId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Add Task Modal states
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskProject, setTaskProject] = useState('');
  const [taskPriority, setTaskPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [taskStatus, setTaskStatus] = useState<'TODO' | 'IN_PROGRESS' | 'COMPLETED'>('TODO');
  const [taskDue, setTaskDue] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  // ─── Fetch Data ─────────────────────────────────────────

  const fetchTasks = async () => {
    try {
      const response = await api.get<Task[]>('/tasks');
      setTasks(response.data);
    } catch (err) {
      toast.error('Failed to load tasks list');
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await api.get<Project[]>('/projects');
      setProjects(response.data);
      if (response.data.length > 0) {
        setTaskProject(response.data[0].id);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get<User[]>('/users');
      setUsers(response.data);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchTasks(), fetchProjects(), fetchUsers()]);
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    const assigneeParam = searchParams.get('assignee');
    if (assigneeParam) {
      setAssigneeFilter(assigneeParam);
    }
  }, [searchParams]);

  // ─── Inline Status Update ────────────────────────────────

  const handleInlineStatusChange = async (taskId: string, newStatus: 'TODO' | 'IN_PROGRESS' | 'COMPLETED') => {
    try {
      await api.patch(`/tasks/${taskId}`, { status: newStatus });
      toast.success('Task status updated');
      fetchTasks();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update task status');
    }
  };

  // ─── Create Task Handler ─────────────────────────────────

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskProject) {
      toast.error('Task title and project selection are required');
      return;
    }

    try {
      const payload = {
        title: taskTitle,
        description: taskDesc || undefined,
        projectId: taskProject,
        priority: taskPriority,
        status: taskStatus,
        dueDate: taskDue ? new Date(taskDue).toISOString() : undefined,
        assignedTo: taskAssignee || undefined,
      };

      await api.post('/tasks', payload);
      toast.success('Task created successfully');
      setTaskModalOpen(false);
      
      // Reset form
      setTaskTitle('');
      setTaskDesc('');
      setTaskDue('');
      setTaskAssignee('');

      fetchTasks();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    }
  };

  // ─── Filtering & Sorting ─────────────────────────────────

  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
    const matchesAssignee = assigneeFilter === 'ALL' || 
                            (assigneeFilter === 'UNASSIGNED' && !t.assignedTo) || 
                            t.assignedTo === assigneeFilter;
    const matchesProject = projectFilter === 'ALL' || t.projectId === projectFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesAssignee && matchesProject;
  });

  // Apply sorting
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortBy === 'DUE_ASC') {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    if (sortBy === 'DUE_DESC') {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
    }
    if (sortBy === 'PRIORITY_HIGH') {
      const priorityWeight = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    }
    if (sortBy === 'CREATED_ASC') {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    // Default: CREATED_DESC
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'badge-high';
      case 'MEDIUM': return 'badge-medium';
      case 'LOW': return 'badge-low';
      default: return '';
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'TODO': return 'badge-todo';
      case 'IN_PROGRESS': return 'badge-in-progress';
      case 'COMPLETED': return 'badge-completed';
      default: return '';
    }
  };

  if (loading) {
    return (
      <div className="flex-col gap-4 flex animate-pulse">
        {/* Header skeleton */}
        <div className="flex justify-between items-center gap-4 flex-wrap">
          <div className="flex-col gap-2 flex w-full max-w-xs">
            <div className="skeleton h-8 w-36" />
            <div className="skeleton h-4 w-72" />
          </div>
          <div className="skeleton h-10 w-28" />
        </div>

        {/* Filter / Search Bar Panel Skeleton */}
        <div className="card p-4 flex-col gap-3 flex">
          <div className="flex gap-4 items-center">
            <div className="skeleton h-9 w-64" />
            <div className="skeleton h-9 w-40" />
          </div>
          <div className="flex gap-4 items-center border-t border-subtle pt-3 flex-wrap">
            <div className="skeleton h-6 w-32" />
            <div className="skeleton h-6 w-32" />
            <div className="skeleton h-6 w-40" />
            <div className="skeleton h-6 w-32" />
          </div>
        </div>

        {/* Tasks Table Skeleton */}
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Project</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(6)].map((_, i) => (
                <tr key={i}>
                  <td><div className="skeleton h-4 w-48" /></td>
                  <td><div className="skeleton h-4 w-28" /></td>
                  <td><div className="skeleton h-5 w-16" /></td>
                  <td><div className="skeleton h-6 w-24" /></td>
                  <td><div className="skeleton h-4 w-20" /></td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="skeleton h-6 w-6 rounded-full" />
                      <div className="skeleton h-4 w-20" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-col gap-4 flex animate-count-up" style={{ animationDuration: '0.3s' }}>
      
      {/* Header */}
      <div className="flex justify-between items-center gap-4 flex-wrap">
        <div>
          <h1 className="text-gradient font-semibold text-2xl">Tasks List</h1>
          <p className="text-secondary text-xs">Search, sort, filter, and modify tasks across all projects.</p>
        </div>
        {projects.length > 0 && (
          <button onClick={() => setTaskModalOpen(true)} className="btn btn-primary">
            <Plus size={16} /> New Task
          </button>
        )}
      </div>

      {/* Filter / Search Bar Panel */}
      <div className="card p-4 flex-col gap-3 flex" style={{ background: 'var(--bg-surface)' }}>
        <div className="flex gap-4 flex-wrap items-center">
          {/* Text search */}
          <div className="flex items-center relative w-full max-w-sm">
            <Search size={16} className="absolute left-3 text-muted" />
            <input
              type="text"
              placeholder="Search by title, description..."
              className="input"
              style={{ paddingLeft: 34 }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ flex: 1 }} />

          {/* Sort By dropdown */}
          <div className="flex gap-2 items-center text-xs">
            <span className="text-secondary font-medium">Sort by:</span>
            <select
              className="input cursor-pointer"
              style={{ width: 140, padding: '6px' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="CREATED_DESC">Newest Created</option>
              <option value="CREATED_ASC">Oldest Created</option>
              <option value="DUE_ASC">Soonest Due</option>
              <option value="DUE_DESC">Furthest Due</option>
              <option value="PRIORITY_HIGH">Highest Priority</option>
            </select>
          </div>
        </div>

        {/* Dropdown Filters row */}
        <div className="flex gap-4 flex-wrap items-center text-xs pt-1 border-t border-subtle">
          {/* Status filter */}
          <div className="flex gap-1.5 items-center">
            <span className="text-muted font-semibold uppercase" style={{ fontSize: 10 }}>Status:</span>
            <select className="input p-1" style={{ width: 110, padding: '4px 8px' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          {/* Priority filter */}
          <div className="flex gap-1.5 items-center">
            <span className="text-muted font-semibold uppercase" style={{ fontSize: 10 }}>Priority:</span>
            <select className="input p-1" style={{ width: 110, padding: '4px 8px' }} value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
              <option value="ALL">All Priorities</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          {/* Project filter */}
          <div className="flex gap-1.5 items-center">
            <span className="text-muted font-semibold uppercase" style={{ fontSize: 10 }}>Project:</span>
            <select className="input p-1" style={{ width: 150, padding: '4px 8px' }} value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
              <option value="ALL">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Assignee filter */}
          <div className="flex gap-1.5 items-center">
            <span className="text-muted font-semibold uppercase" style={{ fontSize: 10 }}>Assignee:</span>
            <select className="input p-1" style={{ width: 140, padding: '4px 8px' }} value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}>
              <option value="ALL">All Members</option>
              <option value="UNASSIGNED">Unassigned</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tasks Table */}
      {sortedTasks.length > 0 ? (
        <div className="table-container card">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Project</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              {sortedTasks.map(t => {
                const assignee = users.find(u => u.id === t.assignedTo);
                return (
                  <tr key={t.id} onClick={() => { setDrawerTaskId(t.id); setDrawerOpen(true); }}>
                    <td className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {t.title}
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5 text-secondary">
                        <Briefcase size={12} className="text-muted" />
                        <span>{t.project.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${getPriorityBadgeClass(t.priority)}`}>
                        {t.priority}
                      </span>
                    </td>
                    {/* Status inline select */}
                    <td onClick={(e) => e.stopPropagation()}>
                      <select 
                        className="input p-1 cursor-pointer font-semibold text-xs text-center border-none"
                        style={{ 
                          width: 110, 
                          padding: '4px',
                          background: t.status === 'TODO' ? 'rgba(100,116,139,0.12)' : t.status === 'IN_PROGRESS' ? 'rgba(59,130,246,0.12)' : 'rgba(16,185,129,0.12)',
                          color: t.status === 'TODO' ? '#94a3b8' : t.status === 'IN_PROGRESS' ? '#60a5fa' : '#34d399'
                        }}
                        value={t.status}
                        onChange={(e) => handleInlineStatusChange(t.id, e.target.value as any)}
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    </td>
                    <td>
                      {t.dueDate ? (
                        <span className="text-muted flex items-center gap-1">
                          <Clock size={12} />
                          {new Date(t.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td>
                      {assignee ? (
                        <div className="flex items-center gap-1.5">
                          <div 
                            className="avatar avatar-sm flex items-center justify-center text-white"
                            style={{ backgroundColor: assignee.avatarColor, width: 22, height: 22, fontSize: 10 }}
                          >
                            {assignee.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-secondary font-medium">{assignee.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted italic">Unassigned</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card empty-state py-16">
          <FolderOpen size={48} />
          <h3>No tasks found</h3>
          <p>Create a task or change filter values to see results.</p>
        </div>
      )}

      {/* Task detail drawer */}
      <TaskDrawer
        taskId={drawerTaskId}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onTaskUpdated={fetchTasks}
      />

      {/* CREATE TASK MODAL */}
      {taskModalOpen && (
        <div className="modal-overlay" onClick={() => setTaskModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="font-semibold text-lg">New Task</h3>
              <button onClick={() => setTaskModalOpen(false)} className="btn btn-ghost">Cancel</button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="modal-body flex-col gap-4 flex">
                <div className="form-group">
                  <label className="form-label">Task Title</label>
                  <input
                    type="text"
                    className="input"
                    value={taskTitle}
                    onChange={e => setTaskTitle(e.target.value)}
                    placeholder="e.g. Write swagger docs"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="input"
                    value={taskDesc}
                    onChange={e => setTaskDesc(e.target.value)}
                    placeholder="Provide short task description..."
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Project</label>
                    <select
                      className="input"
                      value={taskProject}
                      onChange={e => setTaskProject(e.target.value)}
                      required
                    >
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                      className="input"
                      value={taskPriority}
                      onChange={e => setTaskPriority(e.target.value as any)}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="input"
                      value={taskStatus}
                      onChange={e => setTaskStatus(e.target.value as any)}
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input
                      type="date"
                      className="input"
                      value={taskDue}
                      onChange={e => setTaskDue(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="input"
                    value={taskAssignee}
                    onChange={e => setTaskAssignee(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setTaskModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Save Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Tasks;
