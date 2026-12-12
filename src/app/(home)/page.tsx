'use client';

import { useSettings } from '@/lib/settings-context';
import { DEFAULT_SETTINGS } from '@/lib/settings';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { booksApi, scholarsApi, eventsApi } from '@/lib/api';
import BookCard from '@/components/books/BookCard';
import ScholarCard from '@/components/scholars/ScholarCard';
import { Search, ArrowRight, BookOpen, Calendar, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';

// ── Rotating Islamic quotes ───────────────────────────────────────────
const QUOTES = [
  {
    arabic:  'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    english: 'In the Name of God, the Most Gracious, the Most Merciful',
    source:  'Al-Quran 1:1',
  },
  {
    arabic:  'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
    english: 'Read in the Name of your Lord who created',
    source:  'Al-Quran 96:1',
  },
  {
    arabic:  'وَقُل رَّبِّ زِدْنِي عِلْمًا',
    english: 'And say: My Lord, increase me in knowledge',
    source:  'Al-Quran 20:114',
  },
  {
    arabic:  'الْعِلْمُ نُورٌ وَالْجَهْلُ ظُلْمَةٌ',
    english: 'Knowledge is light and ignorance is darkness',
    source:  'Prophetic Wisdom',
  },
];

function RotatingQuote() {
  const [idx, setIdx]         = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const id = setInterval(() => {
      setVisible(false);
      setTimeout(() => { setIdx((i) => (i + 1) % QUOTES.length); setVisible(true); }, 500);
    }, 4500);
    return () => clearInterval(id);
  }, []);

  const q = QUOTES[idx];
  return (
    <div
      style={{
        opacity:    visible ? 1 : 0,
        transform:  visible ? 'translateY(0)' : 'translateY(10px)',
        transition: 'opacity 0.5s ease, transform 0.5s ease',
        minHeight:  '7rem',
      }}
      className="flex flex-col items-center justify-center text-center px-4"
    >
      <p className="font-arabic text-3xl sm:text-4xl text-yellow-300 leading-relaxed mb-2 drop-shadow-lg">
        {q.arabic}
      </p>
      <p className="text-white/70 text-sm sm:text-base font-body italic leading-relaxed max-w-lg">
        &ldquo;{q.english}&rdquo;
      </p>
      <p className="text-yellow-500/80 text-xs font-display tracking-widest mt-2 uppercase">
        — {q.source}
      </p>
    </div>
  );
}

