import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Shield, ShieldCheck } from 'lucide-react';

export interface AdminProfile {
  id: number;
  username: string;
  email: string;
  role: string;
  must_change_password: number;
  two_factor_enabled?: number;
  last_login_at?: string | null;
}

export function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-rose-500' };
  if (score <= 3) return { score, label: 'Moderate', color: 'bg-amber-500' };
  return { score, label: 'Strong', color: 'bg-emerald-500' };
}

export function AdminAuthGate({
  requiresInitialSetup,
  onAuthenticated,
  onGoHome,
}: {
  requiresInitialSetup: boolean;
  onAuthenticated: (token: string, admin: AdminProfile) => void;
  onGoHome: () => void;
}) {
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (requiresInitialSetup) {
      if (password.length < 8) {
        setError('Admin password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = requiresInitialSetup ? '/api/admin/setup' : '/api/admin/login';
      const payload = requiresInitialSetup
        ? { username: username.trim(), email: email.trim(), password }
        : { identifier: identifier.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
      } else {
        onAuthenticated(data.token, data.admin);
      }
    } catch {
      setError('Could not connect to the Admin authentication server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Website
          </button>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Admin Only · Separate Auth
          </span>
        </div>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            {requiresInitialSetup ? <ShieldCheck className="w-6 h-6" /> : <Shield className="w-6 h-6" />}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            {requiresInitialSetup ? 'Initial Super Admin Setup' : 'Admin Panel Sign In'}
          </h1>
          <p className="text-xs text-slate-400">
            {requiresInitialSetup
              ? 'One-time secure setup to claim the Super Admin account with a strong password. Public signup is permanently closed afterward.'
              : 'Sign in with your Admin User ID / Email and Password. Google Login is strictly disabled for Admin access.'}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-950/60 border border-rose-700 rounded-xl text-xs text-rose-200">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {requiresInitialSetup ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Admin User ID / Username *</label>
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., abhishek_admin"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Email *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Admin User ID or Email *</label>
              <input
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter Admin User ID or Email"
                autoComplete="username"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Password *</label>
            <div className="relative">
              <input
                required
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete={requiresInitialSetup ? 'new-password' : 'current-password'}
                className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {requiresInitialSetup && password.length > 0 && (
              <div className="mt-2 space-y-1">
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${strength.color}`}
                    style={{ width: `${Math.min(100, (strength.score / 5) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">Password strength: {strength.label}</p>
              </div>
            )}
          </div>

          {requiresInitialSetup && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm Password *</label>
              <input
                required
                type={showPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-500 disabled:opacity-60 transition-colors"
          >
            <Lock className="w-4 h-4" />
            {busy
              ? 'Verifying...'
              : requiresInitialSetup
                ? 'Create Super Admin Account'
                : 'Sign In to Admin Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}
