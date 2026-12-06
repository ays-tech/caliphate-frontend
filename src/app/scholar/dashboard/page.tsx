'use client';

import { useEffect, useState, useRef } from 'react';
import { scholarsApi, booksApi, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen, Send, Clock, CheckCircle, XCircle,
  FileText, AlertCircle, GraduationCap, Upload,
  Edit2, Save, X, Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal, Label, BookFormBody, MAX_FILE_MB } from '@/components/books/BookForm';

const STATUS_CFG: Record<string, { label: string; icon: any; colour: string; bg: string }> = {
  DRAFT:    { label: 'Draft',    icon: FileText,    colour: 'text-ink-500',     bg: 'bg-ink-100' },
  PENDING:  { label: 'Pending',  icon: Clock,       colour: 'text-amber-600',   bg: 'bg-amber-100' },
  APPROVED: { label: 'Approved', icon: CheckCircle, colour: 'text-emerald-600', bg: 'bg-emerald-100' },
  REJECTED: { label: 'Rejected', icon: XCircle,     colour: 'text-red-500',     bg: 'bg-red-100' },
};

const EMPTY_BOOK_FORM = {
  title: '', description: '', scholarId: '',
  type: 'PUBLISHED', language: 'ARABIC', format: 'BOOK', volumeTitle: '',
};

