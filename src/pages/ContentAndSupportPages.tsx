import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, FileText, Map, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdSlot, EmailSupportBar, PageBackBar } from '../components/layout/NavbarAndFooter';
import type { PageContent } from '../types/app';

const LEGAL_SLUGS = [
  { slug: 'about', label: 'About Us' },
  { slug: 'privacy-policy', label: 'Privacy Policy' },
  { slug: 'terms', label: 'Terms & Conditions' },
  { slug: 'disclaimer', label: 'Disclaimer' },
  { slug: 'copyright-policy', label: 'Copyright Policy' },
  { slug: 'cookie-policy', label: 'Cookie Policy' },
  { slug: 'refund-policy', label: 'Refund Policy' },
  { slug: 'help-center', label: 'Help Center' },
  { slug: 'faq', label: 'Frequently Asked Questions' },
  { slug: 'affiliate-disclosure', label: 'Affiliate Disclosure' },
];

export function DynamicInfoPage({ slug }: { slug: string }) {
  const { navigate } = useApp();
  const [page, setPage] = useState<PageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    fetch(`/api/pages/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          return null;
        }
        return (await res.json()) as PageContent;
      })
      .then((data) => setPage(data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: page?.title || slug }]} />

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-sm text-slate-500">
          Loading page content...
        </div>
      ) : notFound || !page ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-extrabold text-slate-950">Page Not Found</h1>
          <p className="text-sm text-slate-600">The requested information page could not be found.</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-4 py-2 text-xs font-bold text-white bg-blue-600 rounded-xl"
          >
            Go Home
          </button>
        </div>
      ) : (
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-5">
          <div className="border-b border-slate-200 pb-4">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">{page.title}</h1>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Last Updated: {page.updated_at ? page.updated_at.slice(0, 10) : 'Today'}
            </p>
          </div>
          <div className="space-y-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {page.content}
          </div>
        </article>
      )}

      <AdSlot slotKey="ad_slot_incontent" label="Information Page Ad Placement" />
      <EmailSupportBar />

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Other Policy & Help Pages</p>
        <div className="flex flex-wrap gap-2">
          {LEGAL_SLUGS.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => navigate(`/page/${item.slug}`)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                item.slug === slug
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactSupportPage({
  initialType = 'contact',
}: {
  initialType?: 'contact' | 'feedback' | 'tool_problem' | 'broken_link' | 'privacy_request';
}) {
  const { firebaseUser, showToast, route } = useApp();
  const [type, setType] = useState(initialType);
  const [name, setName] = useState(firebaseUser?.displayName || '');
  const [email, setEmail] = useState(firebaseUser?.email || '');
  const [subject, setSubject] = useState('');
  const [toolOrUrl, setToolOrUrl] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const refParam = params.get('ref');
    const validTabs = ['contact', 'feedback', 'tool_problem', 'broken_link', 'privacy_request'] as const;
    if (tabParam && (validTabs as readonly string[]).includes(tabParam)) {
      setType(tabParam as (typeof validTabs)[number]);
    } else {
      setType(initialType);
    }
    if (refParam) {
      setToolOrUrl(refParam);
    }
  }, [initialType, route]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setDone(false);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, name, email, subject, toolOrUrl, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not submit request.', 'error');
      } else {
        setDone(true);
        setSubject('');
        setToolOrUrl('');
        setMessage('');
        showToast('Submitted successfully to our Admin Support inbox.', 'success');
      }
    } catch {
      showToast('Network error. You can also use Email Support below.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: 'Contact & Support' }]} />

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
            Contact Us, Feedback & Problem Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Send a message directly to the Admin team, report a broken government link, flag a tool issue, or email
            support directly.
          </p>
        </div>

        <EmailSupportBar />

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['contact', 'Contact Us'],
              ['feedback', 'Share Feedback'],
              ['tool_problem', 'Report a Problem'],
              ['broken_link', 'Report Broken Link'],
              ['privacy_request', 'Privacy / Data Request'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setType(k)}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-colors ${
                type === k
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {done && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Your submission was received and logged for Admin review. Thank you!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief topic"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tool Name or Broken URL (optional)
              </label>
              <input
                value={toolOrUrl}
                onChange={(e) => setToolOrUrl(e.target.value)}
                placeholder="e.g., PDF Merge or https://..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message / Details *</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your question, feedback, or issue clearly..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Submit Message'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function BlogPage({ slug }: { slug?: string }) {
  const { blogPosts, navigate } = useApp();

  if (slug) {
    const post = blogPosts.find((p) => p.slug === slug);
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <PageBackBar
          crumbs={[
            { label: 'Home', path: '/' },
            { label: 'Blog & Guides', path: '/blog' },
            { label: post?.title || 'Article' },
          ]}
          fallbackPath="/blog"
        />
        {!post ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-600">Article not found.</p>
          </div>
        ) : (
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-5">
            <div className="border-b border-slate-200 pb-4">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                {post.category} · {post.created_at.slice(0, 10)} · By {post.author_name}
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-950">{post.title}</h1>
              {post.excerpt && <p className="mt-2 text-sm text-slate-600">{post.excerpt}</p>}
            </div>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{post.content}</div>
          </article>
        )}
        <AdSlot slotKey="ad_slot_incontent" label="Article Ad Placement" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: 'Blog & Digital Guides' }]} />
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 flex items-center gap-2">
          <BookOpen className="w-7 h-7 text-blue-600" />
          Guides, Schemes & Digital Tips
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Practical guides on Indian government schemes, ATS resumes, PDF workflows, calculators, and AI productivity.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {blogPosts.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => navigate(`/blog/${post.slug}`)}
            className="text-left bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-4"
          >
            <div>
              <p className="text-xs font-bold text-blue-600">
                {post.category} · {post.created_at.slice(0, 10)}
              </p>
              <h2 className="mt-2 font-display text-lg font-extrabold text-slate-950">{post.title}</h2>
              <p className="mt-2 text-xs text-slate-600 line-clamp-3">{post.excerpt}</p>
            </div>
            <p className="text-xs font-bold text-slate-900">Read Guide →</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export function SitemapPage() {
  const { categories, tools, blogPosts, navigate } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: 'HTML Sitemap' }]} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 flex items-center gap-2">
            <Map className="w-7 h-7 text-blue-600" />
            Complete Website Sitemap
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse every category, tool, guide, and policy page on All-in-One Smart Tools.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 text-xs font-bold bg-slate-900 text-white rounded-xl hover:bg-slate-800"
          >
            XML Sitemap
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 text-xs font-bold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-100"
          >
            robots.txt
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="font-display text-base font-extrabold text-slate-950">Core Pages</h2>
          {[
            ['/', 'Homepage'],
            ['/all-tools', 'All Smart Tools'],
            ['/search', 'Smart Search'],
            ['/premium', 'Premium Membership (Manual UPI)'],
            ['/dashboard', 'User Dashboard'],
            ['/blog', 'Blog & Guides'],
            ['/contact', 'Contact & Support'],
          ].map(([path, label]) => (
            <button
              key={path}
              type="button"
              onClick={() => navigate(path)}
              className="block text-xs font-semibold text-blue-600 hover:underline py-0.5"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="font-display text-base font-extrabold text-slate-950">10 Main Categories</h2>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => navigate(`/category/${cat.slug}`)}
              className="block text-xs font-semibold text-blue-600 hover:underline py-0.5"
            >
              {cat.name} ({cat.hindi_name})
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="font-display text-base font-extrabold text-slate-950 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-slate-600" />
            Policies & Help Center
          </h2>
          {LEGAL_SLUGS.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => navigate(`/page/${p.slug}`)}
              className="block text-xs font-semibold text-blue-600 hover:underline py-0.5"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-extrabold text-slate-950">All Tools Directory ({tools.length})</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
          {tools.map((t) => (
            <button
              key={t.slug}
              type="button"
              onClick={() => navigate(`/tool/${t.slug}`)}
              className="text-left text-xs text-slate-700 hover:text-blue-600 hover:underline truncate py-1"
            >
              · {t.name}
            </button>
          ))}
        </div>
      </div>

      {blogPosts.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <h2 className="font-display text-lg font-extrabold text-slate-950">Published Articles</h2>
          {blogPosts.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => navigate(`/blog/${b.slug}`)}
              className="block text-xs font-semibold text-blue-600 hover:underline py-0.5"
            >
              {b.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
