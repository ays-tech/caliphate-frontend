'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Palette, Share2, Home, Megaphone, Upload, Trash2, ArrowUp, ArrowDown, Plus, Save, Loader2, RotateCcw,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { settingsApi, getErrorMessage } from '@/lib/api';
import { DEFAULT_SETTINGS, SOCIAL_LABELS, withDefaults, type SiteSettings, type SocialKey } from '@/lib/settings';
import SocialIcon from '@/components/SocialIcon';

type Tab = 'brand' | 'contact' | 'home' | 'announcement';
const TABS: { id: Tab; label: string; icon: typeof Palette }[] = [
  { id: 'brand',        label: 'Branding',         icon: Palette },
  { id: 'contact',      label: 'Contact & social', icon: Share2 },
  { id: 'home',         label: 'Home page',        icon: Home },
  { id: 'announcement', label: 'Announcement',     icon: Megaphone },
];

const SOCIAL_PLACEHOLDERS: Record<SocialKey, string> = {
  facebook: 'https://facebook.com/yourpage', x: 'https://x.com/yourhandle', instagram: 'https://instagram.com/yourhandle',
  youtube: 'https://youtube.com/@yourchannel', tiktok: 'https://tiktok.com/@yourhandle', telegram: 'https://t.me/yourchannel',
  whatsappChannel: 'https://whatsapp.com/channel/…',
};

// Focal point of a hero photo: which part stays visible when it is cropped
const POSITIONS = [
  { value: '50% 50%', label: 'Centre' },
  { value: '50% 20%', label: 'Top' },
  { value: '50% 80%', label: 'Bottom' },
  { value: '25% 50%', label: 'Left' },
  { value: '75% 50%', label: 'Right' },
];

const TONES = [
  { value: 'gold',  label: 'Gold',  cls: 'bg-gold-500 text-ink-950' },
  { value: 'green', label: 'Green', cls: 'bg-emerald-700 text-white' },
  { value: 'red',   label: 'Red',   cls: 'bg-red-700 text-white' },
  { value: 'dark',  label: 'Dark',  cls: 'bg-ink-800 text-ivory' },
] as const;

const Label = ({ children, hint }: { children: React.ReactNode; hint?: string }) => (
  <label className="block mb-1.5">
    <span className="font-display text-ink-600 text-[10px] tracking-widest uppercase">{children}</span>
    {hint && <span className="block text-[11px] text-ink-400 font-body normal-case tracking-normal mt-0.5">{hint}</span>}
  </label>
);

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="card p-5 space-y-4">
    <h2 className="font-display text-ink-900 text-sm tracking-wide">{title}</h2>
    {children}
  </section>
);

