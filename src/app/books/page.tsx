'use client';

import { useEffect, useRef, useState } from 'react';
import { booksApi, scholarsApi } from '@/lib/api';
import BookCard from '@/components/books/BookCard';
import { useDebounce } from '@/hooks/useDebounce';
import { Search, X, Loader2 } from 'lucide-react';
import { splitBilingual } from '@/lib/text';

const PAGE_SIZE = 18;

export default function BooksPage() {
  const [books,      setBooks]      = useState<any[]>([]);
  const [scholars,   setScholars]   = useState<any[]>([]);
  const [total,      setTotal]      = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page,       setPage]       = useState(1);
  const [loading,    setLoading]    = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestId = useRef(0);          // ignore answers to superseded requests
  const sentinel  = useRef<HTMLDivElement>(null);

  const [search,    setSearch]    = useState('');
  const [scholarId, setScholarId] = useState('');
  const [type,      setType]      = useState('');
  const [ready,     setReady]     = useState(false);

  // While non-null, skip fetches until the debounced value catches up with
  // the ?search= param (avoids an extra unfiltered fetch on mount).
  const pendingInitial = useRef<string | null>(null);

  // Apply ?search= once on mount — the user can freely edit/clear it afterwards
  useEffect(() => {
    const initialSearch = new URL(window.location.href).searchParams.get('search') || '';
    if (initialSearch) {
      pendingInitial.current = initialSearch;
      setSearch(initialSearch);
    }
    setReady(true);
  }, []);

  // Debounce the text search — fires 400ms after the user stops typing
  const debouncedSearch = useDebounce(search, 400);

  // Page 1 replaces the list; later pages are appended (endless scrolling)
  const fetchBooks = async (p = 1, s = debouncedSearch) => {
    const id = ++requestId.current;
    p === 1 ? setLoading(true) : setLoadingMore(true);
    try {
      const res = await booksApi.getAll({
        search: s || undefined, scholarId: scholarId || undefined, type: type || undefined,
        page: p, limit: PAGE_SIZE,
      });
      if (id !== requestId.current) return;
      setBooks(prev => (p === 1 ? res.data.data : [...prev, ...res.data.data]));
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
      setPage(p);
    } finally {
      if (id === requestId.current) { setLoading(false); setLoadingMore(false); }
    }
  };

  const hasMore = page < totalPages;
  const loadMore = () => { if (hasMore && !loading && !loadingMore) fetchBooks(page + 1); };

  // Load the next page when the sentinel below the grid comes near the screen
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) loadMore(); }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  });

  // Load scholars for filter dropdown once
  useEffect(() => {
    scholarsApi.getAll().then((r) => setScholars(r.data));
  }, []);

  // Single fetch effect: debounced search + dropdown filters (no debounce needed)
  useEffect(() => {
    if (!ready) return;
    if (pendingInitial.current !== null) {
      if (debouncedSearch !== pendingInitial.current) return;
      pendingInitial.current = null;
    }
    fetchBooks(1, debouncedSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, debouncedSearch, scholarId, type]);

  const clearFilters = () => {
    setSearch('');
    setScholarId('');
    setType('');
  };

  const hasFilters = search || scholarId || type;

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 md:py-8 animate-fade-in">

      {/* Header */}
      <div className="mb-3 md:mb-6">
        <p className="font-arabic text-gold-600 text-xl">مكتبة الكتب</p>
        <h1 className="font-display text-ink-900 text-2xl sm:text-3xl tracking-wide">The Book Library</h1>
      </div>

      {/* Search + filter chips — stays under the navbar while scrolling */}
      <div className="sticky z-30 -mx-4 px-4 pt-2 pb-3 mb-3 bg-parchment/95 backdrop-blur-md md:static md:mx-0 md:px-0 md:pt-0 md:bg-transparent md:backdrop-blur-none"
        style={{ top: 'var(--nav-h)' }}>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input
            type="search"
            enterKeyHint="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or scholar…"
            className="input-islamic pl-10 pr-10 shadow-card"
            dir="auto"
          />
          {search !== debouncedSearch ? (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gold-400 animate-spin" />
          ) : search ? (
            <button onClick={() => setSearch('')} aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-ink-400 active:text-ink-700">
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {/* Type and scholar chips: one swipeable row */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar mt-2.5 -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap">
          {[
            { v: '', label: 'All' },
            { v: 'PUBLISHED', label: 'Published' },
            { v: 'UNPUBLISHED', label: 'Manuscripts' },
          ].map(({ v, label }) => (
            <Chip key={label} active={type === v} onClick={() => setType(v)}>{label}</Chip>
          ))}
          <span className="w-px bg-ink-200 my-1 flex-shrink-0" aria-hidden />
          {scholars.filter((s: any) => (s._count?.books || 0) > 0).map((s: any) => {
            const n = splitBilingual(s.name);
            return (
              <Chip key={s.id} active={scholarId === s.id} onClick={() => setScholarId(scholarId === s.id ? '' : s.id)}>
                {n.latin || n.arabic} <span className="opacity-60 ml-1">{s._count.books}</span>
              </Chip>
            );
          })}
        </div>
      </div>

      {/* Results count */}
      <p className="text-xs text-ink-400 font-body mb-4 px-1">
        {loading
          ? 'Searching…'
          : `${total.toLocaleString()} book${total !== 1 ? 's' : ''}${hasFilters ? ' found' : ''}`
        }
        {hasFilters && !loading && (
          <button onClick={clearFilters} className="ml-2 text-gold-700 underline underline-offset-2">Clear</button>
        )}
      </p>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="aspect-[3/5] skeleton rounded-2xl" style={{ animationDelay: `${i * 0.05}s` }} />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-ink-100">
          <p className="font-arabic text-gold-400 text-2xl mb-2">لا توجد نتائج</p>
          <p className="text-ink-400 font-body text-sm">No books found. Try adjusting your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 stagger">
          {books.map((book) => <BookCard key={book.id} book={book} />)}
        </div>
      )}

      {/* Endless scrolling: the sentinel triggers the next page */}
      <div ref={sentinel} aria-hidden />
      {!loading && books.length > 0 && (
        <div className="flex justify-center py-8">
          {loadingMore ? (
            <span className="flex items-center gap-2 text-xs text-ink-400 font-body">
              <Loader2 className="w-4 h-4 animate-spin text-gold-500" /> Loading more…
            </span>
          ) : hasMore ? (
            <button onClick={loadMore} className="btn-ghost text-xs py-2.5 px-5">Load more</button>
          ) : total > PAGE_SIZE ? (
            <p className="font-arabic text-gold-500 text-lg">✦ <span className="font-body text-xs text-ink-400">All {total.toLocaleString()} books shown</span> ✦</p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active}
      className={`tap flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-body whitespace-nowrap border transition-colors ${
        active
          ? 'bg-ink-950 text-gold-300 border-ink-950 shadow-sm'
          : 'bg-white text-ink-600 border-ink-200'
      }`}>
      {children}
    </button>
  );
}
