'use client';

import { useEffect, useState, useRef } from 'react';
import Portal from '@/components/Portal';
import {
  Upload, X, FileText, BookOpen, AlertCircle,
  Image as ImgIcon, Mic, Video,
} from 'lucide-react';

export const MAX_IMG_MB  = 5;
export const MAX_FILE_MB = 500;

export const LANGUAGES = [
  { value: 'ARABIC',   label: 'Arabic',   arabic: 'عربي' },
  { value: 'ENGLISH',  label: 'English',  arabic: 'إنجليزي' },
  { value: 'HAUSA',    label: 'Hausa',    arabic: 'هوسا' },
  { value: 'FULFULDE', label: 'Fulfulde', arabic: 'فولفلدي' },
];

export const FORMATS = [
  { value: 'BOOK',  label: 'Book / Text', icon: BookOpen, note: 'PDF, EPUB, or image' },
  { value: 'AUDIO', label: 'Audio',       icon: Mic,      note: 'MP3, WAV, M4A' },
  { value: 'VIDEO', label: 'Video',       icon: Video,    note: 'MP4, WEBM, MOV' },
];

export const FORMAT_ACCEPT: Record<string, string> = {
  BOOK:  '.pdf,.epub,image/jpeg,image/png,image/webp',
  AUDIO: 'audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.mp3,.m4a,.wav',
  VIDEO: 'video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.mov',
};

// ── Shared Modal ──────────────────────────────────────────────────────
export function Modal({ title, arabic, onClose, children }: {
  title: string; arabic?: string; onClose: () => void; children: React.ReactNode;
}) {
  return (
    <Portal>
    <div className="fixed inset-0 bg-ink-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center z-[90] px-3 pb-3 sm:px-4 sm:pb-0">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-fade-up flex flex-col max-h-[calc(100dvh-1.5rem)]">
        <div className="h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="px-5 py-4 border-b border-ink-100 flex items-center justify-between">
          <div>
            <h2 className="font-display text-ink-900 text-sm tracking-wide">{title}</h2>
            {arabic && <p className="font-arabic text-gold-500 text-sm">{arabic}</p>}
          </div>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-600 p-1.5 rounded-lg hover:bg-ink-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
    </Portal>
  );
}

export const Label = ({ children, optional }: { children: React.ReactNode; optional?: boolean }) => (
  <label className="flex items-center gap-1.5 font-display text-ink-600 text-[10px] tracking-widest mb-1.5 uppercase">
    {children}
    {optional && <span className="text-ink-400 normal-case font-body tracking-normal text-[10px]">(optional)</span>}
  </label>
);

export function FileErr({ msg }: { msg: string }) {
  return (
    <div className="mt-1.5 flex items-start gap-1.5 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
      <AlertCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
      <p className="text-[11px] text-red-700 font-body">{msg}</p>
    </div>
  );
}

// ── Cover picker ──────────────────────────────────────────────────────
export function CoverPicker({ current, preview, onChange, onClear }: {
  current?: string; preview: string | null;
  onChange: (f: File) => void; onClear: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState('');
  const shown = preview || current;

  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return; setErr('');
    if (f.size > MAX_IMG_MB * 1024 * 1024) { setErr(`Max ${MAX_IMG_MB} MB`); e.target.value = ''; return; }
    if (!['image/jpeg','image/jpg','image/png','image/webp'].includes(f.type)) { setErr('JPEG, PNG or WEBP only'); e.target.value = ''; return; }
    onChange(f);
  };

  return (
    <div>
      <Label optional>Cover Image</Label>
      <div className="flex items-start gap-3">
        <div className="w-16 h-20 rounded-xl flex-shrink-0 bg-gradient-to-br from-emerald-900 to-ink-900 overflow-hidden flex items-center justify-center cursor-pointer border border-ink-200"
          onClick={() => ref.current?.click()}>
          {shown ? <img src={shown} alt="Cover" className="w-full h-full object-cover" /> : <ImgIcon className="w-6 h-6 text-ink-500 opacity-40" />}
        </div>
        <div className="flex-1 space-y-1.5">
          <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" onChange={handle} className="hidden" />
          <button type="button" onClick={() => ref.current?.click()}
            className="flex items-center gap-1.5 text-xs bg-gold-50 text-gold-700 border border-gold-200 px-3 py-2 rounded-lg hover:bg-gold-100 transition-colors font-body w-full justify-center">
            <Upload className="w-3.5 h-3.5" /> {shown ? 'Change Cover' : 'Upload Cover'}
          </button>
          {shown && <button type="button" onClick={() => { onClear(); if (ref.current) ref.current.value = ''; }}
            className="text-[11px] text-red-400 hover:text-red-600 font-body block text-center w-full">Remove</button>}
          <p className="text-[11px] text-ink-400 font-body">JPEG · PNG · WEBP · max {MAX_IMG_MB} MB</p>
        </div>
      </div>
      {err && <FileErr msg={err} />}
    </div>
  );
}

