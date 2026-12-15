import React from 'react';
import { ArrowLeft, Lock, LogIn, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function LoginRequiredModal() {
  const { loginPrompt, dismissLoginPrompt, signInWithGoogle, authBusy, authError } = useApp();
  if (!loginPrompt) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={dismissLoginPrompt}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 sm:p-7 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={dismissLoginPrompt}
            aria-label="Close login prompt"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Login Required · पहले लॉगिन करें
          </p>
          <h2 className="font-display text-xl font-extrabold text-slate-950">
            Sign in to open {loginPrompt.featureName}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            No tools or features open without signing in. Please login with your Google account to unlock{' '}
            <strong className="text-slate-900">{loginPrompt.featureName}</strong> and all 100+ Smart Tools.
          </p>
          <p className="text-xs text-slate-500">
            बिना Login के कोई भी टूल या फीचर नहीं खुलेगा। कृपया आगे बढ़ने के लिए Google से Login करें।
          </p>
        </div>

        {authError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{authError}</div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={authBusy}
            onClick={signInWithGoogle}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            {authBusy ? 'Signing in with Google...' : 'Continue with Google Login'}
          </button>
          <button
            type="button"
            onClick={dismissLoginPrompt}
            className="w-full py-2.5 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>
        </div>

        <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1 border-t border-slate-100">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          Instant Google sign-in · Saves your tools, resumes &amp; generated outputs safely.
        </p>
      </div>
    </div>
  );
}

export function LoginRequiredLockScreen({ featureLabel = 'Smart Tools & Features' }: { featureLabel?: string }) {
  const { signInWithGoogle, authBusy, authError, navigate } = useApp();

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-8 text-center space-y-5 shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Login Required · पहले लॉगिन करें</p>
          <h1 className="font-display text-2xl font-extrabold text-slate-950">Sign in to access {featureLabel}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            For security and personalized access, all tools, categories, AI Creator, calculators, and portals require
            Google Login before opening.
          </p>
          <p className="text-xs text-slate-500">
            बिना Login के कोई भी टूल या फीचर ऑन नहीं होगा। कृपया पहले Google से Login करें।
          </p>
        </div>

        {authError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{authError}</div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
          <button
            type="button"
            disabled={authBusy}
            onClick={signInWithGoogle}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            {authBusy ? 'Signing in...' : 'Sign in with Google'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-3 text-sm font-semibold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
