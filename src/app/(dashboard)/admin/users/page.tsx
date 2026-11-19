'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Users, Search, ShieldCheck, GraduationCap, UserCog, Radio, Crown, Trash2, UserPlus, X, Mail, Lock, User as UserIcon, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Profile, UserRole } from '@/types';
import { fetchAllUsers, updateUserRole } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { useProfile } from '@/hooks/useProfile';

export default function UserManagementPage() {
  const { profile: currentAdmin } = useProfile();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create User modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('student');
  const [isCreating, setIsCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await fetchAllUsers();
      setUsers(data);
    } catch (e) {
      console.error('Error fetching users:', e);
      setLoadError(e instanceof Error ? e.message : 'Could not load registered users.');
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
    if (userId === currentAdmin?.id && newRole !== 'admin') {
      setActionError('You cannot demote your own active Admin account.');
      return;
    }
    setUpdatingId(userId);
    setActionError(null);
    try {
      await updateUserRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
    } catch (e) {
      console.error('Error updating user role:', e);
      setActionError(e instanceof Error ? e.message : 'Could not update the selected role.');
      await loadUsers();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteAccount = async (user: Profile) => {
    if (user.role === 'admin') return;
    const confirmed = window.confirm(
      `Permanently delete ${user.display_name || user.email}?\n\nThis removes the Auth account and related records according to the database's foreign-key rules. This action cannot be undone.`
    );
    if (!confirmed) return;
    setDeletingId(user.id);
    setActionError(null);
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/delete`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Account deletion failed.');
      setUsers((previous) => previous.filter((item) => item.id !== user.id));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not delete the selected account.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreating) return;
    setModalError(null);
    setIsCreating(true);

    try {
      const response = await fetch('/api/admin/users/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newEmail.trim(),
          password: newPassword,
          displayName: newName.trim(),
          role: newRole,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || 'Account creation failed.');
      }

      setCreateModalOpen(false);
      setNewEmail('');
      setNewPassword('');
      setNewName('');
      setNewRole('student');
      setSuccessMessage(`Account for ${result.user?.display_name || result.user?.email} created as ${result.user?.role}.`);
      setTimeout(() => setSuccessMessage(null), 6000);
      await loadUsers();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setIsCreating(false);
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

  const filters: { key: 'ALL' | UserRole; label: string; count: number }[] = [
    { key: 'ALL', label: 'ALL', count: users.length },
    { key: 'student', label: 'STUDENTS', count: studentCount },
    { key: 'professor', label: 'FACULTY', count: profCount },
    { key: 'admin', label: 'ADMINS', count: adminCount },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Admin Registry HUD */}
      <section className="admin-registry-hud">
        <div className="admin-shield-box"><ShieldCheck className="w-8 h-8" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="pixel-kicker">CITCS REGISTRY CONSOLE</span>
            <span className="pixel-live-chip"><span /> RBAC ONLINE</span>
          </div>
          <h1 className="text-xl sm:text-2xl text-amber-100">User Directory & Role Control</h1>
          <p className="text-xs text-amber-200/60 mt-2 leading-relaxed">
            Manage registered student, faculty, and administrator profiles with live role assignment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="fairy"
            type="button"
            onClick={() => {
              setModalError(null);
              setCreateModalOpen(true);
            }}
            className="flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Create User</span>
          </Button>
          <div className="admin-total-counter">
            <span>TOTAL USERS</span>
            <strong>{users.length}</strong>
          </div>
        </div>
      </section>

      {/* Population strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="admin-pop-card" style={{ '--pop-tone': '#34d399' } as React.CSSProperties}>
          <GraduationCap className="w-5 h-5" />
          <div><span>STUDENT PARTY</span><strong>{studentCount}</strong></div>
        </div>
        <div className="admin-pop-card" style={{ '--pop-tone': '#38bdf8' } as React.CSSProperties}>
          <UserCog className="w-5 h-5" />
          <div><span>FACULTY GUILD</span><strong>{profCount}</strong></div>
        </div>
        <div className="admin-pop-card" style={{ '--pop-tone': '#c084fc' } as React.CSSProperties}>
          <Crown className="w-5 h-5" />
          <div><span>ADMIN COUNCIL</span><strong>{adminCount}</strong></div>
        </div>
      </div>

      {/* Search / filters */}
      <section className="registry-toolbar">
        <div className="registry-search">
          <Search className="w-4 h-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or PLMun email..."
            aria-label="Search users"
          />
        </div>

        <div className="registry-filter-tabs">
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setRoleFilter(filter.key)}
              className={roleFilter === filter.key ? 'active' : ''}
            >
              {filter.label} <span>{filter.count}</span>
            </button>
          ))}
        </div>
      </section>

      {successMessage && (
        <div role="status" className="border border-emerald-500/40 bg-emerald-950/40 p-4 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
      {loadError && <div role="alert" className="border border-red-500/40 bg-red-950/20 p-4 text-sm text-red-200">User directory could not be loaded: {loadError}</div>}
      {actionError && <div role="alert" className="border border-red-500/40 bg-red-950/20 p-4 text-sm text-red-200">Account action failed: {actionError}</div>}

      {/* Roster */}
      <section className="registry-roster">
        <div className="registry-roster-title">
          <div className="flex items-center gap-2"><Users className="w-4 h-4" /><span>LIVE USER ROSTER</span></div>
          <div className="flex items-center gap-2 text-emerald-400"><Radio className="w-3 h-3" /><span>{filteredUsers.length} DISPLAYED</span></div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-amber-300">Loading registered profiles...</div>
        ) : filteredUsers.length > 0 ? (
          <div className="p-3 sm:p-4 flex flex-col gap-2.5">
            {filteredUsers.map((user, index) => {
              const roleTone = user.role === 'admin' ? '#c084fc' : user.role === 'professor' ? '#38bdf8' : '#34d399';
              const isSelf = user.id === currentAdmin?.id;

              return (
                <div key={user.id} className="registry-user-row" style={{ '--role-tone': roleTone } as React.CSSProperties}>
                  <div className="registry-slot">{String(index + 1).padStart(2, '0')}</div>
                  <div className="registry-avatar">
                    {(user.display_name || user.email || 'U').substring(0, 2).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-amber-50 truncate">{user.display_name || 'No Name Set'}</strong>
                      {isSelf && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-900/60 border border-purple-400/50 text-purple-200">
                          YOU
                        </span>
                      )}
                      <Badge variant={user.role === 'admin' ? 'violet' : user.role === 'professor' ? 'mana' : 'emerald'}>
                        {user.role}
                      </Badge>
                    </div>
                    <p className="text-xs text-emerald-300/65 truncate mt-1">{user.email}</p>
                  </div>

                  <div className="registry-joined hidden lg:block">
                    <span>JOINED</span>
                    <strong>{new Date(user.created_at).toLocaleDateString()}</strong>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="registry-role-control">
                      <span>ROLE</span>
                      <select
                        value={user.role}
                        disabled={updatingId === user.id || isSelf}
                        onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                        aria-label={`Change role for ${user.display_name || user.email}`}
                        title={isSelf ? 'You cannot modify your own active Admin role.' : undefined}
                      >
                        <option value="student">Student</option>
                        <option value="professor">Professor</option>
                        <option value="admin">Admin / Dean</option>
                      </select>
                    </div>
                    {user.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount(user)}
                        disabled={deletingId === user.id || updatingId === user.id}
                        title="Delete account"
                        aria-label={`Delete account for ${user.display_name || user.email}`}
                        className="p-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-950/50 hover:border-rose-400/60 disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-amber-300/70">No registered users match the current filter.</div>
        )}
      </section>

      {/* Create User Modal Dialog */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-md bg-[#0a1a12] border-2 border-emerald-500/60 shadow-[0_0_30px_rgba(16,185,129,0.2)] p-5 sm:p-6 flex flex-col gap-4 text-emerald-100"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-modal-title"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-emerald-900/60 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                <h2
                  id="create-user-modal-title"
                  className="text-sm font-bold text-amber-200 uppercase tracking-wider"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                >
                  Create User Account
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isCreating) {
                    setCreateModalOpen(false);
                    setModalError(null);
                  }
                }}
                disabled={isCreating}
                aria-label="Close modal"
                className="text-emerald-400/70 hover:text-emerald-200 transition-colors p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-emerald-300/70">
              Administrators may create Student, Professor, and Admin accounts.
            </p>

            {modalError && (
              <div
                role="alert"
                className="p-3 bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs rounded-none"
              >
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateUserSubmit} className="flex flex-col gap-3.5">
              {/* Display Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-bold text-emerald-300 uppercase tracking-widest" style={{ fontFamily: "'Press Start 2P', monospace" }}>
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-emerald-500/70 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Maria Santos"
                    disabled={isCreating}
                    className="w-full pl-9 pr-3 py-2 bg-[#05140e] border border-emerald-800 text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-bold text-emerald-300 uppercase tracking-widest" style={{ fontFamily: "'Press Start 2P', monospace" }}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-emerald-500/70 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="student@plmun.edu.ph"
                    disabled={isCreating}
                    className="w-full pl-9 pr-3 py-2 bg-[#05140e] border border-emerald-800 text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-bold text-emerald-300 uppercase tracking-widest" style={{ fontFamily: "'Press Start 2P', monospace" }}>
                  Temporary Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-emerald-500/70 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    disabled={isCreating}
                    className="w-full pl-9 pr-3 py-2 bg-[#05140e] border border-emerald-800 text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Account Role Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-bold text-emerald-300 uppercase tracking-widest" style={{ fontFamily: "'Press Start 2P', monospace" }}>
                  Account Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={() => setNewRole('student')}
                    className={`p-2.5 flex items-center justify-center gap-2 border text-xs font-semibold transition-all ${newRole === 'student'
                        ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100 shadow-[0_0_10px_rgba(74,222,128,0.2)]'
                        : 'border-emerald-900 bg-[#05140e] text-emerald-400/60 hover:text-emerald-200'
                      }`}
                  >
                    <GraduationCap className="w-4 h-4 text-emerald-400" />
                    <span>Student</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={() => setNewRole('professor')}
                    className={`p-2.5 flex items-center justify-center gap-2 border text-xs font-semibold transition-all ${newRole === 'professor'
                        ? 'border-sky-400 bg-sky-950/80 text-sky-100 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                        : 'border-emerald-900 bg-[#05140e] text-emerald-400/60 hover:text-emerald-200'
                      }`}
                  >
                    <UserCog className="w-4 h-4 text-sky-400" />
                    <span>Professor</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={() => setNewRole('admin')}
                    className={`p-2.5 flex items-center justify-center gap-2 border text-xs font-semibold transition-all ${newRole === 'admin'
                        ? 'border-purple-400 bg-purple-950/80 text-purple-100 shadow-[0_0_10px_rgba(192,132,252,0.2)]'
                        : 'border-emerald-900 bg-[#05140e] text-emerald-400/60 hover:text-purple-200'
                      }`}
                  >
                    <Crown className="w-4 h-4 text-purple-400" />
                    <span>Admin</span>
                  </button>
                </div>

                {newRole === 'admin' && (
                  <p className="text-[10px] text-purple-300 mt-1">
                    Admin accounts have access to administrative controls and user management.
                  </p>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2.5 mt-3 pt-3 border-t border-emerald-900/60">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isCreating}
                  onClick={() => {
                    setCreateModalOpen(false);
                    setModalError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant="fairy"
                  isLoading={isCreating}
                  disabled={isCreating}
                >
                  Create Account
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
