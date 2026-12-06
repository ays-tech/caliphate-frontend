'use client';

// Page-by-page PDF reader that works on phones (an <iframe> shows a blank box
// or forces a download on many mobile browsers). Load with next/dynamic, ssr: false.

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Document, Page, pdfjs } from 'react-pdf';
import {
  ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, Minimize2, Loader2, ExternalLink,
} from 'lucide-react';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.js',
  import.meta.url,
).toString();

const ZOOMS = [0.75, 1, 1.25, 1.5, 2, 3];

interface Props {
  url: string;
  /** Used to remember the last page read */
  storageKey: string;
  title?: string;
}

export default function PdfReader({ url, storageKey, title }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [zoomIdx, setZoomIdx] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [pageInput, setPageInput] = useState('1');
  const key = `reader:${storageKey}`;

  // Fit the page to the available width (re-measured on resize / expand)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded]);

  // Reset when switching volumes
  useEffect(() => { setPages(0); setFailed(false); setProgress(0); }, [url]);

  const go = useCallback((n: number) => {
    setPage((cur) => {
      const next = Math.min(Math.max(1, n), pages || 1);
      if (next !== cur) box.current?.scrollTo({ top: 0 });
      return next;
    });
  }, [pages]);

  useEffect(() => { setPageInput(String(page)); if (pages) localStorage.setItem(key, String(page)); }, [page, pages, key]);

  // Keyboard: arrows turn pages, Esc leaves full screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') go(page + 1);
      else if (e.key === 'ArrowLeft') go(page - 1);
      else if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, page]);

  // Swipe left/right on phones (only when not zoomed in, so panning still works)
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const t = touch.current; touch.current = null;
    if (!t || ZOOMS[zoomIdx] > 1) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx < 0 ? 1 : -1));
  };

  // Lock page scroll while full screen
  useEffect(() => {
    document.body.style.overflow = expanded ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [expanded]);

  const btn = 'p-2 rounded-lg text-ink-600 hover:bg-ink-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors';
  const zoom = ZOOMS[zoomIdx];
  const dpr = typeof window === 'undefined' ? 1 : Math.min(2, window.devicePixelRatio || 1);

  if (failed) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-600 font-body text-sm mb-4">This PDF could not be displayed here.</p>
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn-gold inline-flex">
          <ExternalLink className="w-4 h-4" /> Open PDF
        </a>
      </div>
    );
  }

  const reader = (
    <div className={expanded ? 'fixed inset-0 z-[95] bg-ink-950/95 flex flex-col safe-top' : 'flex flex-col'}>
      {/* Toolbar */}
      <div className={`flex items-center justify-between gap-1 px-2 py-1.5 ${expanded ? 'bg-white' : 'border-b border-ink-100 mb-3'}`}>
        <div className="flex items-center gap-0.5">
          <button className={btn} onClick={() => go(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <form
            onSubmit={(e) => { e.preventDefault(); go(parseInt(pageInput, 10) || page); }}
            className="flex items-center gap-1 text-xs font-body text-ink-500"
          >
            <input
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ''))}
              onBlur={() => go(parseInt(pageInput, 10) || page)}
              inputMode="numeric"
              aria-label="Page number"
              className="w-11 text-center border border-ink-200 rounded-md py-1 text-ink-800"
            />
            <span>/ {pages || '…'}</span>
          </form>
          <button className={btn} onClick={() => go(page + 1)} disabled={!pages || page >= pages} aria-label="Next page">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {expanded && title && (
          <p className="hidden sm:block flex-1 truncate text-center font-arabic text-ink-700" dir="auto">{title}</p>
        )}

        <div className="flex items-center gap-0.5">
          <button className={btn} onClick={() => setZoomIdx((z) => Math.max(0, z - 1))} disabled={zoomIdx === 0} aria-label="Zoom out">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[11px] text-ink-500 font-body w-9 text-center">{Math.round(zoom * 100)}%</span>
          <button className={btn} onClick={() => setZoomIdx((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoomIdx === ZOOMS.length - 1} aria-label="Zoom in">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button className={btn} onClick={() => setExpanded((x) => !x)} aria-label={expanded ? 'Exit full screen' : 'Full screen'}>
            {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Page */}
      <div
        ref={box}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={`overflow-auto ${expanded ? 'flex-1 p-2' : 'rounded-xl bg-ink-50 border border-ink-100'}`}
        style={expanded ? undefined : { maxHeight: '80vh' }}
      >
        <Document
          file={url}
          onLoadProgress={({ loaded, total }) => total && setProgress(Math.round((loaded / total) * 100))}
          onLoadSuccess={({ numPages }) => {
            setPages(numPages);
            setProgress(null);
            const saved = parseInt(localStorage.getItem(key) || '1', 10);
            setPage(saved >= 1 && saved <= numPages ? saved : 1);
          }}
          onLoadError={() => setFailed(true)}
          loading={
            <div className="flex flex-col items-center justify-center gap-2 py-24 text-ink-500 font-body text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
              Loading book{progress ? ` · ${progress}%` : '…'}
            </div>
          }
          className="flex justify-center"
        >
          {pages > 0 && width > 0 && (
            <Page
              pageNumber={page}
              width={Math.max(200, width - 16) * zoom}
              devicePixelRatio={dpr}
              renderTextLayer={false}
              renderAnnotationLayer={false}
              loading={<div style={{ height: width * 1.3 }} className="skeleton rounded" />}
              className="shadow-lg my-2"
            />
          )}
        </Document>
      </div>

      {pages > 0 && !expanded && (
        <p className="text-center text-[11px] text-ink-400 font-body mt-2">
          Swipe or use the arrows to turn pages · your place is remembered
        </p>
      )}
    </div>
  );

  // Full screen renders at <body> level: an animated (transformed) ancestor
  // would otherwise trap position:fixed inside the page and under the navbar
  return expanded ? createPortal(reader, document.body) : reader;
}