// ── Book file picker ──────────────────────────────────────────────────
export function BookFilePicker({ file, format, onChange, onClear }: {
  file: File | null; format: string; onChange: (f: File) => void; onClear: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState('');
  const fmt = FORMATS.find(f => f.value === format) || FORMATS[0];
  const Icon = fmt.icon;

  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return; setErr('');
    if (f.size > MAX_FILE_MB * 1024 * 1024) { setErr(`Max ${MAX_FILE_MB} MB`); e.target.value = ''; return; }
    onChange(f);
  };

  useEffect(() => { onClear(); if (ref.current) ref.current.value = ''; setErr(''); }, [format]);

  return (
    <div className="rounded-xl border border-dashed border-gold-300 bg-gold-50/50 p-4">
      <Label optional><Icon className="w-3.5 h-3.5" /> {fmt.label} File</Label>
      <p className="text-[11px] text-ink-500 font-body mb-3 leading-relaxed">
        {format === 'BOOK'  && 'Upload PDF, EPUB, or image. Saved as Volume 1.'}
        {format === 'AUDIO' && 'Upload audio lecture (MP3, WAV, M4A). Saved as Volume 1.'}
        {format === 'VIDEO' && 'Upload video lecture (MP4, WEBM, MOV). Saved as Volume 1.'}
      </p>
      <input ref={ref} type="file" accept={FORMAT_ACCEPT[format]} onChange={handle} className="hidden" />
      {file ? (
        <div className="flex items-center gap-2 bg-white border border-gold-200 rounded-lg px-3 py-2">
          <FileText className="w-4 h-4 text-gold-600 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-body text-ink-700 truncate">{file.name}</p>
            <p className="text-[10px] text-ink-400">{(file.size/1024/1024).toFixed(1)} MB</p>
          </div>
          <button type="button" onClick={() => { onClear(); if (ref.current) ref.current.value = ''; }}
            className="text-ink-400 hover:text-red-500 transition-colors flex-shrink-0"><X className="w-3.5 h-3.5" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()}
          className="flex items-center gap-1.5 text-xs bg-white text-gold-700 border border-gold-200 px-3 py-2 rounded-lg hover:bg-gold-50 transition-colors font-body w-full justify-center">
          <Upload className="w-3.5 h-3.5" /> Choose {fmt.label} File
        </button>
      )}
      {err && <FileErr msg={err} />}
      <p className="text-[10px] text-ink-400 font-body mt-2">{fmt.note} · max {MAX_FILE_MB} MB</p>
    </div>
  );
}

// ── BookFormBody — DEFINED OUTSIDE the page component ────────────────
// This is critical: if defined inside a page component, React treats it as
// a new component type on every render, unmounts/remounts it, and inputs
// lose focus after each keystroke.
export function BookFormBody({
  bookForm, setBookForm, scholars, isEdit, editingBook,
  coverFile, coverPreview, bookFile,
  onCoverChange, onCoverClear, onBookFileChange, onBookFileClear,
}: {
  bookForm: any; setBookForm: (f: any) => void; scholars: any[];
  isEdit?: boolean; editingBook?: any;
  coverFile: File | null; coverPreview: string | null; bookFile: File | null;
  onCoverChange: (f: File) => void; onCoverClear: () => void;
  onBookFileChange: (f: File) => void; onBookFileClear: () => void;
}) {
  return (
    <>
      <CoverPicker
        current={isEdit ? editingBook?.coverUrl : undefined}
        preview={coverPreview}
        onChange={onCoverChange}
        onClear={onCoverClear}
      />

      <div>
        <Label>Title *</Label>
        <input
          value={bookForm.title}
          onChange={e => setBookForm({ ...bookForm, title: e.target.value })}
          required placeholder="Book title" className="input-islamic"
        />
      </div>

      <div>
        <Label>Scholar *</Label>
        <select value={bookForm.scholarId} onChange={e => setBookForm({ ...bookForm, scholarId: e.target.value })}
          required className="input-islamic">
          <option value="">Select a scholar…</option>
          {scholars.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <div>
        <Label optional>Description</Label>
        <textarea
          value={bookForm.description}
          onChange={e => setBookForm({ ...bookForm, description: e.target.value })}
          rows={3} placeholder="Brief description…" className="input-islamic resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Format radio */}
        <div>
          <Label>Format</Label>
          <div className="space-y-1.5">
            {FORMATS.map(({ value, label, icon: Icon }) => (
              <label key={value}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                  bookForm.format === value ? 'border-gold-400 bg-gold-50 text-gold-800' : 'border-ink-200 hover:border-gold-200'
                }`}>
                <input type="radio" name="book-format" value={value}
                  checked={bookForm.format === value}
                  onChange={() => setBookForm({ ...bookForm, format: value })} className="hidden" />
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="font-body text-xs">{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <Label>Language</Label>
            <select value={bookForm.language} onChange={e => setBookForm({ ...bookForm, language: e.target.value })}
              className="input-islamic">
              {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label} — {l.arabic}</option>)}
            </select>
          </div>
          <div>
            <Label>Publication</Label>
            <select value={bookForm.type} onChange={e => setBookForm({ ...bookForm, type: e.target.value })}
              className="input-islamic">
              <option value="PUBLISHED">Published</option>
              <option value="UNPUBLISHED">Manuscript</option>
            </select>
          </div>
        </div>
      </div>

      {!isEdit && (
        <>
          <BookFilePicker
            file={bookFile} format={bookForm.format}
            onChange={onBookFileChange} onClear={onBookFileClear}
          />
          {bookFile && (
            <div>
              <Label optional>Volume Title</Label>
              <input
                value={bookForm.volumeTitle}
                onChange={e => setBookForm({ ...bookForm, volumeTitle: e.target.value })}
                placeholder={`${bookForm.title || 'Book'} — Volume 1`}
                className="input-islamic text-sm"
              />
            </div>
          )}
        </>
      )}
    </>
  );
}