export default function ScholarDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router   = useRouter();
  const picRef   = useRef<HTMLInputElement>(null);

  const [profile,    setProfile]    = useState<any>(null);
  const [books,      setBooks]      = useState<any[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [editing,    setEditing]    = useState(false);
  const [editForm,   setEditForm]   = useState({ name: '', biography: '' });
  const [editPic,    setEditPic]    = useState<File | null>(null);
  const [editPreview,setEditPreview]= useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Upload book (created as DRAFT)
  const [showUpload,   setShowUpload]   = useState(false);
  const [bookForm,     setBookForm]     = useState(EMPTY_BOOK_FORM);
  const [coverFile,    setCoverFile]    = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [bookFile,     setBookFile]     = useState<File | null>(null);
  const [uploading,    setUploading]    = useState(false);

  // Edit book (DRAFT or REJECTED; a rejected book goes back to DRAFT)
  const [editBook,     setEditBook]     = useState<any | null>(null);
  const [editBookForm, setEditBookForm] = useState(EMPTY_BOOK_FORM);
  const [editCover,    setEditCover]    = useState<File | null>(null);
  const [editCoverPrev,setEditCoverPrev]= useState<string | null>(null);
  const [savingBook,   setSavingBook]   = useState(false);

  // Add volume (DRAFT / REJECTED books only)
  const [volumeBook, setVolumeBook] = useState<any | null>(null);
  const [volForm,    setVolForm]    = useState({ title: '', order: '1' });
  const [volFile,    setVolFile]    = useState<File | null>(null);
  const [volSaving,  setVolSaving]  = useState(false);

  const loadData = async () => {
    try {
      const [pRes, bRes] = await Promise.all([
        scholarsApi.getMyProfile(),
        booksApi.getMyBooks(),
      ]);
      setProfile(pRes.data);
      setBooks(bRes.data);
    } catch {
      // profile not found → redirect to apply page
      router.push('/scholar');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/auth/login'); return; }
    loadData();
  }, [authLoading, user?.id]);

  const refreshBooks = async () => {
    try { const res = await booksApi.getMyBooks(); setBooks(res.data); }
    catch (err: any) { toast.error(getErrorMessage(err, 'Failed to refresh books')); }
  };

  const openUpload = () => {
    setBookForm({ ...EMPTY_BOOK_FORM, scholarId: profile.id });
    setCoverFile(null); setCoverPreview(null); setBookFile(null);
    setShowUpload(true);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim()) { toast.error('Book title is required'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title',     bookForm.title.trim());
      fd.append('scholarId', profile.id);
      fd.append('type',      bookForm.type);
      fd.append('language',  bookForm.language);
      fd.append('format',    bookForm.format);
      if (bookForm.description.trim()) fd.append('description', bookForm.description.trim());
      if (bookForm.volumeTitle.trim()) fd.append('volumeTitle', bookForm.volumeTitle.trim());
      if (coverFile) fd.append('cover',    coverFile);
      if (bookFile)  fd.append('bookFile', bookFile);
      await booksApi.create(fd);
      toast.success('Draft saved — add volumes, then submit for review.');
      setShowUpload(false);
      refreshBooks();
    } catch (err: any) {
      toast.error(getErrorMessage(err, 'Failed to upload book'));
    } finally { setUploading(false); }
  };

  const openEditBook = (book: any) => {
    setEditBook(book);
    setEditBookForm({
      title: book.title || '', description: book.description || '', scholarId: profile.id,
      type: book.type || 'PUBLISHED', language: book.language || 'ARABIC', format: book.format || 'BOOK',
      volumeTitle: '',
    });
    setEditCover(null); setEditCoverPrev(null);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBook) return;
    if (!editBookForm.title.trim()) { toast.error('Book title is required'); return; }
    setSavingBook(true);
    try {
      const fd = new FormData();
      fd.append('title',       editBookForm.title.trim());
      fd.append('description', editBookForm.description.trim());
      fd.append('type',        editBookForm.type);
      fd.append('language',    editBookForm.language);
      fd.append('format',      editBookForm.format);
      if (editCover) fd.append('cover', editCover);
      await booksApi.update(editBook.id, fd);
      toast.success(editBook.status === 'REJECTED'
        ? 'Saved as draft. Submit it again when ready.'
        : 'Book updated');
      setEditBook(null);
      refreshBooks();
    } catch (err: any) {
      toast.error(getErrorMessage(err, 'Failed to save'));
    } finally { setSavingBook(false); }
  };

  const openVolume = (book: any) => {
    setVolumeBook(book);
    setVolForm({ title: '', order: String((book._count?.volumes || 0) + 1) });
    setVolFile(null);
  };

  const handleAddVolume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!volumeBook)           return;
    if (!volForm.title.trim()) { toast.error('Volume title is required'); return; }
    if (!volFile)              { toast.error('Please select a file'); return; }
    if (volFile.size > MAX_FILE_MB * 1024 * 1024) { toast.error(`Max ${MAX_FILE_MB} MB`); return; }
    setVolSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', volForm.title.trim());
      fd.append('order', volForm.order);
      fd.append('file',  volFile);
      await booksApi.addVolume(volumeBook.id, fd);
      toast.success('Volume added!');
      setVolumeBook(null); setVolFile(null);
      refreshBooks();
    } catch (err: any) {
      toast.error(getErrorMessage(err, 'Failed to add volume'));
    } finally { setVolSaving(false); }
  };

  const startEdit = () => {
    setEditForm({ name: profile.name || '', biography: profile.biography || '' });
    setEditPreview(null);
    setEditPic(null);
    setEditing(true);
  };

  const handleEditPic = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast.error('Photo must be under 5 MB'); return; }
    setEditPic(f);
    setEditPreview(URL.createObjectURL(f));
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const fd = new FormData();
      if (editForm.name.trim())      fd.append('name',      editForm.name.trim());
      if (editForm.biography.trim()) fd.append('biography', editForm.biography.trim());
      if (editPic)                   fd.append('picture',   editPic);
      const res = await scholarsApi.updateMyProfile(fd);
      setProfile(res.data);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (err: any) {
      toast.error(getErrorMessage(err, 'Failed to update'));
    } finally { setSavingEdit(false); }
  };

  const handleSubmit = async (bookId: string, title: string, resubmit = false) => {
    if (!confirm(`${resubmit ? 'Resubmit' : 'Submit'} "${title}" for review?`)) return;
    setSubmitting(bookId);
    try {
      await booksApi.submit(bookId);
      toast.success('Book submitted for review!');
      await refreshBooks();
    } catch (err: any) {
      toast.error(getErrorMessage(err, 'Failed to submit'));
    } finally { setSubmitting(null); }
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="skeleton h-20 rounded-2xl" />
      ))}
    </div>
  );

  if (!profile) return null;

  // Not yet approved
  if (profile.claimStatus !== 'APPROVED') {
    const isPending = profile.claimStatus === 'PENDING';
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        {isPending
          ? <Clock className="w-12 h-12 text-amber-400 mx-auto mb-4" />
          : <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        }
        <h1 className="font-display text-ink-900 text-xl tracking-wide mb-3">
          {isPending ? 'Application Under Review' : 'Application Rejected'}
        </h1>
        <p className="text-ink-500 font-body text-sm mb-6">
          {isPending
            ? "Your scholar application is being reviewed by our admins. You'll receive a notification once approved."
            : profile.reviewNote || 'Your application was not approved.'}
        </p>
        {!isPending && (
          <Link href="/scholar" className="btn-gold text-sm">Re-apply</Link>
        )}
      </div>
    );
  }

  const counts = {
    draft:    books.filter(b => b.status === 'DRAFT').length,
    pending:  books.filter(b => b.status === 'PENDING').length,
    approved: books.filter(b => b.status === 'APPROVED').length,
    rejected: books.filter(b => b.status === 'REJECTED').length,
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in">

      {/* Header */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <p className="font-arabic text-gold-600 text-xl mb-1">لوحة العالم</p>
          <h1 className="font-display text-ink-900 text-2xl tracking-wide">
            Scholar Dashboard
          </h1>
        </div>
        <button onClick={openUpload} className="btn-gold text-xs py-2.5 px-4">
          <BookOpen className="w-3.5 h-3.5" /> Upload Book
        </button>
      </div>

      {/* Profile card */}
      <div className="bg-white rounded-2xl border border-ink-200 shadow-card overflow-hidden mb-6">
        <div className="h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />

        {!editing ? (
          <div className="p-5 flex items-start gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 bg-gradient-to-br
              from-gold-400 to-gold-700 p-0.5">
              <div className="w-full h-full rounded-full overflow-hidden bg-ink-100
                flex items-center justify-center">
                {profile.pictureUrl
                  ? <img src={profile.pictureUrl} alt={profile.name}
                      className="w-full h-full object-cover" />
                  : <GraduationCap className="w-8 h-8 text-ink-400" />
                }
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-display text-ink-900 text-base tracking-wide">
                {profile.name}
              </h2>
              {profile.biography && (
                <p className="text-ink-500 font-body text-sm mt-1 leading-relaxed line-clamp-3">
                  {profile.biography}
                </p>
              )}
              <div className="flex items-center gap-3 mt-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-body
                  px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle className="w-3 h-3" /> Approved Scholar
                </span>
                <Link href={`/scholars/${profile.id}`}
                  className="text-[11px] text-gold-600 hover:text-gold-800 font-body underline">
                  View public profile
                </Link>
              </div>
            </div>
            <button onClick={startEdit}
              className="flex items-center gap-1.5 text-xs btn-ghost py-2 px-3 flex-shrink-0">
              <Edit2 className="w-3.5 h-3.5" /> Edit
            </button>
          </div>
        ) : (
          /* Edit mode */
          <form onSubmit={saveEdit} className="p-5 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="font-display text-ink-900 text-sm tracking-wide">
                Edit Profile
              </h3>
              <button type="button" onClick={() => setEditing(false)}
                className="ml-auto text-ink-400 hover:text-ink-600 p-1 rounded-lg
                  hover:bg-ink-100 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Photo */}
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full overflow-hidden flex-shrink-0
                bg-ink-100 flex items-center justify-center cursor-pointer"
                onClick={() => picRef.current?.click()}>
                {editPreview || profile.pictureUrl
                  ? <img src={editPreview || profile.pictureUrl} alt=""
                      className="w-full h-full object-cover" />
                  : <GraduationCap className="w-7 h-7 text-ink-400" />
                }
              </div>
              <div>
                <input ref={picRef} type="file" accept="image/jpeg,image/png,image/webp"
                  onChange={handleEditPic} className="hidden" />
                <button type="button" onClick={() => picRef.current?.click()}
                  className="flex items-center gap-1.5 text-xs bg-gold-50 text-gold-700
                    border border-gold-200 px-3 py-1.5 rounded-lg hover:bg-gold-100
                    transition-colors font-body">
                  <Upload className="w-3 h-3" /> Change Photo
                </button>
              </div>
            </div>

            <div>
              <label className="block font-display text-ink-600 text-[10px] tracking-widest
                mb-1.5 uppercase">Name</label>
              <input value={editForm.name}
                onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                className="input-islamic" />
            </div>

            <div>
              <label className="block font-display text-ink-600 text-[10px] tracking-widest
                mb-1.5 uppercase">Biography</label>
              <textarea value={editForm.biography}
                onChange={e => setEditForm({ ...editForm, biography: e.target.value })}
                rows={4} className="input-islamic resize-none" maxLength={2000} />
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => setEditing(false)}
                className="btn-ghost flex-1 py-2.5">Cancel</button>
              <button type="submit" disabled={savingEdit}
                className="btn-gold flex-1 py-2.5">
                <Save className="w-3.5 h-3.5" />
                {savingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* How publishing works */}
      <div className="mb-6 p-4 bg-white rounded-2xl border border-ink-200 shadow-card">
        <div className="flex items-center justify-between mb-2">
          <p className="font-display text-ink-900 text-xs tracking-wide">How publishing works</p>
          <Link href="/faq#uploading" className="text-[11px] text-gold-600 hover:text-gold-800 font-body underline">Questions? Read the FAQ</Link>
        </div>
        <ol className="grid sm:grid-cols-3 gap-2 text-[11px] text-ink-600 font-body">
          <li className="bg-ink-50 rounded-lg px-3 py-2"><strong>1. Draft</strong>: upload a book, add volumes, edit as needed.</li>
          <li className="bg-ink-50 rounded-lg px-3 py-2"><strong>2. Submit</strong>: our admins review it. It can't be changed while pending.</li>
          <li className="bg-ink-50 rounded-lg px-3 py-2"><strong>3. Live or rejected</strong>: approved books go public; rejected ones can be edited and resubmitted.</li>
        </ol>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Drafts',   value: counts.draft,    colour: 'text-ink-700' },
          { label: 'Pending',  value: counts.pending,  colour: 'text-amber-600' },
          { label: 'Live',     value: counts.approved, colour: 'text-emerald-600' },
          { label: 'Rejected', value: counts.rejected, colour: 'text-red-500' },
        ].map(({ label, value, colour }) => (
          <div key={label} className="card p-4 text-center">
            <p className={`font-display text-2xl leading-none ${colour}`}>{value}</p>
            <p className="text-ink-400 font-body text-xs mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Books */}
      <div className="bg-white rounded-2xl border border-ink-200 shadow-card overflow-hidden">
        <div className="h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="px-5 py-4 border-b border-ink-100 flex items-center justify-between">
          <h2 className="font-display text-ink-900 text-sm tracking-wide">My Books</h2>
          <span className="text-ink-400 text-xs font-body">{books.length} total</span>
        </div>

        {books.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="w-8 h-8 text-ink-200 mx-auto mb-2" />
            <p className="text-ink-400 font-body text-sm">No books yet.</p>
            <button onClick={openUpload}
              className="btn-ghost text-xs mt-4 inline-flex">
              Upload your first book
            </button>
          </div>
        ) : (
          <div className="divide-y divide-ink-50">
            {books.map((book: any) => {
              const cfg  = STATUS_CFG[book.status] || STATUS_CFG.DRAFT;
              const Icon = cfg.icon;
              return (
                <div key={book.id}
                  className="px-5 py-4 flex items-start gap-4 hover:bg-ink-50 transition-colors">
                  <div className="w-10 h-12 rounded-lg overflow-hidden flex-shrink-0
                    bg-gradient-to-br from-emerald-900 to-ink-900
                    flex items-center justify-center">
                    {book.coverUrl
                      ? <img src={book.coverUrl} alt={book.title}
                          className="w-full h-full object-cover" loading="lazy" />
                      : <BookOpen className="w-4 h-4 text-gold-400 opacity-60" />
                    }
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-display text-ink-900 text-sm truncate">
                      {book.title}
                    </p>
                    <p className="text-ink-400 font-body text-xs mt-0.5">
                      {book._count?.volumes || 0} volume(s)
                    </p>

                    {/* Admin feedback stays visible after a rejected book is edited back to draft */}
                    {(book.status === 'REJECTED' || book.status === 'DRAFT') && book.reviewNote && (
                      <div className="flex items-start gap-1.5 mt-1.5 bg-red-50
                        rounded-lg px-2.5 py-1.5">
                        <AlertCircle className="w-3 h-3 text-red-500 flex-shrink-0 mt-0.5" />
                        <p className="text-red-700 text-[11px] font-body">
                          <strong>Admin feedback:</strong> {book.reviewNote}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 flex-shrink-0">
                    <span className={`inline-flex items-center gap-1 text-[11px] font-body
                      px-2 py-1 rounded-full ${cfg.bg} ${cfg.colour}`}>
                      <Icon className="w-3 h-3" /> {cfg.label}
                    </span>

                    {(book.status === 'DRAFT' || book.status === 'REJECTED') && (
                      <button
                        onClick={() => openEditBook(book)}
                        className="flex items-center gap-1 text-xs bg-white
                          text-ink-600 border border-ink-200 px-2.5 py-1.5
                          rounded-lg hover:bg-ink-50 transition-colors font-body"
                      >
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>
                    )}

                    {(book.status === 'DRAFT' || book.status === 'REJECTED') && (
                      <button
                        onClick={() => openVolume(book)}
                        className="flex items-center gap-1 text-xs bg-gold-50
                          text-gold-700 border border-gold-100 px-2.5 py-1.5
                          rounded-lg hover:bg-gold-100 transition-colors font-body"
                      >
                        <Plus className="w-3 h-3" /> Add volume
                      </button>
                    )}

                    {(book.status === 'DRAFT' || book.status === 'REJECTED') && (
                      <button
                        onClick={() => handleSubmit(book.id, book.title, book.status === 'REJECTED')}
                        disabled={submitting === book.id}
                        className="flex items-center gap-1 text-xs bg-emerald-50
                          text-emerald-700 border border-emerald-100 px-2.5 py-1.5
                          rounded-lg hover:bg-emerald-100 transition-colors font-body"
                      >
                        <Send className="w-3 h-3" />
                        {submitting === book.id ? '…' : book.status === 'REJECTED' ? 'Resubmit' : 'Submit'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UPLOAD BOOK modal — created as DRAFT */}
      {showUpload && (
        <Modal title="Upload New Book" arabic="رفع كتاب جديد" onClose={() => setShowUpload(false)}>
          <div className="mb-4 p-3 bg-ink-50 border border-ink-100 rounded-xl">
            <p className="text-xs text-ink-600 font-body">
              The book is saved as a <strong>Draft</strong>. Add any further volumes, then
              press <strong>Submit</strong> to send it for review.
            </p>
          </div>
          <form onSubmit={handleUpload} className="space-y-4">
            <BookFormBody
              bookForm={bookForm}
              setBookForm={setBookForm}
              scholars={[profile]}
              isEdit={false}
              coverFile={coverFile}
              coverPreview={coverPreview}
              bookFile={bookFile}
              onCoverChange={(f: File) => { setCoverFile(f); setCoverPreview(URL.createObjectURL(f)); }}
              onCoverClear={() => { setCoverFile(null); setCoverPreview(null); }}
              onBookFileChange={(f: File) => setBookFile(f)}
              onBookFileClear={() => setBookFile(null)}
            />
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setShowUpload(false)} className="btn-ghost flex-1 py-2.5">Cancel</button>
              <button type="submit" disabled={uploading} className="btn-gold flex-1 py-2.5">
                {uploading ? 'Uploading…' : 'Save Draft'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* EDIT BOOK modal */}
      {editBook && (
        <Modal title={`Edit — ${editBook.title}`} arabic="تعديل الكتاب" onClose={() => setEditBook(null)}>
          {editBook.status === 'REJECTED' && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-100 rounded-xl">
              <p className="text-xs text-amber-800 font-body">
                Saving moves this book back to <strong>Draft</strong>. Press <strong>Resubmit</strong> when it is ready for review again.
              </p>
            </div>
          )}
          <form onSubmit={handleSaveBook} className="space-y-4">
            <BookFormBody
              bookForm={editBookForm}
              setBookForm={setEditBookForm}
              scholars={[profile]}
              isEdit
              editingBook={editBook}
              coverFile={editCover}
              coverPreview={editCoverPrev}
              bookFile={null}
              onCoverChange={(f: File) => { setEditCover(f); setEditCoverPrev(URL.createObjectURL(f)); }}
              onCoverClear={() => { setEditCover(null); setEditCoverPrev(null); }}
              onBookFileChange={() => {}}
              onBookFileClear={() => {}}
            />
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setEditBook(null)} className="btn-ghost flex-1 py-2.5">Cancel</button>
              <button type="submit" disabled={savingBook} className="btn-gold flex-1 py-2.5">
                {savingBook ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ADD VOLUME modal */}
      {volumeBook && (
        <Modal title={`Add Volume — ${volumeBook.title}`} arabic="إضافة مجلد" onClose={() => setVolumeBook(null)}>
          <form onSubmit={handleAddVolume} className="space-y-4">
            <div>
              <Label>Volume Title *</Label>
              <input value={volForm.title} onChange={e => setVolForm({ ...volForm, title: e.target.value })}
                required placeholder="e.g. Volume 2, Part Two…" className="input-islamic" />
            </div>
            <div>
              <Label>Order</Label>
              <input type="number" min="1" value={volForm.order}
                onChange={e => setVolForm({ ...volForm, order: e.target.value })} className="input-islamic" />
            </div>
            <div>
              <Label>File *</Label>
              <p className="text-[11px] text-ink-400 font-body mb-2">PDF, EPUB, MP3, MP4, or image — max {MAX_FILE_MB} MB</p>
              <input type="file"
                accept=".pdf,.epub,image/jpeg,image/png,image/webp,audio/mpeg,audio/mp4,audio/wav,video/mp4,video/webm,video/quicktime"
                onChange={e => setVolFile(e.target.files?.[0] || null)} required
                className="w-full text-sm text-ink-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-body file:bg-gold-50 file:text-gold-700 hover:file:bg-gold-100"
              />
              {volFile && <p className="text-[11px] text-ink-500 mt-1 font-body">{volFile.name} · {(volFile.size/1024/1024).toFixed(1)} MB</p>}
            </div>
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setVolumeBook(null)} className="btn-ghost flex-1 py-2.5">Cancel</button>
              <button type="submit" disabled={volSaving} className="btn-gold flex-1 py-2.5">
                {volSaving ? 'Uploading…' : 'Add Volume'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
