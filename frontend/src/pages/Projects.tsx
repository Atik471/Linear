import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import TaskDrawer from '../components/TaskDrawer';
import toast from 'react-hot-toast';
import { 
  FolderPlus, 
  Search, 
  Calendar, 
  User as UserIcon, 
  Users, 
  Trash2, 
  Edit, 
  Plus, 
  ArrowLeft, 
  Briefcase,
  CheckCircle,
  MoreVertical,
  PlusCircle,
  Clock,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

interface Project {
  id: string;
  name: string;
  description?: string;
  deadline?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD';
  memberIds: string[];
  ownerId: string;
  createdAt: string;
  owner: { id: string; name: string; email: string; avatarColor: string };
  _count: { tasks: number };
  tasks?: Task[];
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
}

interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'PM' | 'MEMBER';
  avatarColor: string;
}

const Projects: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter List States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'ON_HOLD'>('ALL');

  // Modals States
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskModalInitialStatus, setTaskModalInitialStatus] = useState<'TODO' | 'IN_PROGRESS' | 'COMPLETED'>('TODO');

  // Drawer States
  const [drawerTaskId, setDrawerTaskId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Form Field States — Project
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projDeadline, setProjDeadline] = useState('');
  const [projStatus, setProjStatus] = useState<'ACTIVE' | 'COMPLETED' | 'ON_HOLD'>('ACTIVE');
  const [projMembers, setProjMembers] = useState<string[]>([]);

  // Form Field States — Task
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [taskDue, setTaskDue] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  // Form Field States — Add Member to selected Project
  const [selectedMemberToAdd, setSelectedMemberToAdd] = useState('');

  // ─── Fetch Data ─────────────────────────────────────────

  const fetchProjects = async () => {
    try {
      const response = await api.get<Project[]>('/projects');
      setProjects(response.data);
      if (selectedProject) {
        // Refresh detail view if it's currently open
        const updatedDetail = response.data.find(p => p.id === selectedProject.id);
        if (updatedDetail) {
          fetchProjectDetail(updatedDetail.id);
        } else {
          setSelectedProject(null);
        }
      }
    } catch (err) {
      toast.error('Failed to load projects');
    }
  };

  const fetchProjectDetail = async (id: string) => {
    try {
      const response = await api.get<Project>(`/projects/${id}`);
      setSelectedProject(response.data);
    } catch (err) {
      toast.error('Failed to load project details');
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get<User[]>('/users');
      setAllUsers(response.data);
    } catch (err) {
      console.error('Failed to load workspace members:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchProjects(), fetchUsers()]);
      setLoading(false);
    };
    init();
  }, []);

  // ─── Project Handlers ────────────────────────────────────

  const openCreateModal = () => {
    setEditingProject(null);
    setProjName('');
    setProjDesc('');
    setProjDeadline('');
    setProjStatus('ACTIVE');
    setProjMembers([currentUser?.id || '']);
    setProjectModalOpen(true);
  };

  const openEditModal = (proj: Project) => {
    setEditingProject(proj);
    setProjName(proj.name);
    setProjDesc(proj.description || '');
    setProjDeadline(proj.deadline ? new Date(proj.deadline).toISOString().split('T')[0] : '');
    setProjStatus(proj.status);
    setProjMembers(proj.memberIds);
    setProjectModalOpen(true);
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) {
      toast.error('Project name is required');
      return;
    }

    try {
      const payload = {
        name: projName,
        description: projDesc,
        deadline: projDeadline ? new Date(projDeadline).toISOString() : undefined,
        status: projStatus,
        memberIds: projMembers,
      };

      if (editingProject) {
        await api.patch(`/projects/${editingProject.id}`, payload);
        toast.success('Project updated successfully');
      } else {
        await api.post('/projects', payload);
        toast.success('Project created successfully');
      }
      setProjectModalOpen(false);
      fetchProjects();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save project');
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project? This will permanently delete all associated tasks, comments, and attachments.')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted successfully');
      setSelectedProject(null);
      fetchProjects();
    } catch (err) {
      toast.error('Failed to delete project');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !selectedMemberToAdd) return;
    try {
      await api.post(`/projects/${selectedProject.id}/members`, { userId: selectedMemberToAdd });
      toast.success('Teammate added to project');
      setSelectedMemberToAdd('');
      fetchProjectDetail(selectedProject.id);
      fetchProjects();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add teammate');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!selectedProject) return;
    if (memberId === selectedProject.ownerId) {
      toast.error('Cannot remove project owner');
      return;
    }
    if (!window.confirm('Remove this member from the project?')) return;
    try {
      await api.delete(`/projects/${selectedProject.id}/members/${memberId}`);
      toast.success('Member removed');
      fetchProjectDetail(selectedProject.id);
      fetchProjects();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    }
  };

  // ─── Task Handlers ───────────────────────────────────────

  const openAddTaskModal = (status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED') => {
    setTaskModalInitialStatus(status);
    setTaskTitle('');
    setTaskDesc('');
    setTaskPriority('MEDIUM');
    setTaskDue('');
    setTaskAssignee('');
    setTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    if (!taskTitle.trim()) {
      toast.error('Task title is required');
      return;
    }

    try {
      const payload = {
        title: taskTitle,
        description: taskDesc,
        projectId: selectedProject.id,
        status: taskModalInitialStatus,
        priority: taskPriority,
        dueDate: taskDue ? new Date(taskDue).toISOString() : undefined,
        assignedTo: taskAssignee || undefined,
      };

      await api.post('/tasks', payload);
      toast.success('Task created successfully');
      setTaskModalOpen(false);
      fetchProjectDetail(selectedProject.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    }
  };

  // ─── HTML5 Drag & Drop Handlers ──────────────────────────

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: 'TODO' | 'IN_PROGRESS' | 'COMPLETED') => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId || !selectedProject) return;

    try {
      await api.patch(`/tasks/${taskId}`, { status: targetStatus });
      fetchProjectDetail(selectedProject.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to move task');
    }
  };

  // ─── Filters & Search computations ──────────────────────

  const filteredProjects = projects.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'badge-high';
      case 'MEDIUM': return 'badge-medium';
      case 'LOW': return 'badge-low';
      default: return '';
    }
  };

  const getProjectStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'badge-active';
      case 'COMPLETED': return 'badge-completed';
      case 'ON_HOLD': return 'badge-on-hold';
      default: return '';
    }
  };

  const hasWriteAccess = currentUser?.role === 'ADMIN' || currentUser?.role === 'PM';

  if (loading) {
    return (
      <div className="flex-col gap-4 flex animate-pulse">
        {/* Header skeleton */}
        <div className="flex justify-between items-center gap-4 flex-wrap mb-2">
          <div className="flex-col gap-2 flex w-full max-w-xs">
            <div className="skeleton h-8 w-40" />
            <div className="skeleton h-4 w-72" />
          </div>
          <div className="skeleton h-10 w-32" />
        </div>

        {/* Search bar & Filter skeletons */}
        <div className="card p-4 flex gap-4 items-center flex-wrap">
          <div className="skeleton h-9 w-64" />
          <div className="skeleton h-9 w-40" />
        </div>

        {/* Projects Grid Skeletons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-6 flex-col flex justify-between gap-4 h-48">
              <div className="flex-col flex gap-2">
                <div className="flex justify-between items-center">
                  <div className="skeleton h-5 w-16" />
                  <div className="skeleton h-4 w-24" />
                </div>
                <div className="skeleton h-6 w-48 mt-1" />
                <div className="skeleton h-4 w-full" />
              </div>
              <div className="flex justify-between items-center border-t border-subtle pt-3">
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-5 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-count-up" style={{ animationDuration: '0.3s' }}>
      
      {/* ─── VIEW 1: PROJECTS GRID LIST ─────────────────────── */}
      {!selectedProject && (
        <div className="flex-col gap-4 flex">
          {/* Header controls */}
          <div className="flex justify-between items-center gap-4 flex-wrap">
            <div>
              <h1 className="text-gradient font-semibold text-2xl">Projects List</h1>
              <p className="text-secondary text-xs">Access all workspace projects and kanban pipelines.</p>
            </div>
            {hasWriteAccess && (
              <button onClick={openCreateModal} className="btn btn-primary">
                <FolderPlus size={16} /> New Project
              </button>
            )}
          </div>

          {/* Search/Filter Bar */}
          <div className="card p-4 flex justify-between items-center gap-4 flex-wrap" style={{ background: 'var(--bg-surface)' }}>
            <div className="flex items-center relative w-full max-w-sm">
              <Search size={16} className="absolute left-3 text-muted" />
              <input
                type="text"
                placeholder="Search projects by name..."
                className="input"
                style={{ paddingLeft: 34 }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2 items-center">
              <span className="text-xs text-secondary font-medium">Filter status:</span>
              <select
                className="input cursor-pointer"
                style={{ width: 140, padding: '6px 12px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
              >
                <option value="ALL">All Projects</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
              </select>
            </div>
          </div>

          {/* Projects Grid */}
          {filteredProjects.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
              {filteredProjects.map((proj) => (
                <div 
                  key={proj.id} 
                  onClick={() => fetchProjectDetail(proj.id)}
                  className="card p-6 flex-col flex justify-between cursor-pointer hover:border-primary transition"
                  style={{ minHeight: 180 }}
                >
                  <div className="flex-col flex">
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <span className={`badge ${getProjectStatusBadgeClass(proj.status)}`}>
                        {proj.status}
                      </span>
                      {proj.deadline && (
                        <span className="text-xs text-muted flex items-center gap-1 font-medium">
                          <Calendar size={12} />
                          {new Date(proj.deadline).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
                      {proj.name}
                    </h3>
                    <p className="text-secondary text-xs truncate-multiple mb-4" style={{ lineClamp: 2, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' }}>
                      {proj.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="flex justify-between items-center border-t border-subtle pt-3 mt-2">
                    <div className="flex items-center gap-1">
                      <Users size={14} className="text-muted" />
                      <span className="text-xs text-secondary font-medium">
                        {proj.memberIds.length} members
                      </span>
                    </div>
                    <span className="badge badge-todo font-semibold text-xs">
                      {proj._count.tasks} Tasks
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card empty-state py-12">
              <Briefcase size={48} />
              <h3>No projects found</h3>
              <p>Try refining your search queries or filter attributes.</p>
            </div>
          )}
        </div>
      )}

      {/* ─── VIEW 2: PROJECT DETAIL + KANBAN ─────────────────── */}
      {selectedProject && (
        <div className="flex-col gap-6 flex">
          {/* Header row */}
          <div className="flex justify-between items-center gap-4 flex-wrap pb-4 border-b border-color">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setSelectedProject(null)} 
                className="btn btn-secondary btn-icon"
                title="Back to all projects"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-gradient font-semibold text-xl">{selectedProject.name}</h1>
                  <span className={`badge ${getProjectStatusBadgeClass(selectedProject.status)}`}>
                    {selectedProject.status}
                  </span>
                </div>
                <p className="text-secondary text-xs mt-1">{selectedProject.description || 'No description.'}</p>
              </div>
            </div>

            {/* Admin/PM Options */}
            <div className="flex gap-2">
              {hasWriteAccess && (
                <>
                  <button onClick={() => openEditModal(selectedProject)} className="btn btn-secondary">
                    <Edit size={14} /> Edit Project
                  </button>
                  {currentUser?.role === 'ADMIN' && (
                    <button onClick={() => handleDeleteProject(selectedProject.id)} className="btn btn-danger">
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Grid: Kanban (Left 75%) vs Member List (Right 25%) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20 }} className="grid-responsive">
            
            {/* Kanban Columns */}
            <div className="kanban-board">
              {(['TODO', 'IN_PROGRESS', 'COMPLETED'] as const).map((colStatus) => {
                const colTasks = selectedProject.tasks?.filter(t => t.status === colStatus) || [];
                const colTitle = colStatus === 'TODO' ? 'To Do' : colStatus === 'IN_PROGRESS' ? 'In Progress' : 'Completed';
                const colHeaderColor = colStatus === 'TODO' ? 'text-muted' : colStatus === 'IN_PROGRESS' ? 'text-primary' : 'text-success';

                return (
                  <div 
                    key={colStatus} 
                    className="kanban-column"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDrop(e, colStatus)}
                  >
                    <div className="kanban-column-header">
                      <span className={`font-semibold text-xs uppercase tracking-wider ${colHeaderColor}`}>
                        {colTitle} ({colTasks.length})
                      </span>
                      <button 
                        onClick={() => openAddTaskModal(colStatus)}
                        className="btn btn-ghost btn-icon"
                        title={`Add Task to ${colTitle}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="flex-col gap-2 flex" style={{ minHeight: 200 }}>
                      {colTasks.length > 0 ? (
                        colTasks.map(task => {
                          const assigneeUser = allUsers.find(u => u.id === task.assignedTo);
                          return (
                            <div 
                              key={task.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, task.id)}
                              className={`task-card ${task.priority === 'HIGH' ? 'priority-high' : task.priority === 'MEDIUM' ? 'priority-medium' : 'priority-low'}`}
                              onClick={() => {
                                setDrawerTaskId(task.id);
                                setDrawerOpen(true);
                              }}
                            >
                              <h4 className="font-semibold text-xs leading-tight mb-2 truncate" style={{ color: 'var(--text-primary)' }}>
                                {task.title}
                              </h4>
                              {task.description && (
                                <p className="text-muted text-xs truncate mb-3" style={{ fontSize: 11 }}>
                                  {task.description}
                                </p>
                              )}

                              <div className="flex justify-between items-center">
                                {/* Due Date indicator */}
                                {task.dueDate ? (
                                  <span className="text-muted flex items-center gap-1 font-semibold" style={{ fontSize: 10 }}>
                                    <Clock size={10} />
                                    {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                  </span>
                                ) : <div />}

                                {/* Assignee avatar */}
                                {assigneeUser ? (
                                  <div 
                                    className="avatar avatar-sm flex items-center justify-center text-white"
                                    style={{ backgroundColor: assigneeUser.avatarColor, width: 22, height: 22, fontSize: 10 }}
                                    title={assigneeUser.name}
                                  >
                                    {assigneeUser.name.charAt(0).toUpperCase()}
                                  </div>
                                ) : (
                                  <div className="avatar avatar-sm bg-hover text-muted flex items-center justify-center" style={{ width: 22, height: 22, fontSize: 10 }}>
                                    ?
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-center text-muted p-6 text-xs border border-dashed border-color rounded-lg mt-2">
                          Drag tasks here
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Teammates panel */}
            <div className="flex-col gap-4 flex">
              <div className="card p-5" style={{ background: 'var(--bg-surface)' }}>
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <Users size={16} className="text-primary" style={{ color: 'var(--color-primary)' }} />
                  Project Members
                </h3>
                
                {/* Member listing */}
                <div className="flex-col gap-3 flex mb-4 max-h-60 overflow-y-auto pr-1">
                  {allUsers
                    .filter(u => selectedProject.memberIds.includes(u.id))
                    .map(m => (
                      <div key={m.id} className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-2 truncate">
                          <div 
                            className="avatar avatar-sm flex items-center justify-center text-white"
                            style={{ backgroundColor: m.avatarColor, width: 26, height: 26, fontSize: 11 }}
                          >
                            {m.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-col truncate flex">
                            <span className="text-xs font-semibold truncate leading-tight">{m.name}</span>
                            <span className="text-muted truncate" style={{ fontSize: 9 }}>{m.role}</span>
                          </div>
                        </div>
                        
                        {/* Remove Member option */}
                        {hasWriteAccess && m.id !== selectedProject.ownerId && (
                          <button 
                            onClick={() => handleRemoveMember(m.id)}
                            className="btn btn-ghost p-1" 
                            style={{ borderRadius: '50%' }}
                            title="Remove member"
                          >
                            <Trash2 size={12} className="text-danger" />
                          </button>
                        )}
                      </div>
                    ))}
                </div>

                {/* Add member form */}
                {hasWriteAccess && (
                  <form onSubmit={handleAddMember} className="flex gap-2 border-t border-subtle pt-3">
                    <select
                      className="input flex-1"
                      style={{ padding: '6px' }}
                      value={selectedMemberToAdd}
                      onChange={(e) => setSelectedMemberToAdd(e.target.value)}
                      required
                    >
                      <option value="">Add Teammate...</option>
                      {allUsers
                        .filter(u => !selectedProject.memberIds.includes(u.id))
                        .map(u => (
                          <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                    </select>
                    <button type="submit" className="btn btn-primary px-2.5">
                      Add
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE / EDIT PROJECT ──────────────────── */}
      {projectModalOpen && (
        <div className="modal-overlay" onClick={() => setProjectModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="font-semibold text-lg">{editingProject ? 'Edit Project' : 'New Project'}</h3>
              <button onClick={() => setProjectModalOpen(false)} className="btn btn-ghost">Cancel</button>
            </div>
            <form onSubmit={handleProjectSubmit}>
              <div className="modal-body flex-col gap-4 flex">
                <div className="form-group">
                  <label className="form-label">Project Name</label>
                  <input
                    type="text"
                    className="input"
                    value={projName}
                    onChange={(e) => setProjName(e.target.value)}
                    placeholder="e.g. Redesign Landing Page"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="input"
                    value={projDesc}
                    onChange={(e) => setProjDesc(e.target.value)}
                    placeholder="Enter short description..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deadline</label>
                  <input
                    type="date"
                    className="input"
                    value={projDeadline}
                    onChange={(e) => setProjDeadline(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Project Status</label>
                  <select
                    className="input"
                    value={projStatus}
                    onChange={(e) => setProjStatus(e.target.value as any)}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                {/* Member selection checklist */}
                <div className="form-group border-t border-subtle pt-3">
                  <label className="form-label mb-2">Assign Team Members</label>
                  <div className="flex-col gap-2 overflow-y-auto max-h-40 border border-color rounded-lg p-3 flex">
                    {allUsers.map((u) => {
                      const isChecked = projMembers.includes(u.id);
                      return (
                        <label key={u.id} className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={u.id === currentUser?.id} // Creator is always member
                            onChange={() => {
                              if (isChecked) {
                                setProjMembers(projMembers.filter(id => id !== u.id));
                              } else {
                                setProjMembers([...projMembers, u.id]);
                              }
                            }}
                          />
                          <span>{u.name} ({u.role})</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setProjectModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Save Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD TASK ────────────────────────────────── */}
      {taskModalOpen && selectedProject && (
        <div className="modal-overlay" onClick={() => setTaskModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="font-semibold text-lg">Create Task</h3>
              <button onClick={() => setTaskModalOpen(false)} className="btn btn-ghost">Cancel</button>
            </div>
            <form onSubmit={handleTaskSubmit}>
              <div className="modal-body flex-col gap-4 flex">
                <div className="form-group">
                  <label className="form-label">Task Title</label>
                  <input
                    type="text"
                    className="input"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="e.g. Implement OAuth Flow"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="input"
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    placeholder="Enter short task specifications..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="input"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="input"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="input"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {allUsers
                      .filter(u => selectedProject.memberIds.includes(u.id))
                      .map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setTaskModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Create Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detailed Task Drawer */}
      <TaskDrawer 
        taskId={drawerTaskId}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onTaskUpdated={() => selectedProject && fetchProjectDetail(selectedProject.id)}
      />

    </div>
  );
};

export default Projects;
