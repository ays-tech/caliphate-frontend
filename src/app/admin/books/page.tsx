'use client';

import { useEffect, useState } from 'react';
import { booksApi, scholarsApi, getErrorMessage } from '@/lib/api';
import {
  Plus, Trash2, Upload, Edit2, BookOpen, Mic, Video, Search, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { hasArabic } from '@/lib/text';

const PAGE_SIZE = 20;
import toast from 'react-hot-toast';
import { Modal, Label, BookFormBody, MAX_FILE_MB } from '@/components/books/BookForm';

const statusStyle: Record<string, string> = {
  DRAFT:    'bg-ink-100 text-ink-600 text-[0.7rem] font-semibold px-2.5 py-0.5 rounded-full',
  PENDING:  'badge-pending',
  APPROVED: 'badge-approved',
  REJECTED: 'badge-rejected',
};

const EMPTY_FORM = {
  title: '', description: '', scholarId: '',
  type: 'PUBLISHED', language: 'ARABIC', format: 'BOOK', volumeTitle: '',
};

// ── Page ──────────────────────────────────────────────────────────────
export default function AdminBooksPage() {
  const [books,    setBooks]    = useState<any[]>([]);
  const [scholars, setScholars] = useState<any[]>([]);
  const [total,    setTotal]    = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [query,    setQuery]    = useState('');   // search, debounced
  const [status,   setStatus]   = useState('');
  const [page,     setPage]     = useState(1);
  const [pages,    setPages]    = useState(1);

  const [showCreate,  setShowCreate]  = useState(false);
  const [editingBook, setEditingBook] = useState<any | null>(null);
  const [showVolume,  setShowVolume]  = useState<string | null>(null);

  const [bookForm,     setBookForm]     = useState(EMPTY_FORM);
  const [coverFile,    setCoverFile]    = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [bookFile,     setBookFile]     = useState<File | null>(null);
  const [saving,       setSaving]       = useState(false);

  const [volForm,   setVolForm]   = useState({ title: '', order: '1' });
  const [volFile,   setVolFile]   = useState<File | null>(null);
  const [volSaving, setVolSaving] = useState(false);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const r = await booksApi.getAllAdmin({
        search: query || undefined, status: status || undefined, page, limit: PAGE_SIZE,
      });
      setBooks(r.data.data); setTotal(r.data.total); setPages(r.data.totalPages || 1);
    } finally { setLoading(false); }
  };

  useEffect(() => { scholarsApi.getAll().then(r => setScholars(r.data)); }, []);
  // Wait for a pause in typing before searching; a new search starts from page 1
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { fetchBooks(); }, [query, status, page]);

  const openCreate = () => {
    setEditingBook(null); setBookForm(EMPTY_FORM);
    setCoverFile(null); setCoverPreview(null); setBookFile(null);
    setShowCreate(true);
  };

  const openEdit = (book: any) => {
    setEditingBook(book);
    setBookForm({
      title:       book.title       || '',
      description: book.description || '',
      scholarId:   book.scholar?.id || '',
      type:        book.type        || 'PUBLISHED',
      language:    book.language    || 'ARABIC',
      format:      book.format      || 'BOOK',
      volumeTitle: '',
    });
    setCoverFile(null); setCoverPreview(null); setBookFile(null);
  };

  const closeEdit = () => { setEditingBook(null); setCoverFile(null); setCoverPreview(null); };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim())  { toast.error('Book title is required'); return; }
    if (!bookForm.scholarId)     { toast.error('Please select a scholar'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title',     bookForm.title.trim());
      fd.append('scholarId', bookForm.scholarId);
      fd.append('type',      bookForm.type);
      fd.append('language',  bookForm.language);
      fd.append('format',    bookForm.format);
      if (bookForm.description.trim()) fd.append('description', bookForm.description.trim());
      if (bookForm.volumeTitle.trim()) fd.append('volumeTitle', bookForm.volumeTitle.trim());
      if (coverFile) fd.append('cover',    coverFile);
      if (bookFile)  fd.append('bookFile', bookFile);
      await booksApi.create(fd);
      toast.success(bookFile ? 'Book created with Volume 1!' : 'Book created — add volumes next.');
      setShowCreate(false); fetchBooks();
    } catch (err: any) { toast.error(getErrorMessage(err, 'Something went wrong')); }
    finally { setSaving(false); }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    setSaving(true);
    try {
      const fd = new FormData();
      if (bookForm.title.trim())  fd.append('title',       bookForm.title.trim());
      if (bookForm.description)   fd.append('description', bookForm.description.trim());
      if (bookForm.scholarId)     fd.append('scholarId',   bookForm.scholarId);
      fd.append('type',     bookForm.type);
      fd.append('language', bookForm.language);
      fd.append('format',   bookForm.format);
      if (coverFile) fd.append('cover', coverFile);
      await booksApi.update(editingBook.id, fd);
      toast.success('Book updated — reset to Pending for re-approval.');
      closeEdit(); fetchBooks();
    } catch (err: any) { toast.error(getErrorMessage(err, 'Something went wrong')); }
    finally { setSaving(false); }
  };

  const handleAddVolume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!volFile || !showVolume) { toast.error('Please select a file'); return; }
    if (!volForm.title.trim())   { toast.error('Volume title is required'); return; }
    setVolSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', volForm.title.trim());
      fd.append('order', volForm.order);
      fd.append('file',  volFile);
      await booksApi.addVolume(showVolume, fd);
      toast.success('Volume added!');
      setShowVolume(null); setVolForm({ title: '', order: '1' }); setVolFile(null); fetchBooks();
    } catch (err: any) { toast.error(getErrorMessage(err, 'Something went wrong')); }
    finally { setVolSaving(false); }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? All uploaded volumes will also be deleted.`)) return;
    try { await booksApi.delete(id); toast.success('Book deleted'); fetchBooks(); }
    catch (err: any) { toast.error(getErrorMessage(err, 'Something went wrong')); }
  };

  const FormatIcon = ({ fmt }: { fmt: string }) => {
    if (fmt === 'AUDIO') return <Mic   className="w-3.5 h-3.5 text-blue-500" />;
    if (fmt === 'VIDEO') return <Video className="w-3.5 h-3.5 text-purple-500" />;
    return <BookOpen className="w-3.5 h-3.5 text-emerald-600" />;
  };

  // Shared props for BookFormBody
  const formBodyProps = {
    bookForm, setBookForm, scholars, editingBook,
    coverFile, coverPreview, bookFile,
    onCoverChange:    (f: File) => { setCoverFile(f); setCoverPreview(URL.createObjectURL(f)); },
    onCoverClear:     () => { setCoverFile(null); setCoverPreview(null); },
    onBookFileChange: (f: File) => setBookFile(f),
    onBookFileClear:  () => setBookFile(null),
  };

  return (
    <div className="space-y-6 animate-fade-in">

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-arabic text-gold-600 text-lg">إدارة الكتب</p>
          <h1 className="font-display text-ink-900 text-xl tracking-wide">
            Books <span className="text-ink-400 font-body font-normal text-sm">({total})</span>
          </h1>
        </div>
        <button onClick={openCreate} className="btn-gold text-xs py-2.5 px-4 flex-shrink-0">
          <Plus className="w-3.5 h-3.5" /> Upload<span className="hidden sm:inline">&nbsp;Book</span>
        </button>
      </div>

      {/* Search + status filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input type="search" dir="auto" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by title or scholar…" className="input-islamic pl-10" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="input-islamic sm:w-44">
          <option value="">All statuses</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING">Pending</option>
          <option value="REJECTED">Rejected</option>
          <option value="DRAFT">Draft</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-ink-200 shadow-card overflow-hidden">
        <div className="h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        {loading ? (
          <div className="p-5 space-y-3">{[...Array(5)].map((_,i) => <div key={i} className="skeleton h-14" />)}</div>
        ) : books.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-arabic text-gold-300 text-xl mb-2">لا توجد كتب</p>
            <p className="text-ink-400 text-sm font-body">{query || status ? 'No books match.' : 'No books yet.'}</p>
          </div>
        ) : (
          <>
          {/* Phones: one card per book */}
          <ul className="md:hidden divide-y divide-ink-100">
            {books.map((book: any) => {
              const ar = hasArabic(book.title);
              return (
                <li key={book.id} className="p-3 flex gap-3">
                  <div className="w-12 h-16 rounded-lg overflow-hidden bg-gradient-to-br from-emerald-900 to-ink-900 flex items-center justify-center flex-shrink-0">
                    {book.coverUrl
                      ? <img src={book.coverUrl} alt="" className="w-full h-full object-cover object-top" loading="lazy" />
                      : <BookOpen className="w-4 h-4 text-gold-400 opacity-60" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p dir="auto" lang={ar ? 'ar' : undefined}
                      className={`text-ink-800 line-clamp-2 ${ar ? 'font-arabic text-base leading-snug' : 'font-body font-medium text-sm'}`}>
                      {book.title}
                    </p>
                    <p className="text-[11px] text-ink-400 font-body truncate">{book.scholar?.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className={statusStyle[book.status]}>{book.status}</span>
                      <span className="text-[10px] bg-ink-100 text-ink-600 px-1.5 py-0.5 rounded font-body">{book.language || '—'}</span>
                      <span className="text-[10px] text-ink-400 font-body">{book._count?.volumes || 0} vol</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <button onClick={() => openEdit(book)}
                        className="flex items-center gap-1 text-xs bg-gold-50 text-gold-700 border border-gold-100 px-3 py-2 rounded-lg font-body">
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button onClick={() => setShowVolume(book.id)}
                        className="flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-2 rounded-lg font-body">
                        <Upload className="w-3.5 h-3.5" /> Volume
                      </button>
                      <button onClick={() => handleDelete(book.id, book.title)} aria-label="Delete"
                        className="ml-auto text-red-400 p-2 rounded-lg hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Tablets and up: table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="bg-ink-50 border-b border-ink-100">
                <tr>
                  {['', 'Title', 'Scholar', 'Lang', 'Fmt', 'Status', 'Vols', ''].map((h, i) => (
                    <th key={i} className="text-left px-3 py-3 font-display text-ink-500 text-xs tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-50">
                {books.map((book: any) => (
                  <tr key={book.id} className="hover:bg-ink-50 transition-colors">
                    <td className="px-3 py-3">
                      <div className="w-8 h-10 rounded-lg overflow-hidden bg-gradient-to-br from-emerald-900 to-ink-900 flex items-center justify-center flex-shrink-0">
                        {book.coverUrl
                          ? <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" loading="lazy" />
                          : <BookOpen className="w-3.5 h-3.5 text-gold-400 opacity-60" />
                        }
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <p dir="auto" className="font-body font-medium text-ink-800 truncate max-w-[260px]">{book.title}</p>
                      {book.description && <p className="text-[11px] text-ink-400 truncate max-w-[150px]">{book.description}</p>}
                    </td>
                    <td className="px-3 py-3.5 text-ink-500 font-body text-xs">{book.scholar?.name}</td>
                    <td className="px-3 py-3.5">
                      <span className="text-[11px] bg-ink-100 text-ink-600 px-1.5 py-0.5 rounded font-body">
                        {book.language || '—'}
                      </span>
                    </td>
                    <td className="px-3 py-3.5"><FormatIcon fmt={book.format || 'BOOK'} /></td>
                    <td className="px-3 py-3.5"><span className={statusStyle[book.status]}>{book.status}</span></td>
                    <td className="px-3 py-3.5 text-ink-400 font-body text-xs">{book._count?.volumes || 0}</td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openEdit(book)}
                          className="flex items-center gap-1 text-xs bg-gold-50 text-gold-700 border border-gold-100 px-2 py-1.5 rounded-lg hover:bg-gold-100 transition-colors font-body">
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                        <button onClick={() => setShowVolume(book.id)}
                          className="flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors font-body">
                          <Upload className="w-3 h-3" /> Vol
                        </button>
                        <button onClick={() => handleDelete(book.id, book.title)}
                          className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1 || loading}
            className="btn-ghost py-2 px-3 text-xs disabled:opacity-40">
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <p className="text-xs text-ink-500 font-body">Page {page} of {pages}</p>
          <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page >= pages || loading}
            className="btn-ghost py-2 px-3 text-xs disabled:opacity-40">
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CREATE modal */}
      {showCreate && (
        <Modal title="Upload New Book" arabic="رفع كتاب جديد" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <BookFormBody {...formBodyProps} isEdit={false} />
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-ghost flex-1 py-2.5">Cancel</button>
              <button type="submit" disabled={saving} className="btn-gold flex-1 py-2.5">
                {saving ? 'Uploading…' : 'Upload Book'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* EDIT modal */}
      {editingBook && (
        <Modal title="Edit Book" arabic="تعديل الكتاب" onClose={closeEdit}>
          <div className="mb-4 p-3 bg-amber-50 border border-amber-100 rounded-xl">
            <p className="text-xs text-amber-700 font-body">
              ⚠️ Editing resets status to <strong>Pending</strong> — super admin must re-approve.
            </p>
          </div>
          <form onSubmit={handleUpdate} className="space-y-4">
            <BookFormBody {...formBodyProps} isEdit={true} />
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={closeEdit} className="btn-ghost flex-1 py-2.5">Cancel</button>
              <button type="submit" disabled={saving} className="btn-gold flex-1 py-2.5">
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ADD VOLUME modal */}
      {showVolume && (
        <Modal title="Add Volume" arabic="إضافة مجلد" onClose={() => setShowVolume(null)}>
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
              <button type="button" onClick={() => setShowVolume(null)} className="btn-ghost flex-1 py-2.5">Cancel</button>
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
