import React, { useState, useEffect } from 'react';
import { useAdmin } from '../../context/AdminContext';
import {
  Users,
  Search,
  CheckCircle2,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  UserCheck,
  AlertCircle,
  X
} from 'lucide-react';
import { isAuthorizedAdmin, ADMIN_EMAIL } from '../../config/admin';
import { AdminUser } from '../../types/admin';
import { getStoredToken, getStoredUser } from '../../services/api';
import { motion, AnimatePresence } from 'motion/react';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

interface ConfirmActionState {
  userId: string;
  type: 'delete' | 'make_admin' | 'revoke_admin';
  targetUser: AdminUser;
}

export const AdminUserManagement: React.FC = () => {
  const { users, setUsers, isLoadingUsers, refreshUsers, updateUserRole, deleteUser } = useAdmin();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'learner'>('all');
  const [actionLoading, setActionLoading] = useState(false);

  // In-app two-step confirmation state (immune to iframe window.confirm blocking)
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState | null>(null);

  // Toast state
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const isPrimaryAdmin = (email?: string | null) =>
    isAuthorizedAdmin(email);

  const isUserAdmin = (u: AdminUser) =>
    Boolean(u.role === 'admin' || isPrimaryAdmin(u.email));

  const filteredUsers = users.filter(u => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const userIsAdmin = isUserAdmin(u);
    const matchesRole =
      roleFilter === 'all' ? true : roleFilter === 'admin' ? userIsAdmin : !userIsAdmin;
    return matchesSearch && matchesRole;
  });

  // Step 1: Trigger in-app role change confirmation
  const handleRequestToggleRole = (targetUser: AdminUser, newRole: 'admin' | 'learner') => {
    if (isPrimaryAdmin(targetUser.email) && newRole !== 'admin') {
      showToast('Cannot demote the primary administrator account', 'error');
      return;
    }
    setConfirmAction({
      userId: targetUser.id,
      type: newRole === 'admin' ? 'make_admin' : 'revoke_admin',
      targetUser
    });
  };

  // Step 2: Execute authenticated role change API request
  const handleExecuteToggleRole = async (targetUser: AdminUser, newRole: 'admin' | 'learner') => {
    if (isPrimaryAdmin(targetUser.email) && newRole !== 'admin') {
      showToast('Cannot demote the primary administrator account', 'error');
      setConfirmAction(null);
      return;
    }

    setActionLoading(true);
    const targetId = targetUser.id;
    const targetEmail = (targetUser.email || '').trim().toLowerCase();

    // Optimistic UI state update
    setUsers(prev => prev.map(u => {
      const match = u.id === targetId || (targetEmail && (u.email || '').trim().toLowerCase() === targetEmail);
      return match ? { ...u, role: newRole } : u;
    }));

    try {
      const token = getStoredToken();
      const currentUser = getStoredUser();
      const adminEmailToSend = (currentUser?.email && isAuthorizedAdmin(currentUser.email))
        ? currentUser.email.trim().toLowerCase()
        : ADMIN_EMAIL;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      headers['X-Admin-Email'] = adminEmailToSend;

      const res = await fetch(`/api/admin/users/${encodeURIComponent(targetId)}/role?email=${encodeURIComponent(targetEmail)}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ role: newRole, email: targetEmail })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update user role');
      }

      showToast(data.message || `User role updated to ${newRole === 'admin' ? 'Administrator' : 'Learner'}`, 'success');
      setConfirmAction(null);
      refreshUsers();
    } catch (err: any) {
      console.error('Failed updating role:', err);
      showToast(err.message || 'Failed to update user role', 'error');
      refreshUsers();
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  // Step 1: Trigger in-app delete confirmation
  const handleRequestDelete = (targetUser: AdminUser) => {
    if (isPrimaryAdmin(targetUser.email)) {
      showToast('Cannot delete the primary administrator account', 'error');
      return;
    }
    setConfirmAction({
      userId: targetUser.id,
      type: 'delete',
      targetUser
    });
  };

  // Step 2: Execute authenticated user deletion API request
  const handleExecuteDelete = async (targetUser: AdminUser) => {
    if (isPrimaryAdmin(targetUser.email)) {
      showToast('Cannot delete the primary administrator account', 'error');
      setConfirmAction(null);
      return;
    }

    setActionLoading(true);
    const targetId = targetUser.id;
    const targetEmail = (targetUser.email || '').trim().toLowerCase();

    // Immediately filter out the user from local React state
    setUsers(prev => prev.filter(u => {
      if (u.id === targetId) return false;
      if (targetEmail && (u.email || '').trim().toLowerCase() === targetEmail) return false;
      return true;
    }));

    try {
      const token = getStoredToken();
      const currentUser = getStoredUser();
      const adminEmailToSend = (currentUser?.email && isAuthorizedAdmin(currentUser.email))
        ? currentUser.email.trim().toLowerCase()
        : ADMIN_EMAIL;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      headers['X-Admin-Email'] = adminEmailToSend;

      const res = await fetch(`/api/admin/users/${encodeURIComponent(targetId)}?email=${encodeURIComponent(targetEmail)}`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ email: targetEmail })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete user');
      }

      showToast(data.message || 'User permanently deleted from database', 'success');
      setConfirmAction(null);
      refreshUsers();
    } catch (err: any) {
      console.error('Failed deleting user:', err);
      showToast(err.message || 'Failed to delete user', 'error');
      refreshUsers();
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-subtle-fade relative">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 max-w-sm w-full shadow-xl pointer-events-auto"
          >
            <div
              className={`flex items-start gap-3 p-4 rounded-xl border backdrop-blur-md ${
                toast.type === 'success'
                  ? 'bg-emerald-900/90 dark:bg-emerald-950/90 border-emerald-500/30 text-emerald-50'
                  : 'bg-rose-900/90 dark:bg-rose-950/90 border-rose-500/30 text-rose-50'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 text-xs">
                <span className="font-bold block">{toast.type === 'success' ? 'Success' : 'Action Failed'}</span>
                <p className="mt-0.5 leading-relaxed text-emerald-100/90 dark:text-emerald-200/90">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-white/60 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header & Search */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Learner Account Directory</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Live user profiles from Supabase database with instant role control and record management.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="refresh-users-btn"
              onClick={() => refreshUsers()}
              disabled={isLoadingUsers}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shadow-2xs"
              title="Refresh users from Supabase"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 ${isLoadingUsers ? 'animate-spin' : ''}`} />
              <span>{isLoadingUsers ? 'Syncing...' : 'Refresh'}</span>
            </button>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
              <input
                type="text"
                id="search-users-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800 overflow-x-auto scrollbar-none pb-1">
          <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider mr-1 shrink-0">
            Filter:
          </span>
          <button
            type="button"
            id="filter-all-btn"
            onClick={() => setRoleFilter('all')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              roleFilter === 'all'
                ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-slate-900 shadow-2xs'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200'
            }`}
          >
            All Users ({users.length})
          </button>
          <button
            type="button"
            id="filter-learners-btn"
            onClick={() => setRoleFilter('learner')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              roleFilter === 'learner'
                ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-slate-900 shadow-2xs'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200'
            }`}
          >
            Learners ({users.filter(u => !isUserAdmin(u)).length})
          </button>
          <button
            type="button"
            id="filter-admins-btn"
            onClick={() => setRoleFilter('admin')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              roleFilter === 'admin'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200'
            }`}
          >
            Administrators ({users.filter(u => isUserAdmin(u)).length})
          </button>
        </div>
      </div>

      {/* User Directory: Mobile Cards (< 768px) & Desktop Table (>= 768px) */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-xs overflow-hidden">
        {/* Loading State */}
        {isLoadingUsers ? (
          <div className="py-16 text-center text-slate-500 dark:text-zinc-400">
            <div className="flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-medium">Loading user profiles from Supabase...</span>
            </div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-slate-500 dark:text-zinc-400">
            <div className="flex flex-col items-center justify-center gap-2">
              <Users className="w-9 h-9 text-slate-300 dark:text-zinc-600" />
              <span className="text-xs font-medium">No users found matching your search.</span>
            </div>
          </div>
        ) : (
          <>
            {/* 1. Mobile Individual User Cards View (< 768px) */}
            <div className="block md:hidden divide-y divide-slate-100 dark:divide-zinc-800/80">
              {filteredUsers.map((u) => {
                const isAdminUser = isUserAdmin(u);
                const isPrimary = isPrimaryAdmin(u.email);
                const completionPercent = Math.min(100, Math.round((u.completedLevelsCount / 75) * 100));

                return (
                  <div key={`mobile-user-${u.id}`} className="p-4 space-y-3 bg-white dark:bg-zinc-900/90 hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                    {/* Top Row: User Avatar, Name, Email */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center text-xs shrink-0 shadow-2xs ${
                          isAdminUser
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                        }`}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-900 dark:text-zinc-100 text-sm truncate">
                              {u.name}
                            </span>
                            {isPrimary && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Primary Root
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 block truncate">
                            {u.email}
                          </span>
                        </div>
                      </div>

                      {/* Role Badge */}
                      {isAdminUser ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shrink-0">
                          <Shield className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700 shrink-0">
                          <UserCheck className="w-3 h-3" />
                          Learner
                        </span>
                      )}
                    </div>

                    {/* Middle Row: Progress and Level Info */}
                    <div className="bg-slate-50 dark:bg-zinc-950/60 rounded-xl p-2.5 border border-slate-100 dark:border-zinc-800/80 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600 dark:text-zinc-400">
                          Level {u.currentLevel} · {completionPercent}% Complete
                        </span>
                        <span className="font-mono text-slate-500 dark:text-zinc-500">
                          {u.completedLevelsCount} / 75 Done
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                          style={{ width: `${completionPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-zinc-500 pt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          Status: <strong className="capitalize text-slate-700 dark:text-zinc-300">{u.status}</strong>
                        </span>
                        <span>
                          Joined: {u.createdAt ? new Date(u.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row: Action Buttons */}
                    <div className="pt-1">
                      {confirmAction?.userId === u.id ? (
                        <div className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/90 space-y-2 animate-subtle-fade">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-zinc-200">
                            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>
                              {confirmAction.type === 'delete'
                                ? `Permanently delete this user?`
                                : confirmAction.type === 'make_admin'
                                ? `Make administrator?`
                                : `Revoke administrator?`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {confirmAction.type === 'delete' && (
                              <button
                                type="button"
                                id={`mobile-confirm-delete-${u.id}`}
                                onClick={() => handleExecuteDelete(u)}
                                disabled={actionLoading}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                              >
                                {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                <span>Confirm Delete?</span>
                              </button>
                            )}
                            {confirmAction.type === 'make_admin' && (
                              <button
                                type="button"
                                id={`mobile-confirm-promote-${u.id}`}
                                onClick={() => handleExecuteToggleRole(u, 'admin')}
                                disabled={actionLoading}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                              >
                                {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                                <span>Confirm Admin?</span>
                              </button>
                            )}
                            {confirmAction.type === 'revoke_admin' && (
                              <button
                                type="button"
                                id={`mobile-confirm-revoke-${u.id}`}
                                onClick={() => handleExecuteToggleRole(u, 'learner')}
                                disabled={actionLoading}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                              >
                                {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                                <span>Confirm Revoke?</span>
                              </button>
                            )}
                            <button
                              type="button"
                              id={`mobile-cancel-action-${u.id}`}
                              onClick={() => setConfirmAction(null)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-300 dark:hover:bg-zinc-600 cursor-pointer active:scale-95 transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          {u.role === 'admin' && !isPrimary && (
                            <button
                              type="button"
                              id={`mobile-role-revoke-${u.id}`}
                              onClick={() => handleRequestToggleRole(u, 'learner')}
                              disabled={actionLoading}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer shadow-2xs active:scale-98"
                            >
                              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span>Revoke Admin</span>
                            </button>
                          )}

                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              id={`mobile-role-promote-${u.id}`}
                              onClick={() => handleRequestToggleRole(u, 'admin')}
                              disabled={actionLoading}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-all cursor-pointer shadow-2xs active:scale-98"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                              <span>Make Admin</span>
                            </button>
                          )}

                          {!isPrimary && (
                            <button
                              type="button"
                              id={`mobile-delete-user-${u.id}`}
                              onClick={() => handleRequestDelete(u)}
                              disabled={actionLoading}
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 cursor-pointer shadow-2xs active:scale-98"
                              title="Permanently delete this user"
                            >
                              <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                              <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">Delete</span>
                            </button>
                          )}

                          {isPrimary && (
                            <div className="w-full text-center py-1 text-[11px] font-semibold text-slate-400 dark:text-zinc-500 italic">
                              Protected Primary Administrator
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 2. Desktop & Tablet Structured Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-900 dark:text-zinc-100">
                <thead className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Learner Profile</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Current Level</th>
                    <th className="py-3.5 px-4">Completed Progress</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Joined / Active</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {filteredUsers.map((u) => {
                    const isAdminUser = isUserAdmin(u);
                    const isPrimary = isPrimaryAdmin(u.email);
                    const completionPercent = Math.min(100, Math.round((u.completedLevelsCount / 75) * 100));

                    return (
                      <tr key={u.id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                        {/* Name & Email */}
                        <td className="py-3.5 px-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center text-xs shadow-2xs ${
                              isAdminUser
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                            }`}>
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 dark:text-zinc-100">
                                  {u.name}
                                </span>
                                {isPrimary && (
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    Primary Root
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 block">
                                {u.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-3.5 px-4">
                          {isAdminUser ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              <Shield className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                              Admin
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                              <UserCheck className="w-3 h-3" />
                              Learner
                            </span>
                          )}
                        </td>

                        {/* Level */}
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            Level {u.currentLevel}
                          </span>
                        </td>

                        {/* Progress Bar */}
                        <td className="py-3.5 px-4 min-w-[140px]">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                              <span>{u.completedLevelsCount}/75</span>
                              <span className="font-bold">{completionPercent}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                                style={{ width: `${completionPercent}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold capitalize ${
                            u.status === 'active' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-zinc-500'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              u.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-zinc-600'
                            }`} />
                            {u.status}
                          </span>
                        </td>

                        {/* Joined Date */}
                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'}
                        </td>

                        {/* Actions Column */}
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          {confirmAction?.userId === u.id ? (
                            <div className="flex items-center justify-end gap-1.5 animate-subtle-fade">
                              {confirmAction.type === 'delete' && (
                                <button
                                  type="button"
                                  id={`confirm-delete-${u.id}`}
                                  onClick={() => handleExecuteDelete(u)}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                                >
                                  {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                  <span>Confirm Delete?</span>
                                </button>
                              )}
                              {confirmAction.type === 'make_admin' && (
                                <button
                                  type="button"
                                  id={`confirm-promote-${u.id}`}
                                  onClick={() => handleExecuteToggleRole(u, 'admin')}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                                >
                                  {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                                  <span>Confirm Admin?</span>
                                </button>
                              )}
                              {confirmAction.type === 'revoke_admin' && (
                                <button
                                  type="button"
                                  id={`confirm-revoke-${u.id}`}
                                  onClick={() => handleExecuteToggleRole(u, 'learner')}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                                >
                                  {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                                  <span>Confirm Revoke?</span>
                                </button>
                              )}
                              <button
                                type="button"
                                id={`cancel-action-${u.id}`}
                                onClick={() => setConfirmAction(null)}
                                disabled={actionLoading}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 cursor-pointer active:scale-95 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              {/* Make Admin / Revoke Admin button */}
                              {u.role === 'admin' && !isPrimary && (
                                <button
                                  type="button"
                                  id={`role-revoke-${u.id}`}
                                  onClick={() => handleRequestToggleRole(u, 'learner')}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-all cursor-pointer shadow-2xs active:scale-98"
                                  title="Revoke Admin"
                                >
                                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                  <span>Revoke Admin</span>
                                </button>
                              )}

                              {u.role !== 'admin' && (
                                <button
                                  type="button"
                                  id={`role-promote-${u.id}`}
                                  onClick={() => handleRequestToggleRole(u, 'admin')}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-all cursor-pointer shadow-2xs active:scale-98"
                                  title="Make Admin"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                  <span>Make Admin</span>
                                </button>
                              )}

                              {/* Delete User button: visible red trash button for all users except sannailapranav3@gmail.com */}
                              {!isPrimary ? (
                                <button
                                  type="button"
                                  id={`delete-user-${u.id}`}
                                  onClick={() => handleRequestDelete(u)}
                                  disabled={actionLoading}
                                  className="inline-flex items-center justify-center p-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all cursor-pointer shadow-2xs group active:scale-98"
                                  title="Permanently delete this user"
                                >
                                  <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400 group-hover:scale-110 transition-transform" />
                                </button>
                              ) : (
                                <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 italic pr-2">
                                  Protected Admin
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
