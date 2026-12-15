import { GoogleGenAI } from '@google/genai';

export const AI_SYSTEM_RULES = `You are the All-Rounder AI Creator for All-in-One Smart Tools (serving users in India and worldwide).
Follow these strict rules in every response:
1. Understand the user's question carefully and reply in the same language the user used (English, Hindi, Hinglish, or any requested Indian/global language).
2. Provide clear, accurate, detailed explanations in simple, easy-to-understand language.
3. Give numbered step-by-step instructions whenever a process or tutorial is asked.
4. Provide practical examples and mention important precautions where relevant.
5. Never invent official government deadlines, fake vacancy counts, or fake URLs. If an official deadline or portal is uncertain, advise checking the official .gov.in or institutional website.
6. STRICT CLEAN PLAIN-TEXT FORMATTING RULE (MANDATORY):
   - Output ONLY clean, polished, human-readable plain text.
   - NEVER use Markdown symbols such as *, **, ***, #, ##, ###, _, __, ~~, backticks, or --- / === divider lines.
   - NEVER use decorative or repeated symbols such as ******, //////, ??????, &&&, #########, or //.
   - Write headings in clean plain text followed by a colon or on their own line (for example: "Introduction" or "1. Key Benefits").
   - Use numbered lists (1., 2., 3.) or clean dot bullets (• ) instead of * or -.
   - Write "and" instead of & or &&&, and never repeat question marks (use at most a single ? only at the end of a real question).
   - Only include #hashtag words if the user explicitly asks for hashtags, and only include code syntax if the user is using the AI Code Generator.`;

function getClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface SanitizeOptions {
  toolSlug?: string;
  allowHashtags?: boolean;
  isCode?: boolean;
  isJson?: boolean;
}

export function sanitizeOutput(text: string, options: SanitizeOptions = {}): string {
  if (!text) return '';

  // Keep valid JSON responses intact for structured MCQ quiz parser
  if (options.isJson) {
    return text.trim();
  }

  // For AI Code Generator, preserve valid code syntax while still stripping decorative symbol spam
  if (options.isCode) {
    return text
      .replace(/\*{4,}/g, '')
      .replace(/#{4,}/g, '')
      .replace(/&{3,}/g, '')
      .replace(/\?{3,}/g, '?')
      .replace(/(?<!https?:)\/{4,}/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  let cleaned = text.replace(/\r\n/g, '\n');

  // Remove markdown code fences and inline backticks
  cleaned = cleaned.replace(/```[a-zA-Z0-9_-]*\n?/g, '').replace(/`+/g, '');

  // Remove standalone divider lines made of *, #, /, -, _, =, ~, ?, &
  cleaned = cleaned.replace(/^[ \t]*[\*\#\/\-\_\=\~\?\&]{2,}[ \t]*$/gm, '');

  // Convert Markdown bullet lines (* item or - item) into clean dot bullets
  cleaned = cleaned.replace(/^[ \t]*[\*\-][ \t]+/gm, '• ');

  // Remove Markdown heading hashes (e.g. "### Heading" -> "Heading")
  cleaned = cleaned.replace(/^[ \t]*#{1,6}[ \t]+/gm, '');

  // Remove all asterisks (*, **, ***, ******)
  cleaned = cleaned.replace(/\*+/g, '');

  // Remove repeated hash symbols (##, ###, #########)
  cleaned = cleaned.replace(/#{2,}/g, '');

  // Unless hashtags are explicitly requested, remove any remaining '#' symbols
  if (!options.allowHashtags) {
    cleaned = cleaned.replace(/#/g, '');
  } else {
    // Even when hashtags are allowed, remove standalone '#' not attached to a word
    cleaned = cleaned.replace(/#(?![\p{L}\p{N}])/gu, '');
  }

  // Remove repeated slashes (//, ///, //////) while preserving http:// and https:// URLs
  cleaned = cleaned.replace(/(?<!https?:)\/{2,}/g, ' ');
  // Remove decorative standalone slash separators like " / " or leading/trailing slashes on lines
  cleaned = cleaned.replace(/^[ \t]*\/+[ \t]*/gm, '').replace(/[ \t]*\/+[ \t]*$/gm, '');

  // Remove repeated ampersands (&&, &&&, &&&&) and replace standalone " & " with " and "
  cleaned = cleaned.replace(/&{2,}/g, ' ');
  cleaned = cleaned.replace(/[ \t]+&[ \t]+/g, ' and ');

  // Collapse repeated question marks (??, ???, ??????) into a single '?' and remove stray lines of '?'
  cleaned = cleaned.replace(/\?{2,}/g, '?');
  cleaned = cleaned.replace(/^[ \t]*\?+[ \t]*$/gm, '');

  // Remove markdown underline/strikethrough/divider spam (__, ---, ===, ~~~)
  cleaned = cleaned
    .replace(/__([^_\n]+)__/g, '$1')
    .replace(/_{2,}/g, '')
    .replace(/~{2,}/g, '')
    .replace(/-{3,}/g, '')
    .replace(/={3,}/g, '');

  // Tidy whitespace without breaking intentional paragraphs
  cleaned = cleaned
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return cleaned;
}

export function isGeminiConfigured(): boolean {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

export async function generateAiText(params: {
  prompt: string;
  systemExtra?: string;
  history?: Array<{ role: 'user' | 'model'; text: string }>;
  attachment?: { mimeType: string; base64Data: string };
  sanitizeOptions?: SanitizeOptions;
}): Promise<{ ok: true; text: string } | { ok: false; code: string; error: string }> {
  const ai = getClient();
  if (!ai) {
    return {
      ok: false,
      code: 'SERVICE_NOT_CONNECTED',
      error: 'AI API key is not configured on the server.',
    };
  }

  try {
    const systemInstruction = params.systemExtra
      ? `${AI_SYSTEM_RULES}\n\nAdditional Tool Context:\n${params.systemExtra}`
      : AI_SYSTEM_RULES;

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

    if (params.history && params.history.length > 0) {
      const historyBlock = params.history
        .slice(-10)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
        .join('\n\n');
      parts.push({ text: `Previous conversation:\n${historyBlock}\n\nCurrent user message:\n${params.prompt}` });
    } else {
      parts.push({ text: params.prompt });
    }

    if (params.attachment?.base64Data && params.attachment?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: params.attachment.mimeType,
          data: params.attachment.base64Data,
        },
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction,
      },
    });

    const rawText = response.text || '';
    return { ok: true, text: sanitizeOutput(rawText, params.sanitizeOptions) };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      code: 'AI_REQUEST_FAILED',
      error: msg,
    };
  }
}

export async function generateAiSpeech(params: {
  text: string;
  voiceName?: string;
}): Promise<{ ok: true; audioBase64: string; mimeType: string } | { ok: false; code: string; error: string }> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return { ok: false, code: 'SERVICE_NOT_CONNECTED', error: 'AI API key is not configured.' };
  }

  try {
    const ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [{ parts: [{ text: params.text.slice(0, 1200) }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: params.voiceName || 'Kore',
            },
          },
        },
      },
    });

    const audioPart = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!audioPart?.data) {
      return { ok: false, code: 'NO_AUDIO', error: 'No audio returned by TTS model.' };
    }
    return {
      ok: true,
      audioBase64: audioPart.data,
      mimeType: audioPart.mimeType || 'audio/wav',
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, code: 'TTS_FAILED', error: msg };
  }
}
