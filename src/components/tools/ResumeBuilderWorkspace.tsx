import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, FileText, Save, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteUserResumeFromFirestore,
  listUserResumes,
  saveUserResumeToFirestore,
} from '../../lib/firebase';
import type { SavedResumeRecord } from '../../types/app';

const EMPTY_RESUME = {
  id: '',
  title: 'Software Developer Resume',
  template: 'ats' as SavedResumeRecord['template'],
  fullName: '',
  email: '',
  phone: '',
  location: 'Patna, Bihar, India',
  summary: 'Detail-oriented professional focused on delivering reliable digital products, clean documentation, and measurable results.',
  skills: 'JavaScript, TypeScript, React, Node.js, SQL, Communication, Problem Solving',
  experienceText: 'Junior Developer — Tech Solutions Pvt. Ltd. (2024 – Present)\n• Built responsive web modules used by 5,000+ monthly active users.\n• Reduced page load latency by 32% through asset optimization.',
  educationText: 'B.Tech in Computer Science — Recognized University (2020 – 2024)\nCGPA: 8.4 / 10',
  projectsText: 'All-in-One Smart Tools Platform\n• Engineered PDF, Calculator, and AI utilities with clean user workflows.',
  certificatesText: 'Google Cloud Digital Leader · Full-Stack Web Development Certificate',
};

