'use client';

import { useEffect, useState } from 'react';
import { usersApi, scholarsApi, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { UserCheck, UserX, Shield, Trash2, GraduationCap, UserMinus } from 'lucide-react';
import MakeScholarModal from '@/components/admin/MakeScholarModal';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const roleBadge: Record<string, string> = {
  USER:        'bg-ink-100 text-ink-600',
  SCHOLAR:     'bg-sky-100 text-sky-700',
  ADMIN:       'bg-emerald-100 text-emerald-700',
  SUPER_ADMIN: 'bg-gold-100 text-gold-800',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [promoting, setPromoting] = useState<any | null>(null);
  const [scholars, setScholars] = useState<any[]>([]);
  const { user: me, isSuperAdmin } = useAuth();

  const fetchUsers = async () => {
    setLoading(true);
    try { const res = await usersApi.getAll(); setUsers(res.data); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const approve = async (id: string, name: string) => {
    setActionId(id);
    try { await usersApi.approve(id); toast.success(`${name} approved`); fetchUsers(); }
    catch (err: any) { toast.error(getErrorMessage(err, 'Failed')); } finally { setActionId(null); }
  };

  const promote = async (id: string, name: string) => {
    if (!confirm(`Promote ${name} to Admin?`)) return;
    setActionId(id);
    try { await usersApi.promote(id); toast.success(`${name} promoted to Admin`); fetchUsers(); }
    catch (err: any) { toast.error(getErrorMessage(err, 'Failed')); } finally { setActionId(null); }
  };

  const openMakeScholar = async (u: any) => {
    try { setScholars((await scholarsApi.getAll()).data); }
    catch { toast.error('Failed to load scholar profiles'); return; }
    setPromoting(u);
  };

  const revokeScholar = async (id: string, name: string) => {
    if (!confirm(`Remove scholar access from ${name}? Their profile and books stay in the library.`)) return;
    setActionId(id);
    try { await usersApi.revokeScholar(id); toast.success(`${name} is now a normal user`); fetchUsers(); }
    catch (err: any) { toast.error(getErrorMessage(err, 'Failed')); } finally { setActionId(null); }
  };

  // Scholar promotion is open to all admins; admin approval, promotion and deletion stay super-admin only
  const actions = (u: any, size: 'sm' | 'md') => {
    const btn = size === 'sm'
      ? 'flex items-center gap-1 text-[11px] px-2 py-1.5 rounded-lg transition-colors font-body disabled:opacity-50 border'
      : 'flex items-center gap-1 text-xs px-3 py-2 rounded-lg font-body disabled:opacity-50 border';
    const icon = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';
    const busy = actionId === u.id;
    return (
      <>
        {isSuperAdmin && u.role === 'ADMIN' && !u.approved && (
          <button onClick={() => approve(u.id, u.name)} disabled={busy}
            className={`${btn} bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100`}>
            <UserCheck className={icon} /> Approve
          </button>
        )}
        {u.role === 'USER' && (
          <button onClick={() => openMakeScholar(u)} disabled={busy}
            className={`${btn} bg-sky-50 text-sky-700 border-sky-100 hover:bg-sky-100`}>
            <GraduationCap className={icon} /> {size === 'sm' ? 'Scholar' : 'Make scholar'}
          </button>
        )}
        {u.role === 'SCHOLAR' && (
          <button onClick={() => revokeScholar(u.id, u.name)} disabled={busy}
            className={`${btn} bg-ink-50 text-ink-600 border-ink-200 hover:bg-ink-100`}>
            <UserMinus className={icon} /> {size === 'sm' ? 'Revoke' : 'Revoke scholar'}
          </button>
        )}
        {isSuperAdmin && u.role === 'USER' && (
          <button onClick={() => promote(u.id, u.name)} disabled={busy}
            className={`${btn} bg-gold-50 text-gold-700 border-gold-100 hover:bg-gold-100`}>
            <Shield className={icon} /> {size === 'sm' ? 'Admin' : 'Make admin'}
          </button>
        )}
        {isSuperAdmin && (
          <button onClick={() => deleteUser(u.id, u.name)} disabled={busy} aria-label="Delete"
            className={`${size === 'sm' ? 'p-1.5' : 'ml-auto p-2'} text-red-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50`}>
            <Trash2 className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          </button>
        )}
      </>
    );
  };

  // What scholar profile a user has (approved) or has applied for
  const profileNote = (u: any) => {
    const p = u.scholarProfile;
    if (!p) return null;
    return (
      <span className="text-[11px] text-ink-500 font-body">
        {p.claimStatus === 'APPROVED' ? 'Profile: ' : `Applied (${p.claimStatus?.toLowerCase()}): `}{p.name}
      </span>
    );
  };

  const deleteUser = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setActionId(id);
    try { await usersApi.delete(id); toast.success(`${name} deleted`); fetchUsers(); }
    catch (err: any) { toast.error(getErrorMessage(err, 'Failed')); } finally { setActionId(null); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="font-arabic text-gold-600 text-lg">إدارة المستخدمين</p>
        <h1 className="font-display text-ink-900 text-xl tracking-wide">Users <span className="text-ink-400 font-body font-normal text-sm">({users.length})</span></h1>
      </div>

      <div className="bg-white rounded-2xl border border-ink-200 shadow-card overflow-hidden">
        <div className="h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-14" />)}
          </div>
        ) : (
          <>
          {/* Phones: one card per user */}
          <ul className="md:hidden divide-y divide-ink-100">
            {users.map((u: any) => (
              <li key={u.id} className="p-3 flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gold-400 to-gold-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-display">{u.name?.[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-body font-medium text-ink-800 text-sm truncate">
                    {u.name} {u.id === me?.id && <span className="text-[10px] text-ink-400">(you)</span>}
                  </p>
                  <p className="text-xs text-ink-500 font-body truncate">{u.email}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-body font-medium ${roleBadge[u.role]}`}>
                      {u.role.replace('_', ' ')}
                    </span>
                    {u.approved
                      ? <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-body"><UserCheck className="w-3 h-3" /> Active</span>
                      : <span className="flex items-center gap-1 text-[11px] text-amber-600 font-body"><UserX className="w-3 h-3" /> Pending</span>}
                    <span className="text-[11px] text-ink-400 font-body">Joined {format(new Date(u.createdAt), 'MMM d, yyyy')}</span>
                  </div>
                  {profileNote(u) && <div className="mt-1">{profileNote(u)}</div>}
                  {u.id !== me?.id && u.role !== 'SUPER_ADMIN' && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {actions(u, 'md')}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead className="bg-ink-50 border-b border-ink-100">
                <tr>
                  {['Name', 'Email', 'Role', 'Status', 'Joined', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-display text-ink-500 text-[10px] tracking-widest uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-50">
                {users.map((u: any) => (
                  <tr key={u.id} className="hover:bg-ink-50 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-gold-400 to-gold-700 flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-[11px] font-display">{u.name?.[0]}</span>
                        </div>
                        <span className="font-body font-medium text-ink-800 text-sm">{u.name}</span>
                        {u.id === me?.id && <span className="text-[10px] text-ink-400 font-body">(you)</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink-500 font-body text-xs">{u.email}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-body font-medium ${roleBadge[u.role]}`}>
                        {u.role.replace('_', ' ')}
                      </span>
                      {profileNote(u) && <div className="mt-1 max-w-[180px] truncate">{profileNote(u)}</div>}
                    </td>
                    <td className="px-4 py-3.5">
                      {u.approved
                        ? <span className="flex items-center gap-1 text-xs text-emerald-600 font-body"><UserCheck className="w-3.5 h-3.5" /> Active</span>
                        : <span className="flex items-center gap-1 text-xs text-amber-600 font-body"><UserX className="w-3.5 h-3.5" /> Pending</span>
                      }
                    </td>
                    <td className="px-4 py-3.5 text-ink-400 text-xs font-body">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                    <td className="px-4 py-3.5">
                      {u.id !== me?.id && u.role !== 'SUPER_ADMIN' && (
                        <div className="flex items-center gap-1.5 justify-end">
                          {actions(u, 'sm')}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {promoting && (
        <MakeScholarModal
          user={promoting}
          scholars={scholars}
          onClose={() => setPromoting(null)}
          onDone={() => { setPromoting(null); fetchUsers(); }}
        />
      )}
    </div>
  );
}
