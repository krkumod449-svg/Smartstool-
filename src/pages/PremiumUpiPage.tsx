import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  LogIn,
  QrCode,
  ShieldCheck,
  Smartphone,
  Upload,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmailSupportBar, PageBackBar } from '../components/layout/NavbarAndFooter';

const UPI_APPS = [
  { id: 'Google Pay', label: 'Google Pay (GPay)', scheme: 'tez://upi/pay' },
  { id: 'PhonePe', label: 'PhonePe', scheme: 'phonepe://pay' },
  { id: 'Paytm', label: 'Paytm', scheme: 'paytmmp://pay' },
  { id: 'BHIM UPI', label: 'BHIM UPI', scheme: 'upi://pay' },
  { id: 'Amazon Pay UPI', label: 'Amazon Pay UPI', scheme: 'upi://pay' },
  { id: 'Any UPI App', label: 'Any UPI App', scheme: 'upi://pay' },
];

export function PremiumUpiPage() {
  const {
    plans,
    settings,
    firebaseUser,
    backendUser,
    userPlan,
    userPayments,
    signInWithGoogle,
    refreshUserData,
    navigate,
    showToast,
  } = useApp();

  const paidPlans = useMemo(() => plans.filter((p) => p.price_inr > 0), [plans]);
  const [selectedPlanId, setSelectedPlanId] = useState<number>(0);
  const [upiAppUsed, setUpiAppUsed] = useState('Google Pay');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [generatedQr, setGeneratedQr] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (paidPlans.length > 0 && !paidPlans.some((p) => p.id === selectedPlanId)) {
      setSelectedPlanId(paidPlans[0].id);
    }
  }, [paidPlans, selectedPlanId]);

  const selectedPlan = useMemo(
    () => paidPlans.find((p) => p.id === selectedPlanId) || paidPlans[0] || null,
    [paidPlans, selectedPlanId]
  );

  const upiId = settings.upi_id || 'abhishekkumar@upi';
  const payeeName = settings.upi_payee_name || 'All-in-One Smart Tools';
  const customAdminQr = settings.upi_qr_data_url || '';

  const upiQuery = useMemo(() => {
    if (!selectedPlan) return '';
    const params = new URLSearchParams({
      pa: upiId,
      pn: payeeName,
      am: String(selectedPlan.price_inr),
      cu: 'INR',
      tn: `${selectedPlan.name} - Smart Tools`,
    });
    return params.toString();
  }, [upiId, payeeName, selectedPlan]);

  const universalUpiUri = upiQuery ? `upi://pay?${upiQuery}` : '';

  useEffect(() => {
    if (customAdminQr || !universalUpiUri) {
      setGeneratedQr('');
      return;
    }
    let active = true;
    QRCode.toDataURL(universalUpiUri, { width: 240, margin: 2 })
      .then((url) => {
        if (active) setGeneratedQr(url);
      })
      .catch(() => {
        if (active) setGeneratedQr('');
      });
    return () => {
      active = false;
    };
  }, [customAdminQr, universalUpiUri]);

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      showToast(`Copied UPI ID: ${upiId}`, 'success');
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      showToast(upiId, 'info');
    }
  };

  const handleScreenshotChange = (file: File | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Please upload a PNG, JPG, or WebP screenshot.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (rawUrl.length <= 900_000) {
        setScreenshotDataUrl(rawUrl);
        setScreenshotName(file.name);
        return;
      }
      // Compress large screenshots safely via Canvas so upload stays lightweight
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        setScreenshotDataUrl(compressed);
        setScreenshotName(`${file.name} (optimized)`);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      showToast('Please sign in with Google first to submit your payment proof.', 'error');
      return;
    }
    if (!selectedPlan) return;
    if (utrNumber.trim().length < 6) {
      showToast('Enter a valid 6–64 character UTR / Transaction Reference Number.', 'error');
      return;
    }

    setSubmitting(true);
    setSubmitResult(null);
    try {
      const res = await fetch('/api/user/payment-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: firebaseUser.uid,
          planId: selectedPlan.id,
          upiAppUsed,
          utrNumber: utrNumber.trim(),
          screenshotDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitResult({ ok: false, message: data.error || 'Could not submit payment request.' });
        showToast(data.error || 'Submission failed.', 'error');
      } else {
        setSubmitResult({
          ok: true,
          message:
            'Your payment proof has been submitted and marked Pending Admin Verification. Premium access unlocks strictly after Admin verifies your UTR/screenshot and approves the request.',
        });
        setUtrNumber('');
        setScreenshotDataUrl('');
        setScreenshotName('');
        showToast('Payment request submitted for Admin verification.', 'success');
        await refreshUserData();
      }
    } catch {
      setSubmitResult({ ok: false, message: 'Network error while submitting payment proof.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: 'Premium Membership (Manual UPI)' }]} />

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
            Zero Gateway Fees · Direct Manual UPI Payment + Admin Verification
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
            Free vs Premium Membership Plans
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Pay directly using any Indian UPI app (Google Pay, PhonePe, Paytm, BHIM UPI, Amazon Pay UPI) or scan the QR
            code. Submit your UTR number and payment screenshot for manual Admin verification. Subscriptions are
            activated only after Admin approves the payment.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 min-w-[260px]">
          <p className="text-xs font-semibold text-slate-500">Your Current Plan</p>
          <p className="mt-1 font-display text-lg font-extrabold text-slate-900">
            {backendUser?.subscription_plan_name || userPlan?.name || 'Free Plan'}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            Status:{' '}
            <span className="font-semibold capitalize text-slate-900">
              {backendUser?.subscription_status || 'free'}
            </span>
            {backendUser?.subscription_expires_at && backendUser.subscription_status === 'active'
              ? ` · Valid till ${backendUser.subscription_expires_at.slice(0, 10)}`
              : ''}
          </p>
        </div>
      </section>

      {/* Square-Card Plan Grid */}
      <section>
        <h2 className="font-display text-xl font-extrabold text-slate-950 mb-4">Compare Plans</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan) => {
            const isSelected = selectedPlan?.id === plan.id;
            const isFree = plan.price_inr === 0;
            let features: string[] = [];
            try {
              features = JSON.parse(plan.features_json || '[]');
            } catch {
              features = [];
            }

            return (
              <div
                key={plan.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-100 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {plan.billing_cycle}
                    </span>
                    {plan.premium_tools_access === 1 && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Crown className="w-3.5 h-3.5" />
                        Premium
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-extrabold text-slate-950">{plan.name}</h3>
                  <p className="mt-2 font-display text-3xl font-extrabold text-slate-950 tabular-nums">
                    {isFree ? '₹0' : `₹${plan.price_inr}`}
                    <span className="text-xs font-medium text-slate-500 ml-1">
                      {isFree ? '/ forever' : `/ ${plan.duration_days} days`}
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-slate-600">{plan.description}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                    <p className="tabular-nums">· AI Requests: {plan.ai_daily_limit}/day</p>
                    <p className="tabular-nums">· PDF & Image Tasks: {plan.pdf_daily_limit}/day</p>
                    <p className="tabular-nums">· Max File Size: {plan.max_file_size_mb} MB</p>
                    <p>· Ad Experience: {plan.ad_free === 1 ? '100% Ad-Free' : 'Standard Ads'}</p>
                    {features.slice(0, 4).map((f) => (
                      <p key={f} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </p>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  {isFree ? (
                    <button
                      type="button"
                      onClick={() => navigate('/all-tools')}
                      className="w-full py-2.5 text-xs font-bold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                    >
                      Use Free Tools
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`w-full py-2.5 text-xs font-bold rounded-xl transition-colors ${
                        isSelected
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isSelected ? 'Selected for UPI Payment' : `Select ${plan.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Manual UPI Checkout + Proof Submission */}
      {selectedPlan && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Step 1: Scan QR or Open UPI App */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Step 1 · Pay via UPI</p>
              <h2 className="mt-1 font-display text-xl font-extrabold text-slate-950">
                Pay ₹{selectedPlan.price_inr} for {selectedPlan.name}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {settings.upi_instructions ||
                  'Scan the QR code or tap your preferred UPI app below, complete the transfer, then enter your 12-digit UTR/Transaction ID in Step 2.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="w-48 h-48 bg-white border border-slate-200 rounded-xl p-2 flex items-center justify-center shrink-0">
                {customAdminQr || generatedQr ? (
                  <img
                    src={customAdminQr || generatedQr}
                    alt={`UPI QR Code for ${payeeName}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center text-slate-400">
                    <QrCode className="w-12 h-12 mx-auto" />
                    <p className="text-xs mt-1">Generating UPI QR...</p>
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2.5 text-sm w-full">
                <div>
                  <p className="text-xs text-slate-500">Payee Name</p>
                  <p className="font-bold text-slate-900">{payeeName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Official UPI ID</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <code className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 break-all">
                      {upiId}
                    </code>
                    <button
                      type="button"
                      onClick={copyUpiId}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 shrink-0"
                    >
                      {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Exact Amount to Pay</p>
                  <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                    ₹{selectedPlan.price_inr} INR
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-2.5">
                <Smartphone className="w-4 h-4 text-blue-600" />
                Open UPI App Directly (Mobile)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {UPI_APPS.map((app) => (
                  <a
                    key={app.id}
                    href={`${app.scheme}?${upiQuery}`}
                    onClick={() => setUpiAppUsed(app.id)}
                    className="flex items-center justify-between gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
                  >
                    <span className="truncate">{app.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                On desktop/laptop, scan the QR code above using any UPI app on your phone.
              </p>
            </div>
          </div>

          {/* Step 2: Submit UTR + Screenshot */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Step 2 · Submit Payment Proof
              </p>
              <h2 className="mt-1 font-display text-xl font-extrabold text-slate-950">
                Enter UTR & Upload Payment Screenshot
              </h2>
            </div>

            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p>
                <strong>Manual Verification Policy:</strong> Submitting this form marks your request as{' '}
                <strong>Pending Admin Verification</strong>. Premium access does NOT unlock automatically — our Admin
                verifies your UTR against the UPI statement and approves your membership.
              </p>
            </div>

            {!firebaseUser ? (
              <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
                <p className="text-sm font-semibold text-slate-800">
                  Sign in with Google to submit your UPI payment proof and link it to your account.
                </p>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Continue with Google
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitPayment} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Selected Plan</label>
                    <select
                      value={selectedPlan.id}
                      onChange={(e) => setSelectedPlanId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      {paidPlans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ₹{p.price_inr} ({p.duration_days} days)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">UPI App Used</label>
                    <select
                      value={upiAppUsed}
                      onChange={(e) => setUpiAppUsed(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      {UPI_APPS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UTR Number / UPI Transaction Reference ID *
                  </label>
                  <input
                    required
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g., 412895630124 or T260412..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Screenshot (PNG/JPG/WebP, recommended)
                  </label>
                  <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>{screenshotName || 'Click to upload UPI payment screenshot'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleScreenshotChange(e.target.files?.[0] || null)}
                    />
                  </label>
                  {screenshotDataUrl && (
                    <div className="mt-2 flex items-center gap-3">
                      <img
                        src={screenshotDataUrl}
                        alt="Uploaded payment proof preview"
                        className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setScreenshotDataUrl('');
                          setScreenshotName('');
                        }}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Remove screenshot
                      </button>
                    </div>
                  )}
                </div>

                {submitResult && (
                  <div
                    className={`p-3.5 rounded-xl text-xs border flex items-start gap-2 ${
                      submitResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {submitResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <p>{submitResult.message}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Submitting Payment Request...' : 'Submit Payment Proof for Admin Verification'}
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* User's Submitted UPI Payment History */}
      {firebaseUser && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-slate-950">Your UPI Payment Requests</h2>
            <button
              type="button"
              onClick={() => navigate('/page/refund-policy')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Read Refund Policy
            </button>
          </div>
          {userPayments.length === 0 ? (
            <p className="text-sm text-slate-500">No UPI payment requests submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Plan</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">UPI App</th>
                    <th className="py-2 pr-3">UTR Number</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Admin Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userPayments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-2.5 pr-3 tabular-nums">{pay.created_at.slice(0, 10)}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">{pay.plan_name}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-bold">₹{pay.amount_inr}</td>
                      <td className="py-2.5 pr-3">{pay.upi_app_used}</td>
                      <td className="py-2.5 pr-3 font-mono">{pay.utr_number}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            pay.status === 'approved'
                              ? 'text-emerald-700'
                              : pay.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {pay.status === 'approved' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : pay.status === 'rejected' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {pay.status === 'pending'
                            ? 'Pending Admin Verification'
                            : pay.status === 'approved'
                              ? 'Approved'
                              : 'Rejected'}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-600">{pay.admin_note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <EmailSupportBar />
    </div>
  );
}
