import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
  Users, 
  Mail, 
  Shield, 
  ListTodo, 
  CheckCircle2, 
  Hourglass,
  ExternalLink
} from 'lucide-react';

interface MemberWorkload {
  id: string;
  name: string;
  avatarColor: string;
  role: 'ADMIN' | 'PM' | 'MEMBER';
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
}

const Team: React.FC = () => {
  const [members, setMembers] = useState<MemberWorkload[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchTeamWorkload = async () => {
    try {
      setLoading(true);
      const response = await api.get<MemberWorkload[]>('/tasks/workload');
      setMembers(response.data);
    } catch (err) {
      toast.error('Failed to load team workloads');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamWorkload();
  }, []);

  const handleMemberClick = (memberId: string) => {
    navigate(`/tasks?assignee=${memberId}`);
  };

  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'badge-admin';
      case 'PM': return 'badge-pm';
      default: return 'badge-member';
    }
  };

  if (loading) {
    return (
      <div className="flex-col gap-4 flex animate-pulse">
        {/* Title skeleton */}
        <div className="flex-col gap-2 flex w-full max-w-xs mb-2">
          <div className="skeleton h-8 w-48" />
          <div className="skeleton h-4 w-72" />
        </div>

        {/* Members Grid Skeletons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-6 flex-col flex gap-4 h-48" style={{ background: 'var(--bg-surface)' }}>
              {/* Profile Header Skeleton */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="skeleton h-12 w-12 rounded-full" />
                  <div className="flex-col gap-1.5 flex">
                    <div className="skeleton h-4 w-24" />
                    <div className="skeleton h-3 w-36" />
                  </div>
                </div>
                <div className="skeleton h-5 w-16" />
              </div>

              {/* Workload Stats grid skeleton */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }} className="p-3 rounded-lg border border-color">
                <div className="flex-col gap-1.5 flex items-center">
                  <div className="skeleton h-2.5 w-8" />
                  <div className="skeleton h-4 w-4" />
                </div>
                <div className="flex-col gap-1.5 flex items-center">
                  <div className="skeleton h-2.5 w-8" />
                  <div className="skeleton h-4 w-4" />
                </div>
                <div className="flex-col gap-1.5 flex items-center">
                  <div className="skeleton h-2.5 w-8" />
                  <div className="skeleton h-4 w-4" />
                </div>
              </div>

              {/* Action button skeleton */}
              <div className="skeleton h-8 w-full mt-1" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-col gap-4 flex animate-count-up" style={{ animationDuration: '0.3s' }}>
      
      {/* Title */}
      <div>
        <h1 className="text-gradient font-semibold text-2xl">Team Workspace Workloads</h1>
        <p className="text-secondary text-xs">Observe team members workload tasks, roles, and progress details.</p>
      </div>

      {/* Members Grid */}
      {members.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {members.map((member) => (
            <div 
              key={member.id} 
              className="card p-6 flex-col flex hover:border-primary transition"
              style={{ background: 'var(--bg-surface)' }}
            >
              {/* Profile Header */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="avatar avatar-lg flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: member.avatarColor }}
                  >
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-col flex truncate" style={{ maxWidth: 160 }}>
                    <span className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      {member.name}
                    </span>
                    <span className="text-muted text-xs truncate flex items-center gap-1 mt-0.5">
                      <Mail size={12} />
                      {member.id === 'admin-id' ? 'admin@linear.dev' : `${member.name.toLowerCase().replace(' ', '')}@linear.dev`}
                    </span>
                  </div>
                </div>
                
                <span className={`badge ${getRoleBadgeClass(member.role)}`}>
                  {member.role}
                </span>
              </div>

              {/* Workload Stats grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }} className="text-center bg-surface-2 p-3 rounded-lg border border-color mb-4">
                {/* Total */}
                <div className="flex-col flex">
                  <span className="text-muted" style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase' }}>Total</span>
                  <div className="flex items-center justify-center gap-1 font-semibold text-sm mt-1" style={{ color: 'var(--text-primary)' }}>
                    <ListTodo size={12} className="text-muted" />
                    <span>{member.total}</span>
                  </div>
                </div>
                {/* Completed */}
                <div className="flex-col flex border-l border-r border-color">
                  <span className="text-muted" style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase' }}>Done</span>
                  <div className="flex items-center justify-center gap-1 font-semibold text-sm mt-1" style={{ color: 'var(--color-success)' }}>
                    <CheckCircle2 size={12} />
                    <span>{member.completed}</span>
                  </div>
                </div>
                {/* Pending */}
                <div className="flex-col flex">
                  <span className="text-muted" style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase' }}>Pending</span>
                  <div className="flex items-center justify-center gap-1 font-semibold text-sm mt-1" style={{ color: 'var(--color-warning)' }}>
                    <Hourglass size={12} />
                    <span>{member.total - member.completed}</span>
                  </div>
                </div>
              </div>

              {/* Action */}
              <button 
                onClick={() => handleMemberClick(member.id)}
                className="btn btn-secondary w-full text-xs flex gap-1.5 justify-center items-center mt-auto"
              >
                <span>View Assigned Tasks</span>
                <ExternalLink size={12} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty-state py-16">
          <Users size={48} />
          <h3>No team members found</h3>
          <p>Assigned members will populate here with task summaries.</p>
        </div>
      )}

    </div>
  );
};

export default Team;