export function ResumeBuilderWorkspace() {
  const { firebaseUser, trackToolActivity, showToast } = useApp();
  const [form, setForm] = useState(EMPTY_RESUME);
  const [savedResumes, setSavedResumes] = useState<SavedResumeRecord[]>([]);
  const [jobDesc, setJobDesc] = useState('');
  const [aiFeedback, setAiFeedback] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (firebaseUser) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || firebaseUser.displayName || '',
        email: prev.email || firebaseUser.email || '',
      }));
      listUserResumes(firebaseUser.uid)
        .then(setSavedResumes)
        .catch(() => {});
    }
  }, [firebaseUser]);

  const runAiHelper = async (mode: 'summary' | 'skills' | 'improve' | 'cover_letter') => {
    setAiBusy(true);
    setAiFeedback('');
    try {
      const promptMap: Record<typeof mode, string> = {
        summary: `Write a crisp 3-line ATS-friendly career objective/summary for ${form.fullName || 'a candidate'} with skills: ${form.skills}. Target Job Description: ${jobDesc || form.title}`,
        skills: `Suggest 12 high-impact ATS keywords and skills (comma-separated) for a ${form.title} role. Job Description: ${jobDesc}`,
        improve: `Review this resume and suggest concrete ATS improvements matched to the Job Description:\nResume Summary: ${form.summary}\nExperience: ${form.experienceText}\nSkills: ${form.skills}\nJob Description: ${jobDesc || form.title}`,
        cover_letter: `Write a professional, tailored cover letter for ${form.fullName || 'Candidate'} applying for ${form.title}. Skills: ${form.skills}. Experience: ${form.experienceText}. Job Description: ${jobDesc}`,
      };
      const resp = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: 'resume-cover-letter',
          toolName: 'AI Resume Studio',
          prompt: promptMap[mode],
          uid: firebaseUser?.uid || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'AI helper unavailable.', 'error');
        return;
      }
      if (mode === 'summary') {
        setForm((p) => ({ ...p, summary: data.output || p.summary }));
        showToast('Career summary updated with AI!', 'success');
      } else if (mode === 'skills') {
        setForm((p) => ({ ...p, skills: data.output.replace(/\n/g, ', ') }));
        showToast('Skills suggestions applied!', 'success');
      } else {
        setAiFeedback(data.output || '');
      }
    } finally {
      setAiBusy(false);
    }
  };

  const downloadPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 48;
    const width = doc.internal.pageSize.getWidth() - margin * 2;
    let y = 56;

    const addSection = (heading: string, body: string) => {
      if (!body.trim()) return;
      if (y > 740) {
        doc.addPage();
        y = 54;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(heading.toUpperCase(), margin, y);
      y += 4;
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, y, margin + width, y);
      y += 16;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      const lines = doc.splitTextToSize(body, width);
      for (const line of lines) {
        if (y > 780) {
          doc.addPage();
          y = 54;
        }
        doc.text(line, margin, y);
        y += 14;
      }
      y += 10;
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(form.template === 'professional' ? 30 : 15, form.template === 'professional' ? 64 : 23, form.template === 'professional' ? 175 : 42);
    doc.text(form.fullName || 'Your Name', margin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text([form.email, form.phone, form.location].filter(Boolean).join('  |  '), margin, y);
    y += 24;

    addSection('Career Objective / Summary', form.summary);
    addSection('Core Skills', form.skills);
    addSection('Work Experience', form.experienceText);
    addSection('Projects', form.projectsText);
    addSection('Education', form.educationText);
    addSection('Certifications', form.certificatesText);

    const outName = `${(form.fullName || 'resume').toLowerCase().replace(/\s+/g, '-')}-ats.pdf`;
    doc.save(outName);
    trackToolActivity('resume-builder', 'download', outName);
    showToast('Resume PDF downloaded!', 'success');
  };

  const downloadDocx = () => {
    const html = `<html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial,sans-serif;max-width:740px;margin:24px auto;color:#0f172a}h1{margin-bottom:4px}h2{border-bottom:1px solid #cbd5e1;padding-bottom:4px;font-size:14px;text-transform:uppercase;margin-top:18px}p{white-space:pre-wrap;font-size:12px;line-height:1.5}</style></head><body>
    <h1>${form.fullName}</h1>
    <p>${[form.email, form.phone, form.location].filter(Boolean).join(' | ')}</p>
    <h2>Career Summary</h2><p>${form.summary}</p>
    <h2>Skills</h2><p>${form.skills}</p>
    <h2>Work Experience</h2><p>${form.experienceText}</p>
    <h2>Projects</h2><p>${form.projectsText}</p>
    <h2>Education</h2><p>${form.educationText}</p>
    <h2>Certifications</h2><p>${form.certificatesText}</p>
    </body></html>`;
    const blob = new Blob([html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(form.fullName || 'resume').toLowerCase().replace(/\s+/g, '-')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    trackToolActivity('resume-builder', 'download', a.download);
    showToast('Editable Word (.doc) resume downloaded!', 'success');
  };

  const saveToAccount = async () => {
    if (!firebaseUser) {
      showToast('Sign in with Google to save resumes to your cloud account.', 'info');
      return;
    }
    setSaving(true);
    try {
      const id = await saveUserResumeToFirestore(firebaseUser.uid, {
        ...form,
        id: form.id || undefined,
      });
      setForm((p) => ({ ...p, id }));
      const refreshed = await listUserResumes(firebaseUser.uid);
      setSavedResumes(refreshed);
      showToast('Resume saved securely to your account!', 'success');
    } catch {
      showToast('Could not save resume to cloud.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Saved Resumes Strip */}
      {firebaseUser && savedResumes.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-2">Saved Resumes:</span>
          {savedResumes.map((r) => (
            <div key={r.id} className="inline-flex items-center gap-1 bg-slate-100 rounded-lg px-2.5 py-1 text-xs">
              <button type="button" onClick={() => setForm(r)} className="font-semibold text-slate-800 hover:text-blue-600">
                {r.title}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteUserResumeFromFirestore(firebaseUser.uid, r.id);
                  setSavedResumes((prev) => prev.filter((x) => x.id !== r.id));
                }}
                className="text-slate-400 hover:text-rose-600 ml-1"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor Column */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900">Resume Details &amp; Templates</h2>
            <select
              value={form.template}
              onChange={(e) => setForm((p) => ({ ...p, template: e.target.value as SavedResumeRecord['template'] }))}
              className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
            >
              <option value="ats">ATS-Friendly Classic</option>
              <option value="fresher">Fresher Template</option>
              <option value="experienced">Experienced Pro</option>
              <option value="student">Student / Intern</option>
              <option value="professional">Executive Blue</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Resume Title (e.g. Data Analyst)" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Full Name" value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Email Address" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Phone Number" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <input placeholder="Location (City, State)" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Career Objective / Summary</label>
              <button type="button" onClick={() => runAiHelper('summary')} disabled={aiBusy} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                <Sparkles className="w-3 h-3" /> AI Write
              </button>
            </div>
            <textarea rows={3} value={form.summary} onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))} className="w-full p-2.5 text-sm border border-slate-300 rounded-lg" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Skills</label>
              <button type="button" onClick={() => runAiHelper('skills')} disabled={aiBusy} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                <Sparkles className="w-3 h-3" /> AI Suggest Skills
              </button>
            </div>
            <textarea rows={2} value={form.skills} onChange={(e) => setForm((p) => ({ ...p, skills: e.target.value }))} className="w-full p-2.5 text-sm border border-slate-300 rounded-lg" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Work Experience</label>
            <textarea rows={4} value={form.experienceText} onChange={(e) => setForm((p) => ({ ...p, experienceText: e.target.value }))} className="w-full p-2.5 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Education</label>
            <textarea rows={3} value={form.educationText} onChange={(e) => setForm((p) => ({ ...p, educationText: e.target.value }))} className="w-full p-2.5 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Projects</label>
            <textarea rows={3} value={form.projectsText} onChange={(e) => setForm((p) => ({ ...p, projectsText: e.target.value }))} className="w-full p-2.5 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Certificates &amp; Achievements</label>
            <textarea rows={2} value={form.certificatesText} onChange={(e) => setForm((p) => ({ ...p, certificatesText: e.target.value }))} className="w-full p-2.5 text-sm border border-slate-300 rounded-lg" />
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Target Job Description (Optional — for AI JD Match &amp; Cover Letter)</label>
            <textarea rows={2} value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} placeholder="Paste job description here..." className="w-full p-2.5 text-xs border border-slate-300 rounded-lg" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => runAiHelper('improve')} disabled={aiBusy} className="px-3 py-2 text-xs font-semibold bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100">
                {aiBusy ? 'Analyzing...' : 'AI Resume Improver'}
              </button>
              <button type="button" onClick={() => runAiHelper('cover_letter')} disabled={aiBusy} className="px-3 py-2 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100">
                AI Cover Letter Generator
              </button>
            </div>
          </div>
        </div>

        {/* Live Preview & Export Column */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadPdf} className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button type="button" onClick={downloadDocx} className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50">
              <FileText className="w-4 h-4" /> Download Word (.DOC)
            </button>
            <button type="button" onClick={saveToAccount} disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50">
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save to Account'}
            </button>
          </div>

          {/* Paper Resume Preview */}
          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm space-y-4 text-slate-800">
            <div className={`pb-3 border-b-2 ${form.template === 'professional' ? 'border-blue-700' : 'border-slate-900'}`}>
              <h3 className={`font-display text-2xl font-extrabold ${form.template === 'professional' ? 'text-blue-800' : 'text-slate-950'}`}>
                {form.fullName || 'Your Full Name'}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {[form.email, form.phone, form.location].filter(Boolean).join(' · ') || 'email@example.com · +91 XXXXX XXXXX'}
              </p>
            </div>

            {form.summary && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">Summary</h4>
                <p className="text-xs leading-relaxed mt-1.5 whitespace-pre-wrap">{form.summary}</p>
              </div>
            )}
            {form.skills && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">Skills</h4>
                <p className="text-xs leading-relaxed mt-1.5">{form.skills}</p>
              </div>
            )}
            {form.experienceText && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">Experience</h4>
                <p className="text-xs leading-relaxed mt-1.5 whitespace-pre-wrap">{form.experienceText}</p>
              </div>
            )}
            {form.projectsText && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">Projects</h4>
                <p className="text-xs leading-relaxed mt-1.5 whitespace-pre-wrap">{form.projectsText}</p>
              </div>
            )}
            {form.educationText && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">Education</h4>
                <p className="text-xs leading-relaxed mt-1.5 whitespace-pre-wrap">{form.educationText}</p>
              </div>
            )}
            {form.certificatesText && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">Certifications</h4>
                <p className="text-xs leading-relaxed mt-1.5 whitespace-pre-wrap">{form.certificatesText}</p>
              </div>
            )}
          </div>

          {aiFeedback && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-2">
              <h4 className="font-display text-sm font-bold text-blue-950">AI Suggestions / Cover Letter</h4>
              <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{aiFeedback}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
