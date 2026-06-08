import React, { useEffect, useState, useRef } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { 
  X, 
  Edit2, 
  Check, 
  MessageSquare, 
  Paperclip, 
  Trash2, 
  UploadCloud, 
  Calendar, 
  User as UserIcon,
  Tag,
  Briefcase,
  FileText
} from 'lucide-react';

interface TaskDrawerProps {
  taskId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onTaskUpdated?: () => void;
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; name: string; avatarColor: string; role: string };
}

interface Attachment {
  id: string;
  filename: string;
  cloudinaryUrl: string;
  fileSize: number;
  createdAt: string;
  user: { id: string; name: string };
}

interface TaskDetails {
  id: string;
  title: string;
  description?: string;
  projectId: string;
  assignedTo?: string;
  dueDate?: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  project: { id: string; name: string };
  comments: Comment[];
  attachments: Attachment[];
}

interface WorkspaceUser {
  id: string;
  name: string;
  avatarColor: string;
}

const TaskDrawer: React.FC<TaskDrawerProps> = ({ taskId, isOpen, onClose, onTaskUpdated }) => {
  const { user: currentUser } = useAuth();
  
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [workspaceUsers, setWorkspaceUsers] = useState<WorkspaceUser[]>([]);

  // Edit fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [status, setStatus] = useState<'TODO' | 'IN_PROGRESS' | 'COMPLETED'>('TODO');
  const [dueDate, setDueDate] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  // Comment field
  const [newComment, setNewComment] = useState('');

  // Attachment upload ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  // ─── Fetch Data ─────────────────────────────────────────

  const fetchTaskDetails = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const response = await api.get<TaskDetails>(`/tasks/${taskId}`);
      const data = response.data;
      setTask(data);
      
      // Initialize edit fields
      setTitle(data.title);
      setDescription(data.description || '');
      setPriority(data.priority);
      setStatus(data.status);
      setDueDate(data.dueDate ? new Date(data.dueDate).toISOString().split('T')[0] : '');
      setAssignedTo(data.assignedTo || '');
    } catch (err) {
      toast.error('Failed to load task details');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get<WorkspaceUser[]>('/users');
      setWorkspaceUsers(response.data);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  useEffect(() => {
    if (isOpen && taskId) {
      fetchTaskDetails();
      fetchUsers();
      setEditMode(false);
    }
  }, [isOpen, taskId]);

  // ─── Save Task Edits ─────────────────────────────────────

  const handleSaveEdits = async () => {
    if (!task) return;
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }

    try {
      const payload = {
        title,
        description,
        priority,
        status,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        assignedTo: assignedTo || null,
      };

      await api.patch(`/tasks/${task.id}`, payload);
      toast.success('Task updated');
      setEditMode(false);
      fetchTaskDetails();
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  // ─── Comments Handlers ───────────────────────────────────

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newComment.trim()) return;

    try {
      await api.post(`/tasks/${task.id}/comments`, { content: newComment });
      setNewComment('');
      fetchTaskDetails();
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add comment');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await api.delete(`/comments/${commentId}`);
      toast.success('Comment deleted');
      fetchTaskDetails();
      if (onTaskUpdated) onTaskUpdated();
    } catch (err) {
      toast.error('Failed to delete comment');
    }
  };

  // ─── Attachments Handlers ────────────────────────────────

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!task || !files || files.length === 0) return;

    const file = files[0];
    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      await api.post(`/tasks/${task.id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('File uploaded successfully');
      fetchTaskDetails();
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'File upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!window.confirm('Are you sure you want to delete this attachment?')) return;
    try {
      await api.delete(`/attachments/${attachmentId}`);
      toast.success('Attachment deleted');
      fetchTaskDetails();
      if (onTaskUpdated) onTaskUpdated();
    } catch (err) {
      toast.error('Failed to delete attachment');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay back-shadow */}
      <div className="drawer-overlay" onClick={onClose} />
      
      {/* Sliding panel */}
      <div className="drawer">
        {loading || !task ? (
          <div className="flex items-center justify-center h-full">
            <div className="spinner" style={{ width: 32, height: 32 }} />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="drawer-header flex justify-between items-center bg-surface-2" style={{ backgroundColor: 'var(--bg-surface-2)' }}>
              <div className="flex items-center gap-2 truncate">
                <Briefcase size={16} className="text-muted" />
                <span className="text-xs text-secondary font-semibold truncate">
                  {task.project.name}
                </span>
              </div>
              <div className="flex gap-2 items-center">
                <button 
                  onClick={() => setEditMode(!editMode)} 
                  className={`btn btn-sm ${editMode ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {editMode ? <><Check size={13} /> Save</> : <><Edit2 size={13} /> Edit</>}
                </button>
                <button onClick={onClose} className="btn btn-ghost btn-icon">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="drawer-body flex-col gap-5 flex">
              
              {/* Task Details / Edit Section */}
              <div className="flex-col gap-4 flex border-b border-color pb-5">
                {editMode ? (
                  // EDIT MODE
                  <div className="flex-col gap-3 flex">
                    <div className="form-group">
                      <label className="form-label">Task Title</label>
                      <input 
                        type="text" 
                        className="input" 
                        value={title} 
                        onChange={(e) => setTitle(e.target.value)} 
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea 
                        className="input" 
                        value={description} 
                        onChange={(e) => setDescription(e.target.value)} 
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="form-group">
                        <label className="form-label">Status</label>
                        <select 
                          className="input" 
                          value={status} 
                          onChange={(e) => setStatus(e.target.value as any)}
                        >
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Priority</label>
                        <select 
                          className="input" 
                          value={priority} 
                          onChange={(e) => setPriority(e.target.value as any)}
                        >
                          <option value="LOW">Low</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="HIGH">High</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="form-group">
                        <label className="form-label">Due Date</label>
                        <input 
                          type="date" 
                          className="input" 
                          value={dueDate} 
                          onChange={(e) => setDueDate(e.target.value)} 
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Assignee</label>
                        <select 
                          className="input" 
                          value={assignedTo} 
                          onChange={(e) => setAssignedTo(e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {workspaceUsers.map(u => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button onClick={handleSaveEdits} className="btn btn-primary w-full mt-2">
                      Save Changes
                    </button>
                  </div>
                ) : (
                  // READ MODE
                  <div className="flex-col gap-3 flex">
                    <h2 className="font-semibold text-base leading-snug" style={{ color: 'var(--text-primary)' }}>
                      {task.title}
                    </h2>
                    <p className="text-secondary text-xs leading-relaxed">
                      {task.description || 'No description provided.'}
                    </p>

                    {/* Metadata attributes grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '8px 16px' }} className="text-xs mt-2">
                      <span className="text-muted">Status:</span>
                      <div>
                        <span className={`badge ${
                          task.status === 'TODO' ? 'badge-todo' : task.status === 'IN_PROGRESS' ? 'badge-in-progress' : 'badge-completed'
                        }`}>
                          {task.status}
                        </span>
                      </div>
                      <span className="text-muted">Priority:</span>
                      <div>
                        <span className={`badge ${
                          task.priority === 'HIGH' ? 'badge-high' : task.priority === 'MEDIUM' ? 'badge-medium' : 'badge-low'
                        }`}>
                          {task.priority}
                        </span>
                      </div>
                      <span className="text-muted">Due Date:</span>
                      <span className="text-secondary font-medium">
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' }) : 'No due date'}
                      </span>
                      <span className="text-muted">Assignee:</span>
                      <div>
                        {task.assignedTo ? (
                          <div className="flex items-center gap-1.5 text-secondary font-medium">
                            <div 
                              className="avatar avatar-sm flex items-center justify-center text-white"
                              style={{ backgroundColor: workspaceUsers.find(u => u.id === task.assignedTo)?.avatarColor, width: 20, height: 20, fontSize: 9 }}
                            >
                              {workspaceUsers.find(u => u.id === task.assignedTo)?.name.charAt(0).toUpperCase()}
                            </div>
                            <span>{workspaceUsers.find(u => u.id === task.assignedTo)?.name}</span>
                          </div>
                        ) : (
                          <span className="text-muted italic">Unassigned</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Attachments Section */}
              <div className="flex-col gap-3 flex border-b border-color pb-5">
                <h3 className="font-semibold text-xs uppercase tracking-wider text-secondary flex items-center gap-2">
                  <Paperclip size={14} /> Attachments ({task.attachments.length})
                </h3>
                
                {/* Upload drag drop zone */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center border border-dashed border-color rounded-lg py-4 cursor-pointer hover:bg-hover transition bg-surface-2"
                  style={{ backgroundColor: 'var(--bg-surface-2)', borderStyle: 'dashed' }}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    onChange={handleFileUpload} 
                    style={{ display: 'none' }}
                    disabled={uploading}
                  />
                  {uploading ? (
                    <div className="spinner" style={{ width: 16, height: 16 }} />
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-muted font-semibold">
                      <UploadCloud size={16} />
                      <span>Upload file (Max. 10MB)</span>
                    </div>
                  )}
                </div>

                {/* List of files */}
                {task.attachments.length > 0 && (
                  <div className="flex-col gap-2 mt-1 flex">
                    {task.attachments.map(file => (
                      <div key={file.id} className="flex justify-between items-center p-2.5 rounded-lg border border-color bg-surface-2 hover:bg-hover transition" style={{ backgroundColor: 'var(--bg-surface-2)' }}>
                        <a 
                          href={file.cloudinaryUrl} 
                          target="_blank" 
                          rel="noreferrer"
                          className="flex items-center gap-2 text-xs truncate hover:underline text-primary flex-1"
                          style={{ color: 'var(--color-primary)' }}
                        >
                          <FileText size={14} className="text-muted" />
                          <span className="truncate font-medium">{file.filename}</span>
                          <span className="text-muted" style={{ fontSize: 9 }}>({formatFileSize(file.fileSize)})</span>
                        </a>
                        {(currentUser?.role === 'ADMIN' || file.user.id === currentUser?.id) && (
                          <button 
                            onClick={() => handleDeleteAttachment(file.id)}
                            className="btn btn-ghost p-1"
                            title="Delete file"
                          >
                            <Trash2 size={12} className="text-danger" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Comments Section */}
              <div className="flex-col gap-3 flex">
                <h3 className="font-semibold text-xs uppercase tracking-wider text-secondary flex items-center gap-2">
                  <MessageSquare size={14} /> Comments ({task.comments.length})
                </h3>

                {/* List of comments */}
                <div className="flex-col gap-3 flex" style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {task.comments.length > 0 ? (
                    task.comments.map(c => (
                      <div key={c.id} className="flex gap-2.5 text-xs">
                        <div 
                          className="avatar avatar-sm flex items-center justify-center text-white"
                          style={{ backgroundColor: c.user.avatarColor, width: 22, height: 22, fontSize: 9 }}
                        >
                          {c.user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-col flex flex-1 p-2.5 rounded-lg bg-surface-2 border border-color" style={{ backgroundColor: 'var(--bg-surface-2)' }}>
                          <div className="flex justify-between items-center gap-2 mb-1">
                            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{c.user.name}</span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-muted" style={{ fontSize: 9 }}>
                                {new Date(c.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                              </span>
                              {(currentUser?.role === 'ADMIN' || c.user.id === currentUser?.id) && (
                                <button 
                                  onClick={() => handleDeleteComment(c.id)}
                                  className="text-danger hover:underline font-semibold"
                                  style={{ fontSize: 9, background: 'none', border: 'none', cursor: 'pointer' }}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-secondary leading-normal" style={{ fontSize: 11 }}>{c.content}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="text-muted italic text-xs py-2">No comments yet. Start the conversation!</span>
                  )}
                </div>

                {/* Add comment form */}
                <form onSubmit={handleAddComment} className="flex gap-2 mt-2">
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="Type a comment..." 
                    value={newComment} 
                    onChange={(e) => setNewComment(e.target.value)} 
                    required
                  />
                  <button type="submit" className="btn btn-primary">
                    Send
                  </button>
                </form>
              </div>

            </div>
          </>
        )}
      </div>
    </>
  );
};

export default TaskDrawer;
