import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  Crown,
  ExternalLink,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdSlot, EmailSupportBar } from '../components/layout/NavbarAndFooter';
import { CategorySquareCard, OfficialSquareCard, ToolSquareCard } from '../components/ui/SquareCard';
import { SmartSearchBar } from '../components/ui/SmartSearchBar';
import type { OfficialItem } from '../types/app';

const HOMEPAGE_FAQS = [
  {
    q: 'Are PDF and Image tools free and safe for personal documents?',
    a: 'Yes. Core PDF and Image utilities run directly in your browser memory without permanently saving your files on any remote server.',
  },
  {
    q: 'How does the Manual UPI Premium Membership activation work?',
    a: 'Select a Monthly or Yearly plan, pay using your preferred UPI app (Google Pay, PhonePe, Paytm, BHIM, Amazon Pay) or QR code, enter your UTR number and screenshot, and submit. An authorized Admin verifies receipt and activates your plan.',
  },
  {
    q: 'Are the Government Schemes, Jobs, and Scholarship links official?',
    a: 'Yes. Every scheme, recruitment portal, and scholarship links directly to verified official .gov.in, .nic.in, or institutional portals with the source and last verified date clearly displayed.',
  },
  {
    q: 'Does the AI Creator support Hindi and English?',
    a: 'Yes. You can ask questions, draft applications, translate text, generate YouTube scripts, or get step-by-step study notes in Hindi, English, and major Indian languages.',
  },
];

