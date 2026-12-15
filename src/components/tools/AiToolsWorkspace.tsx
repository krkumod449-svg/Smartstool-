import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Hash,
  Mic,
  MicOff,
  RefreshCw,
  Sparkles,
  Tag,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AiCreatorChatPanel } from '../ai/FloatingAiAssistant';
import {
  copyToClipboardSafe,
  generateInstantAiToolResult,
  INSTANT_AI_TOOL_SLUGS,
  loadSavedGenerations,
  persistSavedGenerations,
  type SavedGeneration,
} from '../../lib/instantGenerators';
import type { ToolItem } from '../../types/app';

export function AiToolsWorkspace({ tool }: { tool: ToolItem }) {
  const { firebaseUser, navigate, settings, showToast } = useApp();
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional & Clear');
  const [savedItems, setSavedItems] = useState<SavedGeneration[]>(() => loadSavedGenerations(tool.slug));
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [serviceNotice, setServiceNotice] = useState<{ code: string; message: string; externalUrl?: string } | null>(null);

  // Speech-to-Text state
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState(() => localStorage.getItem('smart_tools_stt_transcript') || '');

  // Text-to-Speech state
  const [audioUrl, setAudioUrl] = useState('');
  const [voiceName, setVoiceName] = useState('Kore');

  // Reload saved history whenever switching tools so nothing is ever lost
  useEffect(() => {
    setSavedItems(loadSavedGenerations(tool.slug));
    setServiceNotice(null);
  }, [tool.slug]);

  useEffect(() => {
    localStorage.setItem('smart_tools_stt_transcript', transcript);
  }, [transcript]);

  const handleCopy = async (key: string, text: string, label = 'Copied to clipboard!') => {
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedKey(key);
      showToast(label, 'success');
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    } else {
      showToast('Copy failed. Please select text and press Ctrl+C.', 'error');
    }
  };

  const addSavedItem = (record: SavedGeneration) => {
    setSavedItems((prev) => {
      const next = [record, ...prev].slice(0, 30);
      persistSavedGenerations(tool.slug, next);
      return next;
    });
  };

  const deleteSavedItem = (id: string) => {
    setSavedItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistSavedGenerations(tool.slug, next);
      return next;
    });
    showToast('Saved result deleted.', 'info');
  };

  if (tool.slug === 'ai-creator') {
    return <AiCreatorChatPanel embedded />;
  }

  // Browser Speech-to-Text Studio
  if (tool.slug === 'ai-speech-to-text') {
    const startDictation = () => {
      const SpeechRec =
        (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

      if (!SpeechRec) {
        showToast('Speech recognition is not supported in this browser. Try Chrome or Edge.', 'error');
        return;
      }
      const rec = new SpeechRec() as {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onstart: () => void;
        onend: () => void;
        onresult: (e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void;
        start: () => void;
      };
      rec.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
      rec.continuous = false;
      rec.interimResults = false;
      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript || '';
        if (text) setTranscript((prev) => `${prev ? `${prev}\n` : ''}${text}`);
      };
      rec.start();
    };

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">AI Speech-to-Text Dictation</h2>
            <p className="text-xs text-slate-500">Speak clearly in English or Hindi. Transcript stays saved automatically.</p>
          </div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
          >
            <option value="English">English (India)</option>
            <option value="Hindi">हिन्दी (Hindi - India)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={startDictation}
          className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl text-white transition-colors ${
            listening ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {listening ? 'Listening... Speak Now' : 'Start Voice Dictation'}
        </button>

        <textarea
          rows={8}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Your dictated speech will appear here..."
          className="w-full p-4 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCopy('stt', transcript, 'Transcript copied!')}
            disabled={!transcript}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg disabled:opacity-50"
          >
            {copiedKey === 'stt' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'stt' ? 'Copied' : 'Copy Text'}
          </button>
          <button
            type="button"
            onClick={() => setTranscript('')}
            className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
          >
            Clear
          </button>
        </div>
      </div>
    );
  }

  // AI Text-to-Speech Studio
  if (tool.slug === 'ai-text-to-speech') {
    const generateSpeech = async () => {
      if (!prompt.trim()) {
        showToast('Enter text to convert into speech.', 'error');
        return;
      }
      setBusy(true);
      setAudioUrl('');
      setServiceNotice(null);
      try {
        const resp = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: prompt.trim(), voiceName, uid: firebaseUser?.uid || null }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          if ('speechSynthesis' in window) {
            const utter = new SpeechSynthesisUtterance(prompt.trim());
            utter.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
            window.speechSynthesis.speak(utter);
            showToast('Played using browser speech synthesizer.', 'info');
          } else {
            setServiceNotice({ code: 'TTS_ERROR', message: data.error || 'Text-to-speech failed.' });
          }
          return;
        }
        setAudioUrl(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        showToast('Audio generated successfully!', 'success');
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">AI Text-to-Speech &amp; Voice Generator</h2>
            <p className="text-xs text-slate-500">Convert scripts, articles, or Hindi/English notes into spoken audio.</p>
          </div>
          <select
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
          >
            <option value="Kore">Kore (Clear Neutral)</option>
            <option value="Puck">Puck (Warm Conversational)</option>
            <option value="Fenrir">Fenrir (Deep Narrator)</option>
            <option value="Aoede">Aoede (Expressive)</option>
          </select>
        </div>

        <textarea
          rows={5}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Type or paste the text you want spoken aloud..."
          className="w-full p-4 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={generateSpeech}
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Volume2 className="w-4 h-4" />
            {busy ? 'Generating Voice...' : 'Generate AI Voice'}
          </button>
          {'speechSynthesis' in window && (
            <button
              type="button"
              onClick={() => {
                if (!prompt.trim()) return;
                window.speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(prompt.trim());
                u.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
                window.speechSynthesis.speak(u);
              }}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              Instant Browser Voice
            </button>
          )}
        </div>

        {audioUrl && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <audio controls src={audioUrl} className="w-full" />
            <a
              href={audioUrl}
              download="ai-voice-output.wav"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              Download Audio File
            </a>
          </div>
        )}
      </div>
    );
  }

  const supportsInstant = INSTANT_AI_TOOL_SLUGS.has(tool.slug);

  const runInstantGenerate = () => {
    if (!prompt.trim()) {
      showToast('Please enter your topic or keyword first.', 'error');
      return;
    }
    setServiceNotice(null);
    const instant = generateInstantAiToolResult(tool.slug, prompt.trim(), language, tone);
    if (!instant) {
      runDeepAiTool();
      return;
    }
    const record: SavedGeneration = {
      id: `gen_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      toolSlug: tool.slug,
      prompt: prompt.trim(),
      language,
      output: instant.output,
      chips: instant.chips,
      chipMode: instant.chipMode,
      generationMs: instant.generationMs,
      source: 'instant',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    addSavedItem(record);
    showToast(`Generated in ${(instant.generationMs / 1000).toFixed(2)}s and saved below!`, 'success');
  };

  const runDeepAiTool = async () => {
    if (!prompt.trim()) {
      showToast('Please enter your topic, text, or question first.', 'error');
      return;
    }
    setBusy(true);
    setServiceNotice(null);
    const start = performance.now();
    try {
      const resp = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: tool.slug,
          toolName: tool.name,
          prompt: prompt.trim(),
          language,
          tone,
          uid: firebaseUser?.uid || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setServiceNotice({
          code: data.code || 'ERROR',
          message: data.error || 'AI tool request failed.',
          externalUrl: data.externalUrl || settings.ai_external_fallback_url,
        });
        return;
      }
      const outText = String(data.output || '');
      const extractedHashtags = outText.match(/#[\p{L}\p{N}_]+/gu) || undefined;
      const record: SavedGeneration = {
        id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        toolSlug: tool.slug,
        prompt: prompt.trim(),
        language,
        output: outText,
        chips: extractedHashtags && extractedHashtags.length >= 3 ? Array.from(new Set(extractedHashtags)) : undefined,
        chipMode: extractedHashtags && extractedHashtags.length >= 3 ? 'hashtag' : undefined,
        generationMs: Math.max(1, Math.round(performance.now() - start)),
        source: 'ai',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      addSavedItem(record);
      showToast('AI result generated and saved below!', 'success');
    } catch {
      showToast('Network error contacting AI service.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const downloadOutput = (item: SavedGeneration) => {
    const blob = new Blob([item.output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tool.slug}-${item.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Output Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
              <option value="Hinglish">Hinglish</option>
              <option value="Bengali">বাংলা (Bengali)</option>
              <option value="Tamil">தமிழ் (Tamil)</option>
              <option value="Telugu">తెలుగు (Telugu)</option>
              <option value="Marathi">मराठी (Marathi)</option>
              <option value="Gujarati">ગુજરાતી (Gujarati)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Writing Tone / Format</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>Professional &amp; Clear</option>
              <option>Simple &amp; Step-by-Step</option>
              <option>Formal Official Format</option>
              <option>Creative &amp; Engaging</option>
              <option>Academic &amp; Detailed</option>
              <option>Short &amp; Direct</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Input for {tool.name}</label>
          <textarea
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                if (supportsInstant) runInstantGenerate();
                else runDeepAiTool();
              }
            }}
            placeholder={`Enter your topic, keyword, or text for ${tool.name}...`}
            className="w-full p-4 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {supportsInstant ? (
            <>
              <button
                type="button"
                onClick={runInstantGenerate}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Zap className="w-4 h-4" />
                Instant Generate (&lt; 1 sec)
              </button>
              <button
                type="button"
                onClick={runDeepAiTool}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-blue-600" />
                {busy ? 'Enhancing with AI...' : 'Deep AI Enhance'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={runDeepAiTool}
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {busy ? 'Generating...' : `Generate with ${tool.name}`}
            </button>
          )}
          {savedItems.length > 0 && (
            <button
              type="button"
              onClick={() => (supportsInstant ? runInstantGenerate() : runDeepAiTool())}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
              Generate Another
            </button>
          )}
        </div>

        {serviceNotice && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
            <span>{serviceNotice.message}</span>
            {serviceNotice.code === 'PREMIUM_REQUIRED' ? (
              <button
                type="button"
                onClick={() => navigate('/premium')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 rounded-lg hover:bg-amber-700"
              >
                <Crown className="w-3.5 h-3.5" />
                Upgrade to Premium
              </button>
            ) : (
              serviceNotice.externalUrl && (
                <a
                  href={serviceNotice.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  Use External Service
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )
            )}
          </div>
        )}
      </div>

      {/* Persistent Saved Results List (Never auto-deleted!) */}
      {savedItems.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-950">
                Generated Results ({savedItems.length} Saved — Auto-Kept Until You Delete)
              </h3>
              <p className="text-xs text-slate-500">
                Click any individual hashtag or tag to copy it immediately, or use Copy All.
              </p>
            </div>
          </div>

          {savedItems.map((item) => {
            const chipCopyText =
              item.chips && item.chips.length > 0
                ? item.chipMode === 'hashtag'
                  ? item.chips.join(' ')
                  : item.chips.join(', ')
                : '';

            return (
              <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <p className="font-display text-sm font-bold text-slate-950">Topic: {item.prompt}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5 tabular-nums">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Clock className="w-3 h-3" />
                        {(item.generationMs / 1000).toFixed(2)}s
                      </span>
                      <span>·</span>
                      <span>{item.language}</span>
                      <span>·</span>
                      <span>Saved at {item.createdAt}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {chipCopyText && (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `chips_${item.id}`,
                            chipCopyText,
                            item.chipMode === 'hashtag' ? 'All hashtags copied!' : 'All tags copied!'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                      >
                        {copiedKey === `chips_${item.id}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : item.chipMode === 'hashtag' ? (
                          <Hash className="w-3.5 h-3.5" />
                        ) : (
                          <Tag className="w-3.5 h-3.5" />
                        )}
                        {copiedKey === `chips_${item.id}`
                          ? 'Copied!'
                          : item.chipMode === 'hashtag'
                            ? 'Copy All Hashtags'
                            : 'Copy All Tags'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(`all_${item.id}`, item.output, 'Full output copied!')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
                    >
                      {copiedKey === `all_${item.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedKey === `all_${item.id}` ? 'Copied!' : 'Copy All'}
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadOutput(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      .TXT
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteSavedItem(item.id)}
                      title="Delete this saved result"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 rounded-lg hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Click-to-copy Hashtags / Tags Grid */}
                {item.chips && item.chips.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {item.chips.map((chip, idx) => {
                      const cKey = `${item.id}_c_${idx}`;
                      const isCopied = copiedKey === cKey;
                      return (
                        <button
                          key={cKey}
                          type="button"
                          onClick={() => handleCopy(cKey, chip, `Copied: ${chip}`)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                            isCopied
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                        >
                          <span>{chip}</span>
                          {isCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 opacity-50" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap bg-slate-50/70 border border-slate-100 rounded-xl p-4">
                  {item.output}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
