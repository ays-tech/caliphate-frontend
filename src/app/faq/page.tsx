'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ChevronDown, BookOpen, GraduationCap, Upload, User, Shield } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

type QA = { q: string; a: React.ReactNode; text: string };
type Section = { id: string; title: string; arabic: string; icon: any; adminOnly?: boolean; items: QA[] };

// `text` repeats the answer as plain words so the search box can match it
const qa = (q: string, text: string, a?: React.ReactNode): QA => ({ q, text, a: a ?? text });

const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="text-gold-700 hover:text-gold-900 underline underline-offset-2">{children}</Link>
);

const SECTIONS: Section[] = [
  {
    id: 'readers', title: 'Reading the library', arabic: 'القراءة', icon: BookOpen,
    items: [
      qa('Is the library free?',
        'Yes. Every published book, audio and video lecture is free to read, listen to and download.'),
      qa('Do I need an account to read?',
        'No. Anyone can browse and read. An account is only needed to apply as a scholar or to upload books.'),
      qa('What languages and formats are there?',
        'Works are in Arabic, English, Hausa and Fulfulde, as books (PDF, EPUB or images), audio lectures and video lectures. Use the filters on the Books page to narrow them down.',
        <>Works are in Arabic, English, Hausa and Fulfulde, as books (PDF, EPUB or images), audio lectures and video lectures. Use the filters on the <L href="/books">Books</L> page to narrow them down.</>),
      qa('How do I find a book?',
        'Search by title on the Books page; search understands Arabic spelling variations. You can also open a scholar from the Scholars page to see all of their works.',
        <>Search by title on the <L href="/books">Books</L> page; search understands Arabic spelling variations. You can also open a scholar from the <L href="/scholars">Scholars</L> page to see all of their works.</>),
      qa('Can I get notified about new books?',
        'Yes. Allow notifications when the site asks, or install it as an app on your phone, and you will be told whenever a new book is published.'),
    ],
  },
  {
    id: 'becoming', title: 'Becoming a scholar', arabic: 'أن تصبح عالمًا', icon: GraduationCap,
    items: [
      qa('What is a scholar account?',
        'A scholar account is linked to a public scholar profile. It comes with a scholar dashboard for managing that profile and uploading books, audio and video to the library.'),
      qa('How do I become a scholar?',
        'There are two ways. Create an account and apply from the Become a Scholar page with your name, a short biography and a photo, and an admin reviews it. Or an admin can promote your existing account directly. Either way you get the same dashboard.',
        <>There are two ways:
          <ol className="list-decimal pl-5 mt-2 space-y-1">
            <li><L href="/auth/register">Create an account</L>, then apply from the <L href="/scholar">Become a Scholar</L> page with your name, a short biography and a photo. An admin reviews it.</li>
            <li>An admin promotes your existing account directly; ask through the <L href="/contact">Contact</L> page.</li>
          </ol>
          <p className="mt-2">Either way you get the same scholar dashboard.</p></>),
      qa('How long does an application take?',
        'An admin reviews each application by hand. Check the Become a Scholar page for its status: pending, approved or rejected.'),
      qa('My application was rejected. What now?',
        'The page shows the admin\'s note explaining why. Update your details and apply again from the same page.'),
      qa('My works are already in the library. Can I manage them?',
        'Yes. Many historical works were added without an account. An admin can link your account to that existing scholar profile, and you then manage it and its books. Contact us to ask.',
        <>Yes. Many works were added without an account. An admin can link your account to that existing scholar profile, and you then manage it and its books. <L href="/contact">Contact us</L> to ask.</>),
      qa('Does becoming a scholar change my login?',
        'No. You keep the same email and password. The dashboard appears in your menu the next time a page loads, without signing out.'),
    ],
  },
  {
    id: 'uploading', title: 'Uploading and approval', arabic: 'الرفع والمراجعة', icon: Upload,
    items: [
      qa('How do I upload a book?',
        'Open your Scholar Dashboard and press Upload Book. Add a title, format, language, an optional cover and the first file. The book is saved as a draft on your profile.',
        <>Open your <L href="/scholar/dashboard">Scholar Dashboard</L> and press <strong>Upload Book</strong>. Add a title, format, language, an optional cover and the first file. The book is saved as a <strong>draft</strong> on your profile.</>),
      qa('Does my book go live straight away?',
        'No. Every book is reviewed by an admin first. The steps are: Draft, you can edit and add volumes; Submit, it becomes pending and is locked while an admin reviews it; Approved, it is public; or Rejected, you see the admin\'s note.',
        <>No. Every book is reviewed by an admin first:
          <ol className="list-decimal pl-5 mt-2 space-y-1">
            <li><strong>Draft</strong>: only you and admins can see it. Edit it and add volumes.</li>
            <li><strong>Submit</strong>: it becomes <strong>Pending</strong> and is locked while an admin reviews it.</li>
            <li><strong>Approved</strong>: it is public and readers are notified. Or <strong>Rejected</strong>: you see the admin&apos;s note.</li>
          </ol></>),
      qa('What file types and sizes are allowed?',
        'Books: PDF, EPUB or images. Audio: MP3, WAV or M4A. Video: MP4, WEBM or MOV. Each file can be up to 500 MB. Covers can be JPEG, PNG or WEBP up to 5 MB.'),
      qa('My book has several volumes or parts. How do I add them?',
        'Upload the first part with the book, then use Add volume on the book in your dashboard for each further part. Volumes can be added while the book is a draft or rejected.',
        <>Upload the first part with the book, then use <strong>Add volume</strong> on the book in your dashboard for each further part. Volumes can be added while the book is a draft or rejected.</>),
      qa('My book was rejected. Can I fix it?',
        'Yes. The admin\'s note appears under the book as Admin feedback. Press Edit or Add volume to make changes; the book goes back to draft and the note stays visible. Then press Resubmit.',
        <>Yes. The admin&apos;s note appears under the book as <strong>Admin feedback</strong>. Press <strong>Edit</strong> or <strong>Add volume</strong> to make changes; the book goes back to draft and the note stays visible. Then press <strong>Resubmit</strong>.</>),
      qa('Can I change a book after it is submitted or published?',
        'Not yourself. A pending book is locked during review, and a published book can only be changed by an admin. Contact us if a published book needs a correction.',
        <>Not yourself. A pending book is locked during review, and a published book can only be changed by an admin. <L href="/contact">Contact us</L> if a published book needs a correction.</>),
      qa('Can I upload books by other scholars?',
        'No. Scholars upload only to their own profile. To suggest a work by another scholar, contact us.',
        <>No. Scholars upload only to their own profile. To suggest a work by another scholar, <L href="/contact">contact us</L>.</>),
      qa('Can I edit my scholar profile?',
        'Yes. Press Edit on the profile card in your dashboard to change your name, biography and photo at any time.',
        <>Yes. Press <strong>Edit</strong> on the profile card in your dashboard to change your name, biography and photo at any time.</>),
    ],
  },
  {
    id: 'account', title: 'Your account', arabic: 'حسابك', icon: User,
    items: [
      qa('How do I change my password?',
        'Sign in, open the menu under your name and choose Account & password, or go to the Account page. Enter your current password and a new one; you will then be asked to sign in again.',
        <>Sign in, open the menu under your name and choose <strong>Account &amp; password</strong>, or go to the <L href="/account">Account</L> page. Enter your current password and a new one; you will then be asked to sign in again.</>),
      qa('I forgot my password. What can I do?',
        'There is no self-service reset yet. Contact us and an admin will help you get back in.',
        <>There is no self-service reset yet. <L href="/contact">Contact us</L> and an admin will help you get back in.</>),
      qa('What happens if my scholar access is removed?',
        'Your account becomes a normal reader account. Your profile and published books stay in the library, but you can no longer upload or change books.'),
      qa('Who do I contact for help?',
        'Use the Contact page for anything not covered here.',
        <>Use the <L href="/contact">Contact</L> page for anything not covered here.</>),
    ],
  },
  {
    id: 'admins', title: 'For admins', arabic: 'للمشرفين', icon: Shield, adminOnly: true,
    items: [
      qa('How do I promote a user to scholar?',
        'Admin, Users, Make scholar. Choose New profile, which is named after the user, or Approve their application if they applied, or Link existing profile to hand them a profile that has no account. From Admin, Scholars, a profile with no account also has Link user.',
        <>Go to <L href="/admin/users">Admin → Users</L> and press <strong>Make scholar</strong>. Choose <strong>New profile</strong> (or <strong>Approve their application</strong> if they applied), or <strong>Link existing profile</strong> to hand them a profile that has no account. On <L href="/admin/scholars">Admin → Scholars</L>, a profile with no account also has <strong>Link user</strong>.</>),
      qa('How do I remove scholar access?',
        'Admin, Users, Revoke scholar. The account becomes a normal user; the profile and its books stay in the library with no account linked.',
        <><L href="/admin/users">Admin → Users</L> → <strong>Revoke scholar</strong>. The account becomes a normal user; the profile and its books stay in the library with no account linked.</>),
      qa('How do I review submitted books?',
        'Admin, Moderation, Pending. Approve publishes the book and notifies subscribers. Reject sends it back; add a note so the scholar knows what to fix.',
        <><L href="/admin/moderation">Admin → Moderation</L> → <strong>Pending</strong>. Approve publishes the book and notifies subscribers. Reject sends it back; add a note so the scholar knows what to fix.</>),
      qa('Who can do what?',
        'All admins can promote and revoke scholars, review applications and books, and manage scholar profiles and events. Only the super admin approves or promotes admins, deletes users and deletes scholar profiles.'),
    ],
  },
];

