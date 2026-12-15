import React, { useMemo, useState } from 'react';
import type { ToolItem } from '../../types/app';

function formatINR(num: number): string {
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(num));
}

function numberToIndianWords(num: number): string {
  if (!Number.isFinite(num)) return 'Invalid number';
  if (num === 0) return 'Zero';
  const n = Math.floor(Math.abs(num));
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ` ${ones[x % 10]}` : ''}`;
  };
  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    return `${h ? `${ones[h]} Hundred${rem ? ' ' : ''}` : ''}${rem ? twoDigits(rem) : ''}`;
  };

  const crore = Math.floor(n / 10_000_000);
  const lakh = Math.floor((n % 10_000_000) / 100_000);
  const thousand = Math.floor((n % 100_000) / 1_000);
  const rest = n % 1_000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore) || threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));
  return `${num < 0 ? 'Minus ' : ''}${parts.join(' ').trim()}`;
}

export function CalculatorsWorkspace({ tool }: { tool: ToolItem }) {
  // Common financial inputs
  const [amount, setAmount] = useState(
    tool.slug === 'calc-home-loan' ? 3500000 : tool.slug === 'calc-car-loan' ? 800000 : tool.slug === 'calc-sip' ? 10000 : 500000
  );
  const [downPayment, setDownPayment] = useState(tool.slug === 'calc-car-loan' ? 150000 : 0);
  const [rate, setRate] = useState(
    tool.slug === 'calc-sip' ? 12 : tool.slug === 'calc-ppf' ? 7.1 : tool.slug === 'calc-epf' ? 8.25 : tool.slug === 'calc-fd' ? 7.0 : 9.0
  );
  const [years, setYears] = useState(tool.slug === 'calc-ppf' ? 15 : tool.slug === 'calc-home-loan' ? 20 : 10);
  const [compFreq, setCompFreq] = useState(4);
  const [monthlyWithdrawal, setMonthlyWithdrawal] = useState(12000);

  // GST & Tax & Salary
  const [gstRate, setGstRate] = useState(18);
  const [gstMode, setGstMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [annualIncome, setAnnualIncome] = useState(1200000);
  const [deductions80C, setDeductions80C] = useState(150000);

  // Age & Date
  const [dob, setDob] = useState('2000-01-15');
  const [dateEnd, setDateEnd] = useState(new Date().toISOString().slice(0, 10));

  // Percentage / P&L / Ratio / Average / Number
  const [valA, setValA] = useState(1000);
  const [valB, setValB] = useState(20);
  const [avgInput, setAvgInput] = useState('45, 62, 78, 84, 91');
  const [wordNum, setWordNum] = useState(1254300);

  // Unit Converter
  const [unitType, setUnitType] = useState<'length' | 'weight' | 'temp' | 'area' | 'volume' | 'speed'>('length');
  const [unitVal, setUnitVal] = useState(100);
  const [unitFrom, setUnitFrom] = useState('m');
  const [unitTo, setUnitTo] = useState('km');

  // BMI / BMR / Calorie
  const [weightKg, setWeightKg] = useState(68);
  const [heightCm, setHeightCm] = useState(172);
  const [ageYrs, setAgeYrs] = useState(26);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activity, setActivity] = useState(1.55);

  // Scientific Calculator
  const [sciExpr, setSciExpr] = useState('');
  const [sciResult, setSciResult] = useState('0');

  const evaluateScientific = (expr: string) => {
    try {
      const safe = expr
        .replace(/π/g, `(${Math.PI})`)
        .replace(/√\(/g, 'Math.sqrt(')
        .replace(/sin\(/g, 'Math.sin((Math.PI/180)*')
        .replace(/cos\(/g, 'Math.cos((Math.PI/180)*')
        .replace(/tan\(/g, 'Math.tan((Math.PI/180)*')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/ln\(/g, 'Math.log(')
        .replace(/\^/g, '**');
      if (!/^[0-9+\-*/().,\sMathsqrtincoaglPI*]+$/.test(safe)) {
        setSciResult('Invalid input');
        return;
      }
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${safe});`)();
      setSciResult(Number.isFinite(val) ? String(Number(val.toFixed(8))) : 'Error');
    } catch {
      setSciResult('Syntax Error');
    }
  };

  // Financial EMI / Loan computation
  const emiData = useMemo(() => {
    const P = Math.max(0, amount - downPayment);
    const r = rate / 12 / 100;
    const n = Math.max(1, years * 12);
    const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPay = emi * n;
    const totalInterest = totalPay - P;
    return { P, emi, totalPay, totalInterest, n };
  }, [amount, downPayment, rate, years]);

  // SIP computation
  const sipData = useMemo(() => {
    const m = Math.max(1, years * 12);
    const r = rate / 12 / 100;
    const invested = amount * m;
    const futureVal = r === 0 ? invested : amount * ((Math.pow(1 + r, m) - 1) / r) * (1 + r);
    return { invested, futureVal, gain: futureVal - invested };
  }, [amount, rate, years]);

  // Income Tax FY 2025-26 India comparison
  const taxData = useMemo(() => {
    // New Regime FY 2025-26 (Standard Deduction 75,000; 0-4L 0%, 4-8L 5%, 8-12L 10%, 12-16L 15%, 16-20L 20%, 20-24L 25%, >24L 30%; Rebate u/s 87A up to 12L taxable)
    const taxableNew = Math.max(0, annualIncome - 75000);
    let taxNew = 0;
    const newSlabs: Array<[number, number, number]> = [
      [0, 400000, 0],
      [400000, 800000, 0.05],
      [800000, 1200000, 0.1],
      [1200000, 1600000, 0.15],
      [1600000, 2000000, 0.2],
      [2000000, 2400000, 0.25],
      [2400000, Infinity, 0.3],
    ];
    for (const [lo, hi, pct] of newSlabs) {
      if (taxableNew > lo) taxNew += (Math.min(taxableNew, hi) - lo) * pct;
    }
    if (taxableNew <= 1200000) taxNew = 0;
    const newWithCess = taxNew * 1.04;

    // Old Regime (Std ded 50,000 + deductions; 0-2.5L 0%, 2.5-5L 5%, 5-10L 20%, >10L 30%)
    const taxableOld = Math.max(0, annualIncome - 50000 - deductions80C);
    let taxOld = 0;
    if (taxableOld > 250000) taxOld += Math.min(250000, taxableOld - 250000) * 0.05;
    if (taxableOld > 500000) taxOld += Math.min(500000, taxableOld - 500000) * 0.2;
    if (taxableOld > 1000000) taxOld += (taxableOld - 1000000) * 0.3;
    if (taxableOld <= 500000) taxOld = 0;
    const oldWithCess = taxOld * 1.04;

    return { taxableNew, newWithCess, taxableOld, oldWithCess };
  }, [annualIncome, deductions80C]);

  // Unit conversions
  const unitFactors: Record<string, Record<string, number>> = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, ft: 0.3048, in: 0.0254, mi: 1609.344 },
    weight: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.453592, oz: 0.0283495, ton: 1000 },
    area: { sqm: 1, sqkm: 1_000_000, sqft: 0.092903, acre: 4046.86, hectare: 10000 },
    volume: { l: 1, ml: 0.001, gal: 3.78541, cum: 1000 },
    speed: { kmph: 1, mps: 3.6, mph: 1.60934 },
  };

  const convertUnit = (): number => {
    if (unitType === 'temp') {
      if (unitFrom === unitTo) return unitVal;
      let c = unitVal;
      if (unitFrom === 'F') c = ((unitVal - 32) * 5) / 9;
      if (unitFrom === 'K') c = unitVal - 273.15;
      if (unitTo === 'F') return (c * 9) / 5 + 32;
      if (unitTo === 'K') return c + 273.15;
      return c;
    }
    const table = unitFactors[unitType];
    const f1 = table[unitFrom] || 1;
    const f2 = table[unitTo] || 1;
    return (unitVal * f1) / f2;
  };

  // Render specific calculator by slug
  const isEmiFamily = ['calc-emi', 'calc-home-loan', 'calc-personal-loan', 'calc-car-loan'].includes(tool.slug);
  if (isEmiFamily) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">{tool.name}</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Loan / Asset Amount (₹)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          {tool.slug === 'calc-car-loan' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Down Payment (₹)</label>
              <input type="number" value={downPayment} onChange={(e) => setDownPayment(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Interest Rate (%)</label>
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tenure (Years)</label>
              <input type="number" min={1} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <p className="text-xs font-semibold text-slate-500">Monthly EMI</p>
          <p className="font-mono tabular-nums text-3xl sm:text-4xl font-extrabold text-blue-600">{formatINR(emiData.emi)}</p>
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Principal</p>
              <p className="font-mono tabular-nums font-bold text-slate-900">{formatINR(emiData.P)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Interest</p>
              <p className="font-mono tabular-nums font-bold text-amber-700">{formatINR(emiData.totalInterest)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Payable</p>
              <p className="font-mono tabular-nums font-bold text-slate-900">{formatINR(emiData.totalPay)}</p>
            </div>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 p-3 rounded-lg">
            Formula: EMI = [P × r × (1+r)^n] / [(1+r)^n − 1], where monthly rate r = {(rate / 12).toFixed(3)}% over {emiData.n} monthly installments.
          </p>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-sip' || tool.slug === 'calc-rd' || tool.slug === 'calc-ppf' || tool.slug === 'calc-epf' || tool.slug === 'calc-retirement') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">{tool.name}</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Investment / Contribution (₹)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Annual Return (%)</label>
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Years)</label>
              <input type="number" min={1} max={50} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
          </div>
        </div>
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <p className="text-xs font-semibold text-slate-500">Projected Maturity Value</p>
          <p className="font-mono tabular-nums text-3xl sm:text-4xl font-extrabold text-emerald-600">{formatINR(sipData.futureVal)}</p>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Total Invested</p>
              <p className="font-mono tabular-nums text-lg font-bold text-slate-900">{formatINR(sipData.invested)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Estimated Wealth Gain</p>
              <p className="font-mono tabular-nums text-lg font-bold text-emerald-700">{formatINR(sipData.gain)}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-swp') {
    const r = rate / 12 / 100;
    let bal = amount;
    let totalWithdrawn = 0;
    const months = years * 12;
    for (let i = 0; i < months && bal > 0; i++) {
      bal = bal * (1 + r) - monthlyWithdrawal;
      totalWithdrawn += monthlyWithdrawal;
    }
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">SWP Calculator</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Corpus (₹)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Withdrawal (₹)</label>
            <input type="number" value={monthlyWithdrawal} onChange={(e) => setMonthlyWithdrawal(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Return (% p.a.)</label>
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tenure (Years)</label>
              <input type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
          </div>
        </div>
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <p className="text-xs font-semibold text-slate-500">Remaining Final Corpus</p>
          <p className="font-mono tabular-nums text-3xl font-extrabold text-blue-600">{formatINR(Math.max(0, bal))}</p>
          <p className="text-sm text-slate-700">Total Withdrawn: <strong className="font-mono">{formatINR(totalWithdrawn)}</strong></p>
        </div>
      </div>
    );
  }

  if (['calc-fd', 'calc-compound', 'calc-simple', 'calc-inflation', 'calc-roi'].includes(tool.slug)) {
    const simpleMaturity = amount + (amount * rate * years) / 100;
    const compoundMaturity = amount * Math.pow(1 + rate / 100 / compFreq, compFreq * years);
    const resultVal = tool.slug === 'calc-simple' ? simpleMaturity : compoundMaturity;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">{tool.name}</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Principal / Current Amount (₹)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Rate (%)</label>
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Time Period (Years)</label>
              <input type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
          </div>
          {tool.slug !== 'calc-simple' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Compounding Frequency</label>
              <select value={compFreq} onChange={(e) => setCompFreq(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value={1}>Yearly (1×)</option>
                <option value={2}>Half-Yearly (2×)</option>
                <option value={4}>Quarterly (4× — Indian FD Standard)</option>
                <option value={12}>Monthly (12×)</option>
              </select>
            </div>
          )}
        </div>
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <p className="text-xs font-semibold text-slate-500">
            {tool.slug === 'calc-inflation' ? 'Future Equivalent Cost' : 'Maturity Amount'}
          </p>
          <p className="font-mono tabular-nums text-3xl font-extrabold text-emerald-600">{formatINR(resultVal)}</p>
          <p className="text-sm text-slate-700">
            Total Growth / Interest: <strong className="font-mono">{formatINR(resultVal - amount)}</strong> ({(((resultVal - amount) / Math.max(1, amount)) * 100).toFixed(1)}%)
          </p>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-gst') {
    const net = gstMode === 'exclusive' ? amount : amount / (1 + gstRate / 100);
    const gstAmt = gstMode === 'exclusive' ? (amount * gstRate) / 100 : amount - net;
    const total = net + gstAmt;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">India GST Calculator</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          <div className="flex gap-2">
            {([5, 12, 18, 28] as const).map((g) => (
              <button key={g} type="button" onClick={() => setGstRate(g)} className={`flex-1 py-2 text-xs font-semibold rounded-lg border ${gstRate === g ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-200 text-slate-700'}`}>
                {g}%
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setGstMode('exclusive')} className={`flex-1 py-2 text-xs font-semibold rounded-lg ${gstMode === 'exclusive' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>Add GST (Exclusive)</button>
            <button type="button" onClick={() => setGstMode('inclusive')} className={`flex-1 py-2 text-xs font-semibold rounded-lg ${gstMode === 'inclusive' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>Remove GST (Inclusive)</button>
          </div>
        </div>
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-3 font-mono tabular-nums">
          <div className="flex justify-between text-sm"><span>Base Amount</span><strong>{formatINR(net)}</strong></div>
          <div className="flex justify-between text-sm"><span>CGST ({gstRate / 2}%)</span><strong>{formatINR(gstAmt / 2)}</strong></div>
          <div className="flex justify-between text-sm"><span>SGST ({gstRate / 2}%)</span><strong>{formatINR(gstAmt / 2)}</strong></div>
          <div className="flex justify-between text-sm text-amber-700"><span>Total GST ({gstRate}%)</span><strong>{formatINR(gstAmt)}</strong></div>
          <div className="flex justify-between text-lg font-bold text-blue-600 pt-3 border-t border-slate-200"><span>Final Total</span><strong>{formatINR(total)}</strong></div>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-income-tax' || tool.slug === 'calc-salary') {
    const monthlyGross = annualIncome / 12;
    const pfMonthly = Math.min(monthlyGross * 0.12, 1800);
    const inHandNew = (annualIncome - taxData.newWithCess) / 12 - pfMonthly - 200;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">{tool.name}</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Gross Income / CTC (₹)</label>
            <input type="number" value={annualIncome} onChange={(e) => setAnnualIncome(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Old Regime Deductions (80C/80D/HRA ₹)</label>
            <input type="number" value={deductions80C} onChange={(e) => setDeductions80C(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
        </div>
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
              <p className="text-xs font-semibold text-blue-700">New Tax Regime (FY 2025-26)</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-950 mt-1">{formatINR(taxData.newWithCess)}</p>
              <p className="text-xs text-slate-600 mt-1">Taxable: {formatINR(taxData.taxableNew)} (incl. 4% cess)</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-semibold text-slate-600">Old Tax Regime</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-950 mt-1">{formatINR(taxData.oldWithCess)}</p>
              <p className="text-xs text-slate-600 mt-1">Taxable: {formatINR(taxData.taxableOld)} (incl. 4% cess)</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <span className="text-sm font-semibold text-emerald-900">Estimated Monthly In-Hand (New Regime, after PF &amp; PT)</span>
            <span className="font-mono tabular-nums text-xl font-extrabold text-emerald-700">{formatINR(Math.max(0, inHandNew))}</span>
          </div>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-age' || tool.slug === 'calc-date') {
    const start = new Date(dob);
    const end = new Date(dateEnd);
    const diffMs = Math.max(0, end.getTime() - start.getTime());
    const totalDays = Math.floor(diffMs / 86400_000);
    let y = end.getFullYear() - start.getFullYear();
    let m = end.getMonth() - start.getMonth();
    let d = end.getDate() - start.getDate();
    if (d < 0) {
      m -= 1;
      d += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    }
    if (m < 0) {
      y -= 1;
      m += 12;
    }
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-slate-900">{tool.name}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date / Date of Birth</label>
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target / End Date</label>
            <input type="date" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-50 rounded-xl"><p className="text-xs text-slate-500">Years</p><p className="font-mono text-2xl font-bold text-blue-700">{Math.max(0, y)}</p></div>
          <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Months</p><p className="font-mono text-2xl font-bold text-slate-900">{Math.max(0, m)}</p></div>
          <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Days</p><p className="font-mono text-2xl font-bold text-slate-900">{Math.max(0, d)}</p></div>
          <div className="p-4 bg-emerald-50 rounded-xl"><p className="text-xs text-slate-500">Total Days</p><p className="font-mono text-2xl font-bold text-emerald-700">{totalDays.toLocaleString('en-IN')}</p></div>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-number-words') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">Number to Words Converter (Indian System)</h2>
        <input type="number" value={wordNum} onChange={(e) => setWordNum(Number(e.target.value))} className="w-full px-4 py-3 text-lg font-mono border border-slate-300 rounded-xl" />
        <div className="p-5 bg-blue-50 border border-blue-200 rounded-xl">
          <p className="text-xs font-semibold text-blue-700">Indian Lakhs &amp; Crores Words</p>
          <p className="mt-1 text-lg font-bold text-slate-900">{numberToIndianWords(wordNum)} Only</p>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-units') {
    const optionsMap: Record<string, string[]> = {
      length: ['m', 'km', 'cm', 'mm', 'ft', 'in', 'mi'],
      weight: ['kg', 'g', 'mg', 'lb', 'oz', 'ton'],
      temp: ['C', 'F', 'K'],
      area: ['sqm', 'sqkm', 'sqft', 'acre', 'hectare'],
      volume: ['l', 'ml', 'gal', 'cum'],
      speed: ['kmph', 'mps', 'mph'],
    };
    const opts = optionsMap[unitType];
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap gap-2">
          {(['length', 'weight', 'temp', 'area', 'volume', 'speed'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setUnitType(t);
                setUnitFrom(optionsMap[t][0]);
                setUnitTo(optionsMap[t][1]);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize ${unitType === t ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input type="number" value={unitVal} onChange={(e) => setUnitVal(Number(e.target.value))} className="px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          <select value={unitFrom} onChange={(e) => setUnitFrom(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
            {opts.map((o) => <option key={o} value={o}>From: {o}</option>)}
          </select>
          <select value={unitTo} onChange={(e) => setUnitTo(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
            {opts.map((o) => <option key={o} value={o}>To: {o}</option>)}
          </select>
        </div>
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl font-mono text-2xl font-extrabold text-emerald-800 tabular-nums">
          {unitVal} {unitFrom} = {Number(convertUnit().toFixed(6))} {unitTo}
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-bmi') {
    const hM = heightCm / 100;
    const bmi = weightKg / Math.max(0.1, hM * hM);
    const category = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal Healthy Weight' : bmi < 30 ? 'Overweight' : 'Obese';
    const bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageYrs + (gender === 'male' ? 5 : -161);
    const calories = bmr * activity;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">BMI, BMR &amp; Daily Calorie Calculator</h2>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs font-semibold">Weight (kg)</label><input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" /></div>
            <div><label className="text-xs font-semibold">Height (cm)</label><input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" /></div>
            <div><label className="text-xs font-semibold">Age</label><input type="number" value={ageYrs} onChange={(e) => setAgeYrs(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            <select value={activity} onChange={(e) => setActivity(Number(e.target.value))} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value={1.2}>Sedentary (1.2×)</option>
              <option value={1.375}>Light Exercise (1.375×)</option>
              <option value={1.55}>Moderate Exercise (1.55×)</option>
              <option value={1.725}>Active (1.725×)</option>
            </select>
          </div>
        </div>
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-3 gap-4 items-center">
          <div><p className="text-xs text-slate-500">BMI</p><p className="font-mono text-2xl font-extrabold text-blue-600">{bmi.toFixed(1)}</p><p className="text-xs font-semibold text-slate-700">{category}</p></div>
          <div><p className="text-xs text-slate-500">BMR</p><p className="font-mono text-2xl font-extrabold text-slate-900">{Math.round(bmr)}</p><p className="text-xs text-slate-500">kcal/day</p></div>
          <div><p className="text-xs text-slate-500">Maintenance</p><p className="font-mono text-2xl font-extrabold text-emerald-600">{Math.round(calories)}</p><p className="text-xs text-slate-500">kcal/day</p></div>
        </div>
      </div>
    );
  }

  if (tool.slug === 'calc-scientific') {
    const keys = ['sin(', 'cos(', 'tan(', '√(', 'log(', 'ln(', 'π', '^', '7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '(', ')', '+', 'C', '='];
    return (
      <div className="max-w-md bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="p-4 bg-slate-950 text-white rounded-xl text-right font-mono">
          <div className="text-xs text-slate-400 min-h-[18px] truncate">{sciExpr || '0'}</div>
          <div className="text-3xl font-bold tabular-nums mt-1">{sciResult}</div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                if (k === 'C') {
                  setSciExpr('');
                  setSciResult('0');
                } else if (k === '=') {
                  evaluateScientific(sciExpr);
                } else {
                  setSciExpr((p) => p + k);
                }
              }}
              className={`py-3 rounded-lg text-sm font-mono font-bold transition-colors ${
                k === '=' ? 'col-span-2 bg-blue-600 text-white hover:bg-blue-700' : k === 'C' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Percentage, Discount, Profit & Loss, Ratio & Average
  const nums = avgInput
    .split(/[\s,]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  const sortedNums = [...nums].sort((a, b) => a - b);
  const median = sortedNums.length
    ? sortedNums.length % 2
      ? sortedNums[Math.floor(sortedNums.length / 2)]
      : (sortedNums[sortedNums.length / 2 - 1] + sortedNums[sortedNums.length / 2]) / 2
    : 0;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <h2 className="font-display text-lg font-bold text-slate-900">{tool.name}</h2>
      {tool.slug === 'calc-ratio-avg' ? (
        <div className="space-y-4">
          <label className="block text-xs font-semibold text-slate-700">Enter Numbers Separated by Commas</label>
          <input type="text" value={avgInput} onChange={(e) => setAvgInput(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
          <div className="grid grid-cols-3 gap-4 font-mono">
            <div className="p-4 bg-blue-50 rounded-xl"><p className="text-xs text-slate-500">Mean (Average)</p><p className="text-2xl font-bold text-blue-700">{avg.toFixed(2)}</p></div>
            <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Median</p><p className="text-2xl font-bold">{median.toFixed(2)}</p></div>
            <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Count / Sum</p><p className="text-2xl font-bold">{nums.length} / {nums.reduce((a, b) => a + b, 0)}</p></div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {tool.slug === 'calc-profit-loss' ? 'Cost Price (₹)' : 'Original Value / Price'}
              </label>
              <input type="number" value={valA} onChange={(e) => setValA(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {tool.slug === 'calc-profit-loss' ? 'Selling Price (₹)' : 'Percentage / Discount (%)'}
              </label>
              <input type="number" value={valB} onChange={(e) => setValB(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
            {tool.slug === 'calc-profit-loss' ? (
              <>
                <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">{valB >= valA ? 'Profit' : 'Loss'}</p><p className="text-xl font-bold">{formatINR(Math.abs(valB - valA))}</p></div>
                <div className="p-4 bg-blue-50 rounded-xl"><p className="text-xs text-slate-500">Percentage</p><p className="text-xl font-bold text-blue-700">{(((valB - valA) / Math.max(1, valA)) * 100).toFixed(2)}%</p></div>
                <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Profit Margin</p><p className="text-xl font-bold">{(((valB - valA) / Math.max(1, valB)) * 100).toFixed(2)}%</p></div>
              </>
            ) : (
              <>
                <div className="p-4 bg-blue-50 rounded-xl"><p className="text-xs text-slate-500">{valB}% of {valA}</p><p className="text-xl font-bold text-blue-700">{((valA * valB) / 100).toFixed(2)}</p></div>
                <div className="p-4 bg-emerald-50 rounded-xl"><p className="text-xs text-slate-500">After {valB}% Discount</p><p className="text-xl font-bold text-emerald-700">{(valA - (valA * valB) / 100).toFixed(2)}</p></div>
                <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">After +{valB}% Increase</p><p className="text-xl font-bold">{(valA + (valA * valB) / 100).toFixed(2)}</p></div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