export function HomePage() {
  const {
    categories,
    tools,
    officialItems,
    navigate,
    setAiAssistantOpen,
    language,
    settings,
    showToast,
    firebaseUser,
    requireLogin,
    signInWithGoogle,
  } = useApp();

  const [toolTab, setToolTab] = useState<'popular' | 'trending' | 'recent' | 'free' | 'premium'>('popular');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [selectedOfficial, setSelectedOfficial] = useState<OfficialItem | null>(null);

  const filteredSpotlightTools = useMemo(() => {
    if (toolTab === 'popular') return tools.filter((t) => t.is_popular === 1).slice(0, 8);
    if (toolTab === 'trending') return tools.filter((t) => t.is_trending === 1).slice(0, 8);
    if (toolTab === 'recent') return tools.filter((t) => t.is_recent === 1).slice(0, 8);
    if (toolTab === 'free') return tools.filter((t) => t.is_premium === 0).slice(0, 8);
    return tools.filter((t) => t.is_premium === 1).slice(0, 8);
  }, [tools, toolTab]);

  const popularCalcs = useMemo(() => tools.filter((t) => t.category_slug === 'calculators').slice(0, 8), [tools]);
  const ytTools = useMemo(() => tools.filter((t) => t.category_slug === 'youtube-tools').slice(0, 4), [tools]);
  const schemesAndJobs = useMemo(
    () => officialItems.filter((i) => i.item_type === 'scheme' || i.item_type === 'job' || i.item_type === 'notification').slice(0, 8),
    [officialItems]
  );
  const scholarships = useMemo(
    () => officialItems.filter((i) => i.item_type === 'scholarship').slice(0, 4),
    [officialItems]
  );

  const submitNewsletter = async () => {
    if (!newsletterEmail.trim()) return;
    setNewsletterBusy(true);
    try {
      const resp = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'Could not subscribe.', 'error');
      } else {
        setNewsletterEmail('');
        showToast(data.message || 'Subscribed successfully!', 'success');
      }
    } finally {
      setNewsletterBusy(false);
    }
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    if (!requireLogin('Newsletter & Official Updates', () => void submitNewsletter())) return;
    void submitNewsletter();
  };

  const openOfficialDetails = (item: OfficialItem) => {
    if (!requireLogin(item.title, () => setSelectedOfficial(item))) return;
    setSelectedOfficial(item);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      <AdSlot slotKey="ad_slot_header" label="Header Advertisement Placement" />

      {/* 1. Hero Section with Smart Search Bar */}
      <section className="bg-gradient-to-br from-blue-50/85 via-white to-violet-50/75 border border-blue-200/70 rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
          <p className="text-xs sm:text-sm font-bold text-indigo-700">
            {language === 'hi'
              ? 'भारत और विश्व के लिए 10 मुख्य श्रेणियां · 100+ वर्किंग डिजिटल टूल्स'
              : '10 Main Categories · Working PDF, AI, Calculator, Resume & Official Portals'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 leading-tight [text-wrap:balance]">
            {language === 'hi' ? (
              <>
                आपके सभी डिजिटल टूल्स एक ही जगह —{' '}
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-rose-600 bg-clip-text text-transparent">
                  तेज़, स्मार्ट और सुरक्षित।
                </span>
              </>
            ) : (
              <>
                All Your Digital Tools in One Place —{' '}
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-rose-600 bg-clip-text text-transparent">
                  Free, Fast &amp; Smart.
                </span>
              </>
            )}
          </h1>
          <p className="text-base text-slate-700 max-w-2xl leading-relaxed">
            Process PDFs and images right in your browser, generate clean step-by-step answers with our All-Rounder AI Creator, run accurate Indian tax and EMI calculators, build ATS resumes, and access verified .gov.in schemes, jobs, and scholarships.
          </p>

          <div className="pt-1">
            <SmartSearchBar />
          </div>

          {!firebaseUser && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-indigo-50 via-blue-50 to-sky-50 border border-indigo-200 rounded-xl">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-indigo-950">
                <Lock className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  <strong>Login Required:</strong> Sign in with Google to unlock and use all {tools.length}+ smart tools.
                </span>
              </div>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Login with Google
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('/all-tools')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl hover:from-blue-700 hover:to-indigo-700 shadow-sm shadow-blue-200 transition-all"
            >
              Explore All Tools
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/tool/ai-creator')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-violet-900 bg-violet-50 border border-violet-200 rounded-xl hover:bg-violet-100 transition-colors"
            >
              <Bot className="w-4 h-4 text-violet-600" />
              Open AI Creator
            </button>
            <button
              type="button"
              onClick={() => navigate('/premium')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-amber-900 bg-amber-50 border border-amber-300 rounded-xl hover:bg-amber-100 transition-colors"
            >
              <Crown className="w-4 h-4 text-amber-600" />
              Premium UPI Plans
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-full min-h-[280px] rounded-2xl overflow-hidden border border-indigo-200/80 bg-slate-100 shadow-sm">
            <img
              src="/src/assets/images/hero_smart_tools_workspace_1797250326665.jpg"
              alt="All-in-One Smart Tools modern digital productivity workspace"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-indigo-950/50 to-transparent p-5 text-white">
              <p className="font-display text-base font-bold text-amber-300">Browser-First Privacy &amp; Verified Portals</p>
              <p className="text-xs text-slate-100 mt-1">
                {tools.length}+ active digital tools across {categories.length} categories · Hindi &amp; English ready
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. All 10 Main Categories (Square Cards) */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
              All 10 Main Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Every category opens its dedicated square-card hub with working tools and verified official links.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/all-tools')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View All {tools.length} Tools
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <CategorySquareCard
              key={cat.slug}
              category={cat}
              toolCount={tools.filter((t) => t.category_slug === cat.slug).length}
            />
          ))}
        </div>
      </section>

      {/* 3. Popular, Trending, Recently Added, Free & Premium Tools Tabs */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
              Featured Tools Directory
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Switch between Popular, Trending, Recently Added, Free, and Premium tools.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-200 rounded-xl">
            {(
              [
                ['popular', 'Popular Tools', 'bg-blue-600 text-white shadow-xs'],
                ['trending', 'Trending', 'bg-rose-600 text-white shadow-xs'],
                ['recent', 'Recently Added', 'bg-violet-600 text-white shadow-xs'],
                ['free', 'Free Tools', 'bg-emerald-600 text-white shadow-xs'],
                ['premium', 'Premium Tools', 'bg-amber-600 text-white shadow-xs'],
              ] as const
            ).map(([key, label, activeClass]) => (
              <button
                key={key}
                type="button"
                onClick={() => setToolTab(key)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  toolTab === key ? activeClass : 'text-slate-700 hover:text-slate-950 hover:bg-white/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredSpotlightTools.map((tool) => (
            <ToolSquareCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <AdSlot slotKey="ad_slot_homepage" label="Homepage Advertisement Placement" />

      {/* 4. All-Rounder AI Assistant Banner */}
      <section className="bg-gradient-to-r from-indigo-950 via-blue-900 to-teal-900 text-white rounded-3xl p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-lg shadow-indigo-950/15">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-bold text-amber-300">All-Rounder AI Creator · Hindi &amp; English</p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            Need step-by-step help with study, applications, coding, or travel?
          </h2>
          <p className="text-sm text-sky-100 leading-relaxed max-w-2xl">
            Ask our All-Rounder AI Assistant for clear, well-structured answers with practical examples, precautions, voice input, and document analysis — available right from the floating chat button on every page.
          </p>
        </div>
        <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
          <button
            type="button"
            onClick={() => setAiAssistantOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-indigo-950 bg-amber-300 rounded-xl hover:bg-amber-200 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-indigo-700" />
            Launch AI Assistant
          </button>
          <button
            type="button"
            onClick={() => navigate('/tool/ai-creator')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/15 border border-white/30 rounded-xl hover:bg-white/25 transition-colors"
          >
            Full AI Workspace
          </button>
        </div>
      </section>

      {/* 5. Verified Government Schemes & Latest Job Updates */}
      <section className="bg-gradient-to-br from-amber-50/55 via-white to-cyan-50/50 border border-amber-200/70 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold text-amber-700">Official .gov.in &amp; .nic.in Portals</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 mt-0.5">
              Verified Government Schemes &amp; Recruitment Portals
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Every listing links directly to official .gov.in / .nic.in portals with source and verification date.
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <button type="button" onClick={() => navigate('/category/govt-schemes')} className="text-amber-700 hover:underline">
              All Govt Schemes
            </button>
            <button type="button" onClick={() => navigate('/category/jobs-career')} className="text-cyan-700 hover:underline">
              All Jobs &amp; Exams
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {schemesAndJobs.map((item) => (
            <OfficialSquareCard key={item.id} item={item} onSelect={openOfficialDetails} />
          ))}
        </div>
      </section>

      {/* 6. Scholarship & Education Updates */}
      <section className="bg-gradient-to-br from-teal-50/60 via-white to-emerald-50/50 border border-teal-200/70 rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 rounded-2xl overflow-hidden border border-teal-200 bg-white flex flex-col">
          <img
            src="/src/assets/images/education_scholar_desk_1797250328028.jpg"
            alt="Education and scholarship study workspace"
            referrerPolicy="no-referrer"
            className="w-full h-48 object-cover"
          />
          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-teal-700">Students &amp; Exam Prep</p>
              <h2 className="font-display text-xl font-extrabold text-slate-950 mt-0.5">
                Education &amp; Scholarships Hub
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Generate AI chapter notes, interactive MCQ mock tests, revision flashcards, and apply through official NSP &amp; Bihar Post Matric portals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/category/education')}
              className="mt-4 w-full px-4 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-xl hover:bg-teal-700 transition-colors"
            >
              Open Education Hub
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {scholarships.map((item) => (
            <OfficialSquareCard key={item.id} item={item} onSelect={openOfficialDetails} />
          ))}
        </div>
      </section>

      {/* 7. Popular Calculators */}
      <section className="bg-gradient-to-br from-emerald-50/55 via-white to-teal-50/40 border border-emerald-200/70 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold text-emerald-700">Finance, Tax &amp; Daily Math</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 mt-0.5">
              Popular Financial &amp; Daily Calculators
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Exact EMI, SIP, GST, Indian Income Tax, Age, BMI, and Unit conversions with step breakdowns.
            </p>
          </div>
          <button type="button" onClick={() => navigate('/category/calculators')} className="text-sm font-semibold text-emerald-700 hover:underline">
            All 27+ Calculators
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {popularCalcs.map((tool) => (
            <ToolSquareCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      {/* 8. Featured YouTube Creator Tools */}
      <section className="bg-gradient-to-br from-rose-50/55 via-white to-orange-50/40 border border-rose-200/70 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold text-red-700">Creator Growth Studio</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 mt-0.5">
              Featured YouTube Creator Tools
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Titles, SEO descriptions, Shorts scripts, upload checklists, and monetization estimators.
            </p>
          </div>
          <button type="button" onClick={() => navigate('/category/youtube-tools')} className="text-sm font-semibold text-red-700 hover:underline">
            Open YouTube Hub
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {ytTools.map((tool) => (
            <ToolSquareCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      {/* 9. Why Choose All-in-One Smart Tools */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-gradient-to-br from-blue-50 via-white to-sky-50/50 border border-blue-200 rounded-2xl p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-sky-600 text-white flex items-center justify-center shadow-sm">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-bold text-blue-950">Fast Browser-First Processing</h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            PDF merging, splitting, image resizing, passport photos, and financial calculators run directly in your browser with instant downloads.
          </p>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 via-white to-teal-50/50 border border-emerald-200 rounded-2xl p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-bold text-emerald-950">Verified Official Sources Only</h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            Government schemes, job recruitment boards, and scholarships link straight to verified .gov.in and .nic.in portals without invented deadlines.
          </p>
        </div>
        <div className="bg-gradient-to-br from-amber-50 via-white to-orange-50/50 border border-amber-200 rounded-2xl p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-bold text-amber-950">Transparent Manual UPI Plans</h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            No hidden auto-debit subscriptions. Pay via Google Pay, PhonePe, Paytm, BHIM, or QR code with Admin-verified activation.
          </p>
        </div>
      </section>

      {/* 10. FAQ + Newsletter + Email Support */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-2xl font-extrabold text-slate-950 mb-4">Frequently Asked Questions</h2>
          {HOMEPAGE_FAQS.map((item, idx) => (
            <div
              key={item.q}
              className={`border rounded-xl overflow-hidden transition-colors ${
                openFaq === idx
                  ? 'bg-indigo-50/40 border-indigo-200'
                  : 'bg-white border-slate-200 hover:border-indigo-200'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left font-semibold text-sm text-slate-900"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-indigo-600 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-sm text-slate-700 leading-relaxed border-t border-indigo-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-gradient-to-br from-blue-50/85 via-white to-indigo-50/75 border border-blue-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </span>
              <h3 className="font-display text-lg font-bold text-slate-900">Get Official Updates &amp; New Tools</h3>
            </div>
            <p className="text-sm text-slate-700">
              Subscribe to receive verified scholarship notices, new tool releases, and productivity guides.
            </p>
            <form onSubmit={handleNewsletter} className="flex gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={newsletterBusy}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-colors disabled:opacity-50"
              >
                Subscribe
              </button>
            </form>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Direct Help Desk</p>
            <EmailSupportBar />
            <p className="text-xs text-slate-500">
              Need help with a tool, broken link, or UPI payment? Email{' '}
              <span className="font-mono">{settings.support_email || 'krkumod449@gmail.com'}</span>.
            </p>
          </div>
        </div>
      </section>

      {/* Official Scheme/Job Detail Modal */}
      {selectedOfficial && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-blue-700">
                  {selectedOfficial.category} · {selectedOfficial.state_region}
                </p>
                <h3 className="font-display text-xl font-extrabold text-slate-950 mt-1">
                  {selectedOfficial.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1">{selectedOfficial.department}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOfficial(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <p>{selectedOfficial.overview}</p>
              {selectedOfficial.eligibility && (
                <div>
                  <h4 className="font-bold text-slate-900">Eligibility Criteria</h4>
                  <p className="mt-1">{selectedOfficial.eligibility}</p>
                </div>
              )}
              {selectedOfficial.benefits && (
                <div>
                  <h4 className="font-bold text-slate-900">Key Benefits</h4>
                  <p className="mt-1">{selectedOfficial.benefits}</p>
                </div>
              )}
              {selectedOfficial.documents_required && (
                <div>
                  <h4 className="font-bold text-slate-900">Required Documents</h4>
                  <p className="mt-1">{selectedOfficial.documents_required}</p>
                </div>
              )}
              {selectedOfficial.application_process && (
                <div>
                  <h4 className="font-bold text-slate-900">Application Process</h4>
                  <p className="mt-1 whitespace-pre-line">{selectedOfficial.application_process}</p>
                </div>
              )}
              {selectedOfficial.last_date && (
                <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Schedule / Last Date: {selectedOfficial.last_date}
                </p>
              )}
              <p className="text-xs text-slate-500 font-mono">
                Official Source: {selectedOfficial.source_name} · Last Verified: {selectedOfficial.last_verified_date}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-2">
              <a
                href={selectedOfficial.apply_url || selectedOfficial.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Apply Online (Official Website)
                <ExternalLink className="w-4 h-4" />
              </a>
              {selectedOfficial.status_check_url && (
                <a
                  href={selectedOfficial.status_check_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  Check Status
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  const title = selectedOfficial.title;
                  setSelectedOfficial(null);
                  navigate(`/contact?tab=broken_link&ref=${encodeURIComponent(title)}`);
                }}
                className="px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg ml-auto"
              >
                Report Broken Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
