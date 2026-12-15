import React, { useState } from 'react';
import { BookOpen, Check, CheckCircle2, Copy, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyToClipboardSafe } from '../../lib/instantGenerators';
import { OfficialPortalWorkspace } from '../portals/OfficialPortalWorkspace';
import type { ToolItem } from '../../types/app';

const EDU_NOTES_STORAGE_KEY = 'smart_tools_edu_notes_v1';

interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export function EducationWorkspace({ tool }: { tool: ToolItem }) {
  const { firebaseUser, showToast } = useApp();
  const [subject, setSubject] = useState('Physics — Laws of Motion');
  const [studyMode, setStudyMode] = useState<'notes' | 'math' | 'science' | 'timetable' | 'question_paper'>('notes');
  const [lang, setLang] = useState('English');
  const [notesOutput, setNotesOutput] = useState(() => {
    try {
      return localStorage.getItem(EDU_NOTES_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Interactive Quiz State
  const [quizTopic, setQuizTopic] = useState('Indian Constitution & Polity');
  const [quizList, setQuizList] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  // Flashcards State
  const [cards, setCards] = useState<Array<{ q: string; a: string }>>([
    { q: 'What is Newton’s Second Law of Motion?', a: 'Force equals mass multiplied by acceleration (F = m × a).' },
    { q: 'Which article of the Indian Constitution deals with Right to Equality?', a: 'Articles 14 to 18 cover the Fundamental Right to Equality.' },
    { q: 'What is the SI unit of Electric Current?', a: 'Ampere (A).' },
  ]);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');

  if (tool.slug === 'edu-scholarships') {
    return <OfficialPortalWorkspace mode="scholarship" />;
  }

  if (tool.slug === 'edu-quiz-mcq') {
    const generateQuiz = async () => {
      if (!quizTopic.trim()) return;
      setBusy(true);
      setSubmitted(false);
      setAnswers({});
      try {
        const resp = await fetch('/api/ai/tool', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            toolSlug: 'edu-quiz-mcq',
            toolName: 'AI Quiz & MCQ Generator',
            prompt: `Return ONLY a valid JSON array (no markdown fences) of 5 multiple-choice questions on "${quizTopic}" in ${lang}. Each item must have keys: "question" (string), "options" (array of 4 strings), "answerIndex" (0-3 integer), "explanation" (short string).`,
            language: lang,
            uid: firebaseUser?.uid || null,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          showToast(data.error || 'Could not generate quiz.', 'error');
          return;
        }
        const cleaned = String(data.output || '')
          .replace(/```json|```/g, '')
          .trim();
        const start = cleaned.indexOf('[');
        const end = cleaned.lastIndexOf(']');
        const parsed = JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuizList(parsed);
        } else {
          showToast('Quiz format could not be parsed. Please try again.', 'error');
        }
      } catch {
        showToast('Failed to parse generated MCQ questions. Please retry.', 'error');
      } finally {
        setBusy(false);
      }
    };

    const score = quizList.reduce((acc, q, idx) => acc + (answers[idx] === q.answerIndex ? 1 : 0), 0);

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">AI Interactive MCQ &amp; Mock Test Maker</h2>
          <div className="flex flex-wrap gap-3">
            <input
              value={quizTopic}
              onChange={(e) => setQuizTopic(e.target.value)}
              placeholder="Enter exam or chapter topic (e.g. SSC General Science, Class 10 Trigonometry)"
              className="flex-1 min-w-[240px] px-4 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
            <select value={lang} onChange={(e) => setLang(e.target.value)} className="px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
            </select>
            <button type="button" onClick={generateQuiz} disabled={busy} className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50">
              <Sparkles className="w-4 h-4" />
              {busy ? 'Creating Test...' : 'Generate 5 MCQs'}
            </button>
          </div>
        </div>

        {quizList.length > 0 && (
          <div className="space-y-4">
            {quizList.map((q, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <p className="font-semibold text-sm text-slate-900">
                  {idx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const chosen = answers[idx] === oIdx;
                    const isRight = submitted && oIdx === q.answerIndex;
                    const isWrong = submitted && chosen && oIdx !== q.answerIndex;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [idx]: oIdx }))}
                        className={`px-3.5 py-2.5 text-left text-xs sm:text-sm rounded-lg border transition-colors ${
                          isRight
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold'
                            : isWrong
                              ? 'bg-rose-50 border-rose-500 text-rose-900'
                              : chosen
                                ? 'bg-blue-50 border-blue-600 text-blue-900 font-semibold'
                                : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </div>
            ))}

            {!submitted ? (
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-blue-600"
              >
                <CheckCircle2 className="w-4 h-4" />
                Submit Practice Test
              </button>
            ) : (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl font-display text-lg font-extrabold text-emerald-900">
                Your Score: {score} / {quizList.length} ({Math.round((score / quizList.length) * 100)}%)
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (tool.slug === 'edu-flashcards') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Interactive Revision Flashcards</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Front Question / Term" value={newQ} onChange={(e) => setNewQ(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Back Answer / Formula" value={newA} onChange={(e) => setNewA(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!newQ.trim() || !newA.trim()) return;
              setCards((p) => [{ q: newQ.trim(), a: newA.trim() }, ...p]);
              setNewQ('');
              setNewA('');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-600"
          >
            Add Flashcard
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setFlipped((p) => ({ ...p, [idx]: !p[idx] }))}
              className={`min-h-[160px] p-5 rounded-xl border text-left transition-all ${
                flipped[idx] ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-900 border-slate-200 hover:border-blue-400'
              }`}
            >
              <p className={`text-[11px] font-semibold uppercase ${flipped[idx] ? 'text-blue-100' : 'text-slate-400'}`}>
                {flipped[idx] ? 'Answer (Click to flip)' : 'Question (Click to reveal)'}
              </p>
              <p className="mt-2 text-sm font-semibold leading-relaxed">{flipped[idx] ? c.a : c.q}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // AI Study Assistant, Notes, Math Solver, Science Explainer & Timetable Maker
  const runStudyAi = async () => {
    if (!subject.trim()) return;
    setBusy(true);
    try {
      const promptByMode: Record<typeof studyMode, string> = {
        notes: `Create clean, exam-focused revision notes with key definitions, formulas, and 3 quick practice points for: ${subject}`,
        math: `Solve this math problem step by step clearly explaining each rule used: ${subject}`,
        science: `Explain this science concept in simple terms with a real-life example and key exam takeaways: ${subject}`,
        timetable: `Build a practical 7-day study timetable and revision plan for: ${subject}`,
        question_paper: `Generate a balanced sample practice question paper (Short Answer + Long Answer questions) for: ${subject}`,
      };
      const resp = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: tool.slug,
          toolName: tool.name,
          prompt: promptByMode[studyMode],
          language: lang,
          uid: firebaseUser?.uid || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'AI Study Assistant failed.', 'error');
        return;
      }
      const nextNotes = data.output || '';
      setNotesOutput(nextNotes);
      try {
        localStorage.setItem(EDU_NOTES_STORAGE_KEY, nextNotes);
      } catch {
        // Ignore storage quota errors
      }
      showToast('Study output ready & saved!', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyNotes = async () => {
    if (!notesOutput) return;
    const ok = await copyToClipboardSafe(notesOutput);
    if (ok) {
      setCopied(true);
      showToast('Study notes copied!', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      showToast('Could not copy automatically.', 'error');
    }
  };

  const handleClearNotes = () => {
    setNotesOutput('');
    try {
      localStorage.removeItem(EDU_NOTES_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Study Tool Mode</label>
            <select value={studyMode} onChange={(e) => setStudyMode(e.target.value as typeof studyMode)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="notes">AI Chapter Notes Generator</option>
              <option value="math">Step-by-Step Math Problem Solver</option>
              <option value="science">Science Concept Explainer</option>
              <option value="timetable">Study Planner &amp; Weekly Timetable</option>
              <option value="question_paper">Practice Question Paper Generator</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
            <select value={lang} onChange={(e) => setLang(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
              <option value="Hinglish">Hinglish</option>
            </select>
          </div>
        </div>

        <textarea
          rows={3}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Enter your topic, math equation, or exam goal..."
          className="w-full p-3 text-sm border border-slate-300 rounded-xl"
        />

        <button type="button" onClick={runStudyAi} disabled={busy} className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50">
          <BookOpen className="w-4 h-4" />
          {busy ? 'Preparing Study Material...' : 'Generate Study Output'}
        </button>
      </div>

      {notesOutput && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <span className="text-xs font-bold text-slate-700">Saved Study Output</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyNotes()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Notes'}
              </button>
              <button
                type="button"
                onClick={handleClearNotes}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg hover:bg-rose-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
          </div>
          <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{notesOutput}</div>
        </div>
      )}
    </div>
  );
}
