'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { usersApi, getErrorMessage } from '@/lib/api';
import { Modal, Label } from '@/components/books/BookForm';

/**
 * Promote a normal user to scholar. Opened either from a user (choose which
 * profile they get) or from an unlinked scholar profile (choose which user).
 */
export default function MakeScholarModal({ user, scholar, users = [], scholars = [], onClose, onDone }: {
  user?:     any;     // fixed user (from the Users page)
  scholar?:  any;     // fixed profile (from the Scholars page)
  users?:    any[];   // candidates when the profile is fixed
  scholars?: any[];   // candidates when the user is fixed
  onClose: () => void;
  onDone:  () => void;
}) {
  const application = user?.scholarProfile;  // pending or rejected application, if any
  const [mode,      setMode]      = useState<'new' | 'existing'>(scholar ? 'existing' : 'new');
  const [userId,    setUserId]    = useState('');
  const [scholarId, setScholarId] = useState(scholar?.id || '');
  const [name,      setName]      = useState(application?.name || user?.name || '');
  const [biography, setBiography] = useState('');
  const [saving,    setSaving]    = useState(false);

  // Only normal users can be promoted; only profiles without an account can be linked
  const candidates = useMemo(() => users.filter(u => u.role === 'USER'), [users]);
  const unlinked   = useMemo(() => scholars.filter(s => !s.userId), [scholars]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = user?.id || userId;
    if (!targetUser) { toast.error('Choose a user'); return; }
    if (mode === 'existing' && !scholarId) { toast.error('Choose a scholar profile'); return; }
    if (mode === 'new' && name.trim().length < 2) { toast.error('Name must be at least 2 characters'); return; }

    setSaving(true);
    try {
      await usersApi.makeScholar(targetUser, mode === 'existing'
        ? { scholarId }
        : { name: name.trim(), ...(biography.trim() && { biography: biography.trim() }) });
      toast.success('Promoted to scholar. They can now upload books for your approval.');
      onDone();
    } catch (err: any) {
      toast.error(getErrorMessage(err, 'Failed to promote'));
    } finally { setSaving(false); }
  };

  const title = scholar ? `Link a user — ${scholar.name}` : `Make scholar — ${user?.name}`;

  return (
    <Modal title={title} arabic="ترقية إلى عالم" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="p-3 bg-ink-50 border border-ink-100 rounded-xl">
          <p className="text-xs text-ink-600 font-body leading-relaxed">
            They get a scholar dashboard where they can manage their profile and upload books.
            Every book still needs admin approval before it goes live.
          </p>
        </div>

        {scholar ? (
          <div>
            <Label>User *</Label>
            <select value={userId} onChange={e => setUserId(e.target.value)} required className="input-islamic">
              <option value="">Select a user…</option>
              {candidates.map(u => (
                <option key={u.id} value={u.id}>{u.name} — {u.email}</option>
              ))}
            </select>
            {candidates.length === 0 && (
              <p className="text-[11px] text-ink-400 font-body mt-1">No normal users available.</p>
            )}
            {userId && candidates.find(u => u.id === userId)?.scholarProfile && (
              <p className="text-[11px] text-amber-600 font-body mt-1">
                This user has their own scholar application; it will be replaced by this profile.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex gap-1 bg-ink-100 rounded-xl p-1">
              {([
                { value: 'new',      label: application ? 'Approve their application' : 'New profile' },
                { value: 'existing', label: 'Link existing profile' },
              ] as const).map(t => (
                <button key={t.value} type="button" onClick={() => setMode(t.value)}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-display tracking-wide transition-all ${
                    mode === t.value ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-700'
                  }`}>
                  {t.label}
                </button>
              ))}
            </div>

            {mode === 'new' ? (
              <>
                {application && (
                  <p className="text-[11px] text-ink-500 font-body">
                    They applied as “{application.name}” ({application.claimStatus?.toLowerCase()}).
                    Leave the fields as they are to approve it unchanged.
                  </p>
                )}
                <div>
                  <Label>Scholar name *</Label>
                  <input value={name} onChange={e => setName(e.target.value)} required
                    maxLength={120} className="input-islamic" placeholder="Name shown on the profile" />
                </div>
                <div>
                  <Label optional>Biography</Label>
                  <textarea value={biography} onChange={e => setBiography(e.target.value)}
                    rows={3} maxLength={2000} className="input-islamic resize-none"
                    placeholder={application ? 'Leave empty to keep their own biography' : 'Brief biography…'} />
                </div>
              </>
            ) : (
              <div>
                <Label>Scholar profile *</Label>
                <select value={scholarId} onChange={e => setScholarId(e.target.value)} required className="input-islamic">
                  <option value="">Select a profile…</option>
                  {unlinked.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s._count?.books || 0} books)</option>
                  ))}
                </select>
                <p className="text-[11px] text-ink-400 font-body mt-1">
                  Only profiles without an account are listed. They will manage this profile and upload books to it.
                </p>
              </div>
            )}
          </>
        )}

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost flex-1 py-2.5">Cancel</button>
          <button type="submit" disabled={saving} className="btn-gold flex-1 py-2.5">
            {saving ? 'Saving…' : 'Make scholar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