export default function FaqPage() {
  const { isAdmin } = useAuth();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SECTIONS
      .filter(s => !s.adminOnly || isAdmin)
      .map(s => ({
        ...s,
        items: q ? s.items.filter(i => i.q.toLowerCase().includes(q) || i.text.toLowerCase().includes(q)) : s.items,
      }))
      .filter(s => s.items.length > 0);
  }, [query, isAdmin]);

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden text-white px-4 py-14 sm:py-20 text-center"
        style={{ background: 'linear-gradient(180deg, #060f1e 0%, #0a1a2e 60%, #0d2010 100%)' }}>
        <div className="relative max-w-2xl mx-auto">
          <p className="font-arabic text-yellow-300 text-3xl mb-3" lang="ar">الأسئلة الشائعة</p>
          <h1 className="font-display text-3xl sm:text-4xl text-white tracking-wide mb-4">Frequently Asked Questions</h1>
          <p className="text-white/70 font-body text-sm sm:text-base leading-relaxed">
            How to read the library, become a scholar, and get your works published.
          </p>
          <div className="mt-6 relative max-w-md mx-auto">
            <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search questions…" aria-label="Search questions"
              className="w-full rounded-xl bg-white text-ink-900 pl-9 pr-3 py-3 text-sm font-body outline-none focus:ring-2 focus:ring-gold-400" />
          </div>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        {/* Jump links */}
        {!query && (
          <nav aria-label="FAQ sections" className="flex flex-wrap gap-2 mb-8">
            {visible.map(s => (
              <a key={s.id} href={`#${s.id}`}
                className="flex items-center gap-1.5 text-xs font-body px-3 py-2 rounded-full bg-white border border-ink-200 text-ink-600 hover:border-gold-300 hover:text-gold-700 transition-colors">
                <s.icon className="w-3.5 h-3.5" /> {s.title}
              </a>
            ))}
          </nav>
        )}

        {visible.length === 0 && (
          <p className="text-center text-ink-500 font-body text-sm py-12">
            No questions match “{query}”. <L href="/contact">Ask us directly</L>.
          </p>
        )}

        <div className="space-y-10">
          {visible.map(s => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-gold-400 to-gold-700 flex items-center justify-center">
                  <s.icon className="w-4 h-4 text-white" />
                </span>
                <div>
                  <h2 className="font-display text-ink-900 text-base tracking-wide leading-none">{s.title}</h2>
                  <p className="font-arabic text-gold-600 text-sm leading-none mt-1" lang="ar">{s.arabic}</p>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-ink-200 shadow-card divide-y divide-ink-100 overflow-hidden">
                {s.items.map(item => {
                  const key = `${s.id}:${item.q}`;
                  const isOpen = open === key || !!query.trim();
                  return (
                    <div key={key}>
                      <button onClick={() => setOpen(open === key ? null : key)} aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-3 text-left px-4 sm:px-5 py-4 hover:bg-ink-50 transition-colors">
                        <span className="font-body font-medium text-ink-800 text-sm">{item.q}</span>
                        <ChevronDown className={`w-4 h-4 text-ink-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-4 -mt-1 text-sm text-ink-600 font-body leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 text-center p-6 rounded-2xl bg-ink-50 border border-ink-100">
          <p className="font-display text-ink-900 text-sm tracking-wide mb-1">Still have a question?</p>
          <p className="text-ink-500 font-body text-sm mb-4">We are happy to help.</p>
          <Link href="/contact" className="btn-gold text-xs inline-flex">Contact us</Link>
        </div>
      </div>
    </div>
  );
}
