'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Users, Search, Shield, GraduationCap, UserCheck, ShieldAlert } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Profile, UserRole } from '@/types';
import { fetchAllUsers, updateUserRole } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function UserManagementPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const data = await fetchAllUsers();
      setUsers(data);
    } catch (e) {
      console.error('Error fetching users:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useRealtimeSubscription(['USERS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadUsers();
  });

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setUpdatingId(userId);
    try {
      await updateUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const nameMatch = (u.display_name || '').toLowerCase().includes(search.toLowerCase());
    const emailMatch = (u.email || '').toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return (nameMatch || emailMatch) && matchesRole;
  });

  const studentCount = users.filter((u) => u.role === 'student').length;
  const profCount = users.filter((u) => u.role === 'professor').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-purple-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-purple-400" />
            CITCS User Directory & RBAC
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Real registered student, faculty, and administrator profiles with live role assignment.
          </p>
        </div>

        <Badge variant="gold" size="md">
          {users.length} Total Users
        </Badge>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name or PLMun email..."
            className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setRoleFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              roleFilter === 'ALL' ? 'bg-emerald-600 text-white' : 'text-emerald-400 hover:bg-emerald-950/60'
            }`}
          >
            All ({users.length})
          </button>
          <button
            onClick={() => setRoleFilter('student')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              roleFilter === 'student' ? 'bg-emerald-600 text-white' : 'text-emerald-400 hover:bg-emerald-950/60'
            }`}
          >
            Students ({studentCount})
          </button>
          <button
            onClick={() => setRoleFilter('professor')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              roleFilter === 'professor' ? 'bg-emerald-600 text-white' : 'text-emerald-400 hover:bg-emerald-950/60'
            }`}
          >
            Faculty ({profCount})
          </button>
          <button
            onClick={() => setRoleFilter('admin')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              roleFilter === 'admin' ? 'bg-emerald-600 text-white' : 'text-emerald-400 hover:bg-emerald-950/60'
            }`}
          >
            Admins ({adminCount})
          </button>
        </div>
      </Card>

      {/* User Table */}
      <Card glow className="p-5">
        {loading ? (
          <div className="p-8 text-center text-xs text-emerald-400">Loading registered profiles...</div>
        ) : filteredUsers.length > 0 ? (
          <div className="flex flex-col gap-3">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-900/50 hover:border-emerald-700/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-900/60 border border-emerald-500/30 flex items-center justify-center font-bold text-xs text-emerald-200">
                    {(user.display_name || user.email || 'U').substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{user.display_name || 'No Name Set'}</span>
                      <Badge
                        variant={
                          user.role === 'admin'
                            ? 'violet'
                            : user.role === 'professor'
                            ? 'mana'
                            : 'emerald'
                        }
                      >
                        {user.role}
                      </Badge>
                    </div>
                    <p className="text-xs text-emerald-400/60">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[11px] text-emerald-500/70 font-mono hidden md:inline">
                    Joined {new Date(user.created_at).toLocaleDateString()}
                  </span>

                  {/* Change Role Selector */}
                  <div className="flex items-center gap-1.5 bg-[#051811] p-1 rounded-xl border border-emerald-900/60">
                    <span className="text-[10px] text-emerald-400/70 pl-1.5">Role:</span>
                    <select
                      value={user.role}
                      disabled={updatingId === user.id}
                      onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                      className="bg-transparent text-xs text-white font-bold focus:outline-none pr-1 cursor-pointer"
                    >
                      <option value="student" className="bg-[#081a13]">Student</option>
                      <option value="professor" className="bg-[#081a13]">Professor</option>
                      <option value="admin" className="bg-[#081a13]">Admin / Dean</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-emerald-400/70">
            No registered users found matching the filter.
          </div>
        )}
      </Card>
    </div>
  );
}
