import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  ExternalLink,
  ListOrdered,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  copyToClipboardSafe,
  generateHashtagsInstant,
  generateTagsInstant,
} from '../../lib/instantGenerators';

interface ChatMsg {
  id: string;
  role: 'user' | 'model';
  text: string;
  time: string;
}

const CHAT_STORAGE_KEY = 'smart_tools_ai_chat_history_v1';

const DEFAULT_WELCOME_MSG: ChatMsg = {
  id: 'welcome',
  role: 'model',
  text: 'Hello! I am the All-Rounder AI Creator for All-in-One Smart Tools. Ask me anything in English or Hindi — instant hashtags, tags, study concepts, coding, applications, resume help, YouTube scripts, or travel planning. Your answers stay saved here until you clear them.',
  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const STARTER_PROMPTS = [
  'Generate viral hashtags for fitness reels in Hindi',
  'Generate YouTube tags for SSC CGL exam preparation',
  'Write a leave application in Hindi for college',
  'Create a 3-day Jaipur travel itinerary with estimated budget',
];

function loadChatMessages(): ChatMsg[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [DEFAULT_WELCOME_MSG];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_WELCOME_MSG];
  } catch {
    return [DEFAULT_WELCOME_MSG];
  }
}

export function AiCreatorChatPanel({ embedded = false }: { embedded?: boolean }) {
  const { firebaseUser, aiConfigured, settings, language, navigate, showToast } = useApp();
  const [messages, setMessages] = useState<ChatMsg[]>(loadChatMessages);
  const [input, setInput] = useState('');
  const [chatLang, setChatLang] = useState<'auto' | 'en' | 'hi'>(language === 'hi' ? 'hi' : 'auto');
  const [stepByStep, setStepByStep] = useState(true);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{ name: string; mimeType: string; base64Data: string } | null>(null);
  const [serviceError, setServiceError] = useState<{ message: string; externalUrl?: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  const sendMessage = async (promptOverride?: string, regenerate = false) => {
    const promptText = (promptOverride ?? input).trim();
    if (!promptText || loading) return;
    setServiceError(null);

    const userMsg: ChatMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: promptText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = regenerate ? messages.slice(0, -1) : [...messages, userMsg];
    if (!regenerate) {
      setMessages(nextHistory);
      setInput('');
    }

    // Sub-1-second instant shortcut for hashtag / tag requests when no file is attached
    const lowerPrompt = promptText.toLowerCase();
    if (!attachment && !regenerate && /\b(hashtag|hashtags|hastag|hastags|youtube tags?|seo tags?|tags? for|keywords? for)\b/.test(lowerPrompt)) {
      const cleanedTopic = promptText
        .replace(/\b(generate|give me|create|make|viral|best|top|youtube|instagram|seo|hashtags?|hastags?|tags?|keywords?|for|in hindi|in english|please|banao|do)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim() || promptText;
      const langChoice = chatLang === 'hi' || /hindi|hinglish/i.test(promptText) ? 'Hindi' : 'English';
      const wantsTags = /\b(tags?|keywords?)\b/.test(lowerPrompt);
      const wantsHashtags = /\b(hashtag|hashtags|hastag|hastags)\b/.test(lowerPrompt) || !wantsTags;
      const parts: string[] = [];
      if (wantsHashtags) {
        parts.push(`Instant Hashtags for "${cleanedTopic}":\n${generateHashtagsInstant(cleanedTopic, langChoice).join(' ')}`);
      }
      if (wantsTags) {
        parts.push(`Instant SEO / Video Tags for "${cleanedTopic}":\n${generateTagsInstant(cleanedTopic, langChoice).join(', ')}`);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: `${parts.join('\n\n')}\n\n(Generated instantly in < 0.05s · Saved automatically — tap Copy below!)`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      return;
    }

    setLoading(true);

    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptText,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
          language: chatLang,
          stepByStep,
          uid: firebaseUser?.uid || null,
          attachment: attachment ? { mimeType: attachment.mimeType, base64Data: attachment.base64Data } : undefined,
        }),
      });
      const data = await resp.json();

      if (!resp.ok) {
        if (data.code === 'SERVICE_NOT_CONNECTED') {
          setServiceError({
            message: data.error || 'AI service is not connected.',
            externalUrl: data.externalUrl || settings.ai_external_fallback_url,
          });
        } else {
          showToast(data.error || 'AI request failed.', 'error');
        }
        return;
      }

      setAttachment(null);
      setMessages((prev) => [
        ...(regenerate ? prev.slice(0, -1) : prev),
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: data.reply || 'No response received.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      showToast('Network error contacting AI Creator.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Voice input is not supported in this browser. Please type your question.', 'info');
      return;
    }

    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    rec.lang = chatLang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInput((prev) => `${prev ? `${prev} ` : ''}${transcript}`);
    };
    rec.start();
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast('Please select an image or PDF smaller than 3 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64Data = result.split(',')[1] || '';
      setAttachment({ name: file.name, mimeType: file.type || 'application/octet-stream', base64Data });
    };
    reader.readAsDataURL(file);
  };

  const copyText = async (id: string, text: string) => {
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedId(id);
      showToast('Copied to clipboard!', 'success');
      window.setTimeout(() => setCopiedId(null), 1800);
    } else {
      showToast('Could not copy to clipboard.', 'error');
    }
  };

  const resetChat = () => {
    setMessages([DEFAULT_WELCOME_MSG]);
    localStorage.removeItem(CHAT_STORAGE_KEY);
    setAttachment(null);
    setServiceError(null);
  };

  const lastUserPrompt = [...messages].reverse().find((m) => m.role === 'user')?.text;

  return (
    <div className={`flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden ${embedded ? 'h-[620px]' : 'h-full'}`}>
      {/* Toolbar */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-slate-900">All-Rounder AI Creator</p>
            <p className="text-[11px] text-slate-500">Hindi &amp; English · Clean Step-by-Step Answers</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={chatLang}
            onChange={(e) => setChatLang(e.target.value as 'auto' | 'en' | 'hi')}
            className="text-xs font-medium bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700"
            aria-label="Response language"
          >
            <option value="auto">Auto Language</option>
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>

          <button
            type="button"
            onClick={() => setStepByStep((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
              stepByStep ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            Step-by-Step
          </button>

          <button
            type="button"
            onClick={resetChat}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-600 hover:text-slate-900"
            title="Start New Chat"
          >
            <Plus className="w-3.5 h-3.5" />
            New Chat
          </button>
        </div>
      </div>

      {/* Service Not Connected Notice (Honest External Redirect) */}
      {(!aiConfigured || serviceError) && (
        <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <span>{serviceError?.message || 'AI API is currently not connected. You can use an external AI service.'}</span>
          <a
            href={serviceError?.externalUrl || settings.ai_external_fallback_url || 'https://gemini.google.com/'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1 font-semibold bg-amber-600 text-white rounded-md hover:bg-amber-700"
          >
            Use External AI Service
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
              }`}
            >
              <div>{msg.text}</div>
              <div className="mt-2 pt-1.5 border-t border-slate-200/20 flex items-center justify-between gap-3 text-[11px] opacity-75">
                <span>{msg.time}</span>
                {msg.role === 'model' && msg.id !== 'welcome' && (
                  <button
                    type="button"
                    onClick={() => copyText(msg.id, msg.text)}
                    className="inline-flex items-center gap-1 hover:opacity-100"
                  >
                    {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedId === msg.id ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500">
              Thinking and preparing your clean answer...
            </div>
          </div>
        )}

        {messages.length === 1 && (
          <div className="pt-2 space-y-2">
            <p className="text-xs font-semibold text-slate-500">Try asking:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STARTER_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendMessage(p)}
                  className="text-left text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5 hover:border-blue-400 hover:text-blue-700 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => navigate('/category/pdf-tools')} className="text-xs text-blue-600 hover:underline">
                Open PDF Tools
              </button>
              <span className="text-slate-300">·</span>
              <button type="button" onClick={() => navigate('/category/govt-schemes')} className="text-xs text-blue-600 hover:underline">
                Govt Schemes
              </button>
              <span className="text-slate-300">·</span>
              <button type="button" onClick={() => navigate('/tool/resume-builder')} className="text-xs text-blue-600 hover:underline">
                Resume Builder
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Input Composer */}
      <div className="p-3 bg-white border-t border-slate-200 space-y-2">
        {attachment && (
          <div className="flex items-center justify-between px-3 py-1.5 bg-blue-50 text-blue-800 rounded-lg text-xs">
            <span className="truncate">Attached: {attachment.name}</span>
            <button type="button" onClick={() => setAttachment(null)} className="ml-2 hover:text-blue-950">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={handleFileAttach}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            title="Attach image or PDF"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`p-2 rounded-lg transition-colors ${
              listening ? 'bg-rose-100 text-rose-600' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Voice Input"
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask any question in English or Hindi..."
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <button
            type="button"
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        {messages.length > 1 && (
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            {lastUserPrompt ? (
              <button
                type="button"
                onClick={() => sendMessage(lastUserPrompt, true)}
                disabled={loading}
                className="inline-flex items-center gap-1 hover:text-slate-800"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate Answer
              </button>
            ) : (
              <span />
            )}
            <button type="button" onClick={resetChat} className="inline-flex items-center gap-1 hover:text-rose-600">
              <Trash2 className="w-3.5 h-3.5" />
              Clear Conversation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function FloatingAiAssistant() {
  const { aiAssistantOpen, setAiAssistantOpen, route } = useApp();
  if (route.startsWith('/admin')) return null;

  return (
    <>
      {!aiAssistantOpen && (
        <button
          type="button"
          onClick={() => setAiAssistantOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-blue-600 rounded-xl shadow-lg hover:bg-blue-700 transition-transform hover:-translate-y-0.5"
          aria-label="Open All-Rounder AI Assistant"
        >
          <Bot className="w-5 h-5" />
          <span>AI Assistant</span>
        </button>
      )}

      {aiAssistantOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[440px] h-[580px] max-h-[82vh] shadow-2xl rounded-xl flex flex-col">
          <div className="flex items-center justify-end mb-1.5">
            <button
              type="button"
              onClick={() => setAiAssistantOpen(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
              Close AI Assistant
            </button>
          </div>
          <div className="flex-1 min-h-0">
            <AiCreatorChatPanel />
          </div>
        </div>
      )}
    </>
  );
}