// ISO date ⇄ <input type="datetime-local"> value (local time)
const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function ImageField({
  label, hint, kind, value, fallback, onChange, aspect = 'aspect-square', fit = 'object-contain',
}: {
  label: string; hint: string; kind: 'logo' | 'favicon' | 'share';
  value: string | null; fallback: string; onChange: (url: string | null) => void;
  aspect?: string; fit?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const { data } = await settingsApi.upload(kind, file);
      onChange(data.url);
      toast.success('Uploaded. Click Save to publish it.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed'));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <Label hint={hint}>{label}</Label>
      <div className="flex items-center gap-4">
        <div className={`${aspect} w-28 flex-shrink-0 rounded-lg border border-ink-200 bg-ink-950/90 overflow-hidden flex items-center justify-center`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value || fallback} alt="" className={`w-full h-full ${fit}`} />
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                 onChange={(e) => pick(e.target.files?.[0])} />
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="btn-gold text-xs py-2 px-3">
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} {value ? 'Replace' : 'Upload'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="btn-ghost text-xs py-2 px-3">
              <RotateCcw className="w-3.5 h-3.5" /> Use default
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SiteSettingsPage() {
  const { isSuperAdmin, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>('brand');
  const [saved, setSaved] = useState<SiteSettings | null>(null);
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [addingSlide, setAddingSlide] = useState(false);
  const slideInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    settingsApi.get()
      .then(({ data }) => { const s = withDefaults(data.data); setSaved(s); setForm(s); })
      .catch((err) => toast.error(getErrorMessage(err, 'Could not load settings')));
  }, []);

  const dirty = !!saved && JSON.stringify(saved) !== JSON.stringify(form);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const set = <S extends keyof SiteSettings>(section: S, patch: Partial<SiteSettings[S]>) =>
    setForm((f) => ({ ...f, [section]: { ...f[section], ...patch } }));

  const slides = form.hero.slides;
  const setSlides = (next: SiteSettings['hero']['slides']) => set('hero', { slides: next });
  const moveSlide = (i: number, d: -1 | 1) => {
    const next = [...slides];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setSlides(next);
  };

  const addSlide = async (file?: File) => {
    if (!file) return;
    setAddingSlide(true);
    try {
      const { data } = await settingsApi.upload('hero', file);
      setSlides([...slides, { url: data.url, credit: '', position: '50% 50%' }]);
      toast.success('Photo added. Click Save to publish it.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed'));
    } finally {
      setAddingSlide(false);
      if (slideInput.current) slideInput.current.value = '';
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await settingsApi.update(form);
      const s = withDefaults(data.data);
      setSaved(s); setForm(s);
      toast.success('Saved. The live site updates within a minute.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return null;
  if (!isSuperAdmin) {
    return <p className="card p-6 text-sm font-body text-ink-600">Only the super admin can change site settings.</p>;
  }
  if (!saved) {
    return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gold-600" /></div>;
  }

  const a = form.announcement;
  const tone = TONES.find((t) => t.value === a.tone) || TONES[0];

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <div>
        <p className="font-arabic text-gold-600 text-lg">إعدادات الموقع</p>
        <h1 className="font-display text-ink-900 text-xl tracking-wide">Site settings</h1>
        <p className="text-sm font-body text-ink-500 mt-1">Changes go live on the website within about a minute of saving.</p>
      </div>

      {/* Tabs: scroll sideways on phones */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-ink-200">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setTab(id)}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-body whitespace-nowrap border-b-2 -mb-px transition-colors ${
                    tab === id ? 'border-gold-600 text-ink-900 font-semibold' : 'border-transparent text-ink-500 hover:text-ink-800'}`}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'brand' && (
        <div className="space-y-6">
          <Card title="Name">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label hint="Used in page titles, the footer and search results">Site name</Label>
                <input className="input-islamic" value={form.brand.siteName} maxLength={60}
                       onChange={(e) => set('brand', { siteName: e.target.value })} />
              </div>
              <div>
                <Label hint="Shown in the navigation bar, in capitals">Short name</Label>
                <input className="input-islamic" value={form.brand.shortName} maxLength={24}
                       onChange={(e) => set('brand', { shortName: e.target.value })} />
              </div>
              <div>
                <Label hint="Shown under the name in the navbar, footer and home page">Arabic name</Label>
                <input className="input-islamic font-arabic text-lg" dir="rtl" lang="ar" value={form.brand.arabicName} maxLength={60}
                       onChange={(e) => set('brand', { arabicName: e.target.value })} />
              </div>
              <div>
                <Label hint="Follows the name in the home page title, e.g. “Name – Tagline”">Tagline</Label>
                <input className="input-islamic" value={form.brand.tagline} maxLength={120}
                       onChange={(e) => set('brand', { tagline: e.target.value })} />
              </div>
            </div>
          </Card>

          <Card title="Images">
            <div className="grid gap-6 lg:grid-cols-2">
              <ImageField kind="logo" label="Logo" value={form.brand.logoUrl} fallback="/icons/web-app-manifest-192x192.png"
                          hint="Square works best, PNG with a transparent background. Shown in the navbar and footer."
                          onChange={(url) => set('brand', { logoUrl: url })} />
              <ImageField kind="favicon" label="Browser icon (favicon)" value={form.brand.faviconUrl} fallback="/icons/favicon-96x96.png"
                          hint="Square image, at least 512×512. It is cropped to a square."
                          onChange={(url) => set('brand', { faviconUrl: url })} />
            </div>
            <ImageField kind="share" label="Link preview image" value={form.brand.shareImageUrl} fallback="/og-image.jpg"
                        aspect="aspect-[1200/630]" fit="object-cover"
                        hint="Shown when someone shares the site on WhatsApp, Facebook or X. Cropped to 1200×630; keep text away from the edges. Books and scholars still use their own cover or photo."
                        onChange={(url) => set('brand', { shareImageUrl: url })} />
          </Card>
        </div>
      )}

      {tab === 'contact' && (
        <div className="space-y-6">
          <Card title="Contact details">
            <p className="text-xs font-body text-ink-500 -mt-2">Shown on the Contact page and in the footer. Leave a field empty to hide it.</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Email</Label>
                <input type="email" className="input-islamic" placeholder="info@caliphatemakhtaba.com" value={form.contact.email}
                       onChange={(e) => set('contact', { email: e.target.value.trim() })} />
              </div>
              <div>
                <Label>Phone</Label>
                <input type="tel" className="input-islamic" placeholder="+234 801 234 5678" value={form.contact.phone}
                       onChange={(e) => set('contact', { phone: e.target.value })} />
              </div>
              <div>
                <Label hint="Country code and number, digits only, e.g. 2348012345678">WhatsApp number</Label>
                <input inputMode="numeric" className="input-islamic" placeholder="2348012345678" value={form.contact.whatsapp}
                       onChange={(e) => set('contact', { whatsapp: e.target.value.replace(/\D/g, '') })} />
              </div>
              <div className="sm:col-span-2">
                <Label>Address</Label>
                <textarea rows={2} className="input-islamic resize-none" placeholder="Street, city, state" value={form.contact.address}
                          maxLength={300} onChange={(e) => set('contact', { address: e.target.value })} />
              </div>
            </div>
          </Card>

          <Card title="Social media">
            <p className="text-xs font-body text-ink-500 -mt-2">Paste the full link to each profile. Empty ones are hidden. They also help Google link your profiles to the site.</p>
            <div className="space-y-3">
              {(Object.keys(SOCIAL_LABELS) as SocialKey[]).map((k) => (
                <div key={k} className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-ink-100 text-ink-600 flex items-center justify-center flex-shrink-0">
                    <SocialIcon name={k} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className="block text-[11px] font-body text-ink-500 mb-0.5">{SOCIAL_LABELS[k]}</span>
                    <input type="url" inputMode="url" className="input-islamic py-2" placeholder={SOCIAL_PLACEHOLDERS[k]}
                           value={form.social[k]} onChange={(e) => set('social', { [k]: e.target.value.trim() } as any)} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'home' && (
        <div className="space-y-6">
          <Card title="Hero text">
            <div>
              <Label>Heading</Label>
              <input className="input-islamic" value={form.hero.heading} maxLength={80}
                     onChange={(e) => set('hero', { heading: e.target.value })} />
            </div>
            <div>
              <Label hint="The Arabic name from Branding is shown between the heading and this text">Subtitle</Label>
              <textarea rows={3} className="input-islamic resize-none" value={form.hero.subheading} maxLength={300}
                        onChange={(e) => set('hero', { subheading: e.target.value })} />
            </div>
          </Card>

          <Card title={`Background photos (${slides.length}/10)`}>
            <p className="text-xs font-body text-ink-500 -mt-2">
              They crossfade in this order. Use wide landscape photos, at least 1920 px across; a dark overlay is added so the text stays readable.
            </p>
            <div>
              <Label>Seconds per photo</Label>
              <input type="number" min={3} max={60} className="input-islamic w-28" value={form.hero.intervalSeconds}
                     onChange={(e) => set('hero', { intervalSeconds: Number(e.target.value) || 8 })} />
            </div>
            <ul className="space-y-3">
              {slides.map((sl, i) => (
                <li key={`${i}-${sl.url}`} className="flex flex-col sm:flex-row gap-3 p-3 rounded-xl border border-ink-200 bg-white/60">
                  <div className="relative w-full sm:w-48 aspect-video rounded-lg overflow-hidden bg-ink-900 flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sl.url} alt="" className="w-full h-full object-cover" style={{ objectPosition: sl.position }} />
                    <span className="absolute top-1.5 left-1.5 text-[10px] font-display bg-black/60 text-white px-1.5 py-0.5 rounded">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0 grid gap-3">
                    <div>
                      <Label hint="Optional. Required by some photo licences, e.g. “Photo: Name, CC BY-SA 2.0”">Credit line</Label>
                      <input className="input-islamic py-2" value={sl.credit} maxLength={200}
                             onChange={(e) => setSlides(slides.map((x, j) => (j === i ? { ...x, credit: e.target.value } : x)))} />
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <div>
                        <Label>Keep in view</Label>
                        <select className="input-islamic py-2 w-36" value={POSITIONS.some((p) => p.value === sl.position) ? sl.position : 'custom'}
                                onChange={(e) => setSlides(slides.map((x, j) => (j === i ? { ...x, position: e.target.value } : x)))}>
                          {POSITIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                          {!POSITIONS.some((p) => p.value === sl.position) && <option value="custom" disabled>Custom ({sl.position})</option>}
                        </select>
                      </div>
                      <div className="flex gap-1 ml-auto">
                        <button type="button" disabled={i === 0} onClick={() => moveSlide(i, -1)} aria-label="Move up"
                                className="p-2 rounded-lg border border-ink-200 text-ink-600 disabled:opacity-30 hover:bg-ink-50"><ArrowUp className="w-4 h-4" /></button>
                        <button type="button" disabled={i === slides.length - 1} onClick={() => moveSlide(i, 1)} aria-label="Move down"
                                className="p-2 rounded-lg border border-ink-200 text-ink-600 disabled:opacity-30 hover:bg-ink-50"><ArrowDown className="w-4 h-4" /></button>
                        <button type="button" disabled={slides.length === 1} onClick={() => setSlides(slides.filter((_, j) => j !== i))} aria-label="Remove photo"
                                className="p-2 rounded-lg border border-red-200 text-red-600 disabled:opacity-30 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <input ref={slideInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                   onChange={(e) => addSlide(e.target.files?.[0])} />
            <button type="button" onClick={() => slideInput.current?.click()} disabled={addingSlide || slides.length >= 10}
                    className="btn-ghost text-xs py-2.5 px-4">
              {addingSlide ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add photo
            </button>
          </Card>
        </div>
      )}

      {tab === 'announcement' && (
        <Card title="Announcement banner">
          <p className="text-xs font-body text-ink-500 -mt-2">A strip across the top of every public page. Visitors can close it; a new message shows again.</p>
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={a.enabled}
                   onChange={(e) => set('announcement', { enabled: e.target.checked })} />
            <span className="text-sm font-body text-ink-800">Show the banner</span>
          </label>
          <div>
            <Label>Message</Label>
            <input className="input-islamic" placeholder="New: Ramadan lecture series, every Friday after Jumu'ah" value={a.text} maxLength={200}
                   onChange={(e) => set('announcement', { text: e.target.value })} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label hint="A page on this site (/books) or a full link (https://…). Optional.">Link</Label>
              <input className="input-islamic" placeholder="/books" value={a.linkUrl}
                     onChange={(e) => set('announcement', { linkUrl: e.target.value.trim() })} />
            </div>
            <div>
              <Label>Link text</Label>
              <input className="input-islamic" placeholder="Learn more" value={a.linkLabel} maxLength={40}
                     onChange={(e) => set('announcement', { linkLabel: e.target.value })} />
            </div>
            <div>
              <Label>Colour</Label>
              <select className="input-islamic" value={a.tone} onChange={(e) => set('announcement', { tone: e.target.value as any })}>
                {TONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <Label hint="Optional. The banner hides itself after this.">Ends</Label>
              <input type="datetime-local" className="input-islamic" value={toLocalInput(a.endsAt)}
                     onChange={(e) => set('announcement', { endsAt: e.target.value ? new Date(e.target.value).toISOString() : null })} />
            </div>
          </div>
          <div>
            <Label>Preview</Label>
            <div className={`${tone.cls} rounded-lg px-4 py-2 text-sm font-body text-center ${a.enabled ? '' : 'opacity-50'}`}>
              {a.text || 'Your message'}
              {a.linkUrl && <span className="ml-2 font-semibold underline underline-offset-2">{a.linkLabel || 'Learn more'}</span>}
            </div>
            {!a.enabled && <p className="text-[11px] text-ink-400 font-body mt-1">Switched off: not shown on the site.</p>}
          </div>
        </Card>
      )}

      {/* Save bar: stays on screen; sits above the phone bottom navigation */}
      <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-0 left-0 right-0 md:left-56 z-40 pointer-events-none">
        <div className="max-w-4xl mx-auto px-4 pb-3 md:pb-4 flex justify-end">
          <div className="pointer-events-auto flex items-center gap-3 bg-ink-950 text-ivory rounded-xl px-4 py-2.5 shadow-lg">
            <span className="text-xs font-body text-ink-300">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
            {dirty && (
              <button type="button" onClick={() => setForm(saved)} className="text-xs font-body text-ink-300 hover:text-ivory underline">Discard</button>
            )}
            <button type="button" onClick={save} disabled={!dirty || saving} className="btn-gold text-xs py-2 px-4 disabled:opacity-50">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