// Hero backgrounds, crossfading in turn: photos, credits and timing come from
// Admin → Site settings. A credit line is shown while its photo is up (the
// default conservation photo's CC BY-SA licence requires one).
function MosqueSVG() {
  const { hero } = useSettings();
  const slides = hero.slides.length ? hero.slides : DEFAULT_SETTINGS.hero.slides;
  const intervalMs = Math.max(3, hero.intervalSeconds || 8) * 1000;
  const [active, setActive] = useState(0);
  // The first photo is in the initial HTML; the others load after the page is up
  const [loadRest, setLoadRest] = useState(false);

  useEffect(() => {
    setLoadRest(true);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (slides.length < 2) return;
    const t = setInterval(() => setActive((i) => (i + 1) % slides.length), intervalMs);
    return () => clearInterval(t);
  }, [slides.length, intervalMs]);

  const credit = slides[active % slides.length]?.credit;

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden">
      {slides.map((img, i) => (i === 0 || loadRest) && (
        <img
          key={`${i}-${img.url}`}
          src={img.url}
          style={{ objectPosition: img.position }}
          className={`absolute inset-0 w-full h-full object-cover scale-105 transition-opacity duration-[2000ms] ease-in-out ${i === active ? 'opacity-100' : 'opacity-0'}`}
          alt=""
        />
      ))}

      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-black/70" />

      {/* Floating Stars */}
      {[...Array(20)].map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            width: Math.random() * 4 + 1 + 'px',
            height: Math.random() * 4 + 1 + 'px',
            top: Math.random() * 100 + '%',
            left: Math.random() * 100 + '%',
            opacity: Math.random() * 0.7 + 0.3,
            animation: `float ${8 + Math.random() * 8}s ease-in-out infinite`,
            animationDelay: Math.random() * 5 + 's',
          }}
        />
      ))}

      {credit && (
        <p className="absolute bottom-2 right-3 text-[10px] text-white/50 font-body">{credit}</p>
      )}

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0; }
          10% { opacity: 0.8; }
          50% { opacity: 0.6; }
          90% { opacity: 0; }
          100% { transform: translateY(-100vh) translateX(20px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
// ── Section header ───────────────────────────────────────────────────
// Phones: a row you swipe sideways (cards snap into place, the next one peeks in);
// tablets and up: the usual grid
const ROW = 'flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 pb-2 ' +
            'sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible';
const ROW_ITEM = 'w-[40vw] max-w-[180px] flex-shrink-0 snap-start scroll-ml-4 sm:w-auto sm:max-w-none';

function SectionHeader({ title, arabic, href }: { title: string; arabic?: string; href: string }) {
  return (
    <div className="flex items-end justify-between mb-5">
      <div>
        {arabic && <p className="font-arabic text-gold-600 text-lg leading-none mb-0.5">{arabic}</p>}
        <h2 className="font-display text-ink-900 text-lg sm:text-xl tracking-wide">{title}</h2>
      </div>
      <Link
        href={href}
        className="flex items-center gap-1 text-xs font-display tracking-widest text-gold-600 hover:text-gold-800 transition-colors"
      >
        ALL <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}

function SkeletonCards({ count = 6, h = 'h-56' }: { count?: number; h?: string }) {
  return (
    <div className={ROW}>
      {[...Array(count)].map((_, i) => (
        <div key={i} className={`${h} ${ROW_ITEM} skeleton rounded-xl`} style={{ animationDelay: `${i * 0.08}s` }} />
      ))}
    </div>
  );
}

// ── Dignitaries (portraits under the events calendar; the Sultan first) ────────────────
const DIGNITARIES = [
  {
    image:     '/images/sultan-muhammad-saad.jpg',
    position:  '50% 20%',
    honorific: 'His Eminence',
    name:      'Alhaji Muhammad Sa’ad Abubakar III CFR, mni',
    lines: [
      'Sultan of Sokoto',
      'Mai Martaba Sarkin Musulmi',
      'The 20th Sultan of Sokoto',
    ],
    period: null,
  },
  {
    image:     '/images/usman-junaidu.jpg',
    position:  '62% 15%',
    honorific: 'His Eminence',
    name:      'Late Dr. Usman Junaidu OFR',
    lines: [
      '12th Waziri of Sokoto',
      'Senior Counsellor to the Sultan of Sokoto and Distinguished Scholar of the Sokoto Caliphate.',
    ],
    period: 'January 1997 to October 2017',
  },
];

// ── Page ─────────────────────────────────────────────────────────────
export default function HomePage() {
  const { hero, brand } = useSettings();
  const [mostRead,  setMostRead]  = useState<any[]>([]);
  const [recent,   setRecent]    = useState<any[]>([]);
  const [scholars, setScholars]  = useState<any[]>([]);
  const [events,   setEvents]    = useState<any[]>([]);
  const [counts,   setCounts]    = useState<{ books: number; scholars: number } | null>(null);
  const [search,   setSearch]    = useState('');
  const [loading,  setLoading]   = useState(true);
  const [searching, setSearching] = useState(false);
  const router = useRouter();

  useEffect(() => {
    Promise.all([
      booksApi.getMostRead(6),
      booksApi.getRecent(6),
      scholarsApi.getAll(),
      eventsApi.getUpcoming(),
      booksApi.getAll({ limit: 1 }),
    ])
      .then(([mr, rc, sc, ev, all]) => {
        setMostRead(mr.data);
        setRecent(rc.data);
        setScholars(sc.data.slice(0, 6));
        setEvents(ev.data);
        setCounts({ books: all.data.total ?? 0, scholars: sc.data.length });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) router.push(`/books?search=${encodeURIComponent(search.trim())}`);
  };

  return (
    <div>

      {/* ╔══════════════════════════════════════════════════════════════╗
          ║  HERO — fully contained, no bleed                           ║
          ╚══════════════════════════════════════════════════════════════╝ */}
      <section
        className="relative overflow-hidden text-white"
        style={{ background: 'linear-gradient(180deg, #060f1e 0%, #0a1a2e 50%, #0d2010 100%)' }}
      >
        {/* Mosque SVG — sits at the bottom of the section */}
        <div className="absolute inset-0 pointer-events-none select-none">
          <MosqueSVG />
        </div>

        {/* Dark vignette so text reads clearly over the mosque */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 70% 60% at 50% 40%, transparent 30%, rgba(6,14,30,0.55) 100%)',
          }}
        />

        {/* Content */}
        <div className="relative z-10 max-w-2xl mx-auto px-4 pt-12 pb-52 sm:pt-16 sm:pb-60 text-center">

          {/* Rotating quote */}
          <RotatingQuote />

          {/* Gold ornament */}
          <div className="flex items-center justify-center gap-4 my-5">
            <div className="h-px flex-1 max-w-[80px] bg-gradient-to-r from-transparent to-yellow-500/60" />
            <span className="text-yellow-500 text-xl font-arabic leading-none">&#10022;</span>
            <div className="h-px flex-1 max-w-[80px] bg-gradient-to-l from-transparent to-yellow-500/60" />
          </div>

          {/* Title */}
          <h1 className="font-display text-4xl sm:text-5xl text-white tracking-wide leading-tight mb-1">
            {hero.heading || brand.siteName}
          </h1>
          {brand.arabicName && <p className="font-arabic text-yellow-300 text-2xl mb-4" lang="ar">{brand.arabicName}</p>}
          {hero.subheading && (
            <p className="text-white/60 text-sm sm:text-base font-body max-w-md mx-auto leading-relaxed mb-8">
              {hero.subheading}
            </p>
          )}

          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2 max-w-md mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search the library…"
                className="w-full pl-10 pr-4 py-3 rounded-xl text-sm font-body
                           bg-white/10 border border-white/20 text-white
                           placeholder-white/30 backdrop-blur-md
                           focus:outline-none focus:border-yellow-400/60
                           focus:ring-2 focus:ring-yellow-400/20 transition-all"
              />
            </div>
            <button
              type="submit"
              className="btn-gold py-3 px-5 text-xs whitespace-nowrap"
            >
              Search
            </button>
          </form>

          {/* Stats — plain text, no symbols that render as emoji */}
          <div className="flex items-center justify-center gap-10 mt-8">
            {[
              { label: 'BOOKS',       value: counts ? counts.books.toLocaleString() : '—' },
              { label: 'SCHOLARS',    value: counts ? String(counts.scholars) : '—' },
              { label: 'FREE ACCESS', value: 'Open' },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="font-display text-yellow-400 text-2xl leading-none">{value}</p>
                <p className="text-white/40 text-[10px] font-body tracking-[0.18em] mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Hard bottom edge — no gradient bleed into content */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-yellow-500/80 to-transparent" />
      </section>

      {/* Gold rule */}
      <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />

      {/* ╔══════════════════════════════════════════════════════════════╗
          ║  CONTENT — white/parchment background, clearly separated    ║
          ╚══════════════════════════════════════════════════════════════╝ */}
      <div className="bg-parchment">
        <div className="max-w-6xl mx-auto px-4 py-12 space-y-14">

          {/* Most Read */}
          <section>
            <SectionHeader title="Most Read" arabic="الأكثر قراءة" href="/books" />
            {loading ? <SkeletonCards count={6} /> : mostRead.length === 0 ? (
              <p className="text-ink-400 text-sm font-body py-8 text-center">No books yet.</p>
            ) : (
              <div className={ROW}>
                {mostRead.map((book) => <BookCard key={book.id} book={book} className={ROW_ITEM} />)}
              </div>
            )}
          </section>

          {/* Ornament divider */}
          <div className="divider-ornament text-xl">&#10022;</div>

          {/* Recently Added */}
          <section>
            <SectionHeader title="Recently Added" arabic="أحدث الإضافات" href="/books" />
            {loading ? <SkeletonCards count={6} /> : recent.length === 0 ? (
              <p className="text-ink-400 text-sm font-body py-8 text-center">No books yet.</p>
            ) : (
              <div className={ROW}>
                {recent.map((book) => <BookCard key={book.id} book={book} className={ROW_ITEM} />)}
              </div>
            )}
          </section>

          {/* Scholars */}
          <section>
            <SectionHeader title="Browse Scholars" arabic="العلماء" href="/scholars" />
            {loading ? <SkeletonCards count={6} h="h-40" /> : scholars.length === 0 ? (
              <p className="text-ink-400 text-sm font-body py-8 text-center">No scholars yet.</p>
            ) : (
              <div className={ROW}>
                {scholars.map((s) => <div key={s.id} className={ROW_ITEM}><ScholarCard scholar={s} /></div>)}
              </div>
            )}
          </section>

          {/* Events */}
          {!loading && events.length > 0 && (
            <section>
              <div className="divider-ornament text-xl mb-8">&#10022;</div>
              <SectionHeader title="Upcoming Events" arabic="الفعاليات القادمة" href="/" />
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
                {events.map((event: any) => (
                  <div key={event.id} className="card p-5 flex gap-4 items-start">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-100 to-gold-200 flex flex-col items-center justify-center flex-shrink-0 border border-gold-300">
                      <span className="font-display text-gold-800 text-lg leading-none">
                        {format(new Date(event.date), 'd')}
                      </span>
                      <span className="text-[9px] font-body text-gold-700 uppercase tracking-widest">
                        {format(new Date(event.date), 'MMM')}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-ink-900 text-sm leading-snug mb-1">{event.title}</h3>
                      {event.description && (
                        <p className="text-xs text-ink-500 font-body line-clamp-2">{event.description}</p>
                      )}
                      <p className="text-[11px] text-gold-600 mt-1.5 font-body">
                        {format(new Date(event.date), 'EEEE, MMMM d')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Dignitaries */}
          <section>
            <div className="divider-ornament text-xl mb-8">&#10022;</div>
            <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
              {DIGNITARIES.map((d) => (
                <figure key={d.name} className="card overflow-hidden flex flex-col">
                  <div className="aspect-[4/5] overflow-hidden bg-ink-100">
                    <img
                      src={d.image}
                      alt={`${d.honorific} ${d.name}`}
                      loading="lazy"
                      style={{ objectPosition: d.position }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="p-5 text-center flex-1 flex flex-col">
                    <p className="text-[11px] font-display tracking-[0.2em] text-gold-600 uppercase">{d.honorific}</p>
                    <h3 className="font-display text-ink-900 text-lg leading-snug mt-1">{d.name}</h3>
                    <div className="h-px w-12 bg-gold-400/70 mx-auto my-3" />
                    {d.lines.map((line) => (
                      <p key={line} className="text-sm text-ink-600 font-body leading-relaxed">{line}</p>
                    ))}
                    {d.period && (
                      <p className="text-xs text-gold-700 font-body mt-3 italic">{d.period}</p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>

          {/* CTA banner */}
          <section>
            <div
              className="relative rounded-2xl overflow-hidden p-8 sm:p-10 text-center"
              style={{ background: 'linear-gradient(135deg, #14532d 0%, #0a1628 60%, #0a1a1a 100%)' }}
            >
              <div
                className="absolute inset-0 opacity-10"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23d4900f' fill-opacity='0.6'%3E%3Cpolygon points='30,2 34,20 52,14 40,28 56,38 37,36 34,54 26,38 8,44 18,30 4,20 22,22'/%3E%3C/g%3E%3C/svg%3E")`,
                }}
              />
              <div className="relative">
                <p className="font-arabic text-yellow-400 text-2xl mb-2">اقْرَأْ بِاسْمِ رَبِّكَ</p>
                <h2 className="font-display text-white text-xl sm:text-2xl mb-3 tracking-wide">
                  Read in the Name of Your Lord
                </h2>
                <p className="text-white/50 text-sm font-body mb-6 max-w-sm mx-auto">
                  Explore our growing collection of scholarly works. Free to read, free to learn.
                </p>
                <Link href="/books" className="btn-gold">
                  <img src="/icons/favicon-96x96.png" alt="" className="w-4 h-4" /> Explore the Library
                </Link>
              </div>
            </div>
          </section>

        </div>
      </div>

      {/* Twinkle keyframe */}
      <style jsx global>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0.25; transform: scale(0.9); }
          50%       { opacity: 1;    transform: scale(1.5); }
        }
      `}</style>
    </div>
  );
}
