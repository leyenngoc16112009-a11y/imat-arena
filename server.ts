import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const ALLOWED_MODELS = new Set(['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-pro']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'text/plain',
  'text/csv',
]);

let cachedClient = null;
let cachedKey = '';

function getServerGeminiKey() {
  return (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
}

function getGeminiClient() {
  const apiKey = getServerGeminiKey();
  if (!apiKey) {
    return null;
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

function resolveModelCandidates(requestedModel) {
  let clean = typeof requestedModel === 'string' ? requestedModel.trim() : '';
  if (clean === 'gemini-2.5-flash-lite') clean = 'gemini-3.5-flash-lite';
  if (clean && ALLOWED_MODELS.has(clean)) {
    const fallbacks = DEFAULT_MODELS.filter((m) => m !== clean);
    return [clean, ...fallbacks];
  }
  return [...DEFAULT_MODELS];
}

function sanitizeExtraParts(extraParts) {
  if (!Array.isArray(extraParts)) return [];
  const validParts = [];
  for (const part of extraParts.slice(0, 6)) {
    if (!part || typeof part !== 'object') continue;
    if (part.inlineData && typeof part.inlineData === 'object') {
      const mimeType = String(part.inlineData.mimeType || '').trim().toLowerCase();
      const data = typeof part.inlineData.data === 'string' ? part.inlineData.data.trim() : '';
      if (ALLOWED_MIME_TYPES.has(mimeType) && data.length > 0 && data.length <= 24 * 1024 * 1024) {
        validParts.push({ inlineData: { mimeType, data } });
      }
    } else if (typeof part.text === 'string' && part.text.trim()) {
      validParts.push({ text: part.text.slice(0, 120000) });
    }
  }
  return validParts;
}

function extractUpstreamStatus(err) {
  const status = Number(err?.status || err?.statusCode || err?.code);
  if (Number.isInteger(status) && status >= 400 && status < 600) return status;
  const msg = String(err?.message || '');
  if (/\b429\b|RESOURCE_EXHAUSTED/i.test(msg)) return 429;
  if (/\b403\b|PERMISSION_DENIED/i.test(msg)) return 403;
  if (/\b401\b|UNAUTHENTICATED/i.test(msg)) return 401;
  if (/\b400\b|API_KEY_INVALID|INVALID_ARGUMENT/i.test(msg)) return 400;
  if (/\b404\b|NOT_FOUND/i.test(msg)) return 404;
  if (/\b503\b|UNAVAILABLE/i.test(msg)) return 503;
  return 502;
}

function extractUpstreamMessage(err) {
  const raw = String(err?.message || err || '').trim();
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return String(parsed.error.message);
  } catch (_) {}
  return raw;
}

function formatServerGeminiError(status, detail) {
  const safeDetail = String(detail || '')
    .replace(/AIza[0-9A-Za-z_-]{10,}|AQ\.[0-9A-Za-z._-]{10,}/g, '[redacted]')
    .slice(0, 400);
  return `HTTP ${status}: ${safeDetail || 'Không thể kết nối tới Google Gemini API.'}`;
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '25mb' }));

  // Health & Gemini availability check (never exposes secrets)
  app.get('/api/gemini/status', (_req, res) => {
    const configured = Boolean(getServerGeminiKey());
    res.json({
      configured,
      defaultModel: DEFAULT_MODELS[0],
      models: Array.from(ALLOWED_MODELS),
    });
  });

  // Server-side Gemini content generation (text + multimodal PDF/image + JSON mode)
  app.post('/api/gemini/generate', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'HTTP 503: Máy chủ chưa cấu hình GEMINI_API_KEY (Settings > Secrets). Bạn cũng có thể dán Gemini API Key cá nhân trong Cài đặt để chạy trực tiếp.',
        status: 503,
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const systemInstruction = typeof body.systemInstruction === 'string' ? body.systemInstruction.trim().slice(0, 12000) : '';
    const expectJson = Boolean(body.expectJson);
    const extraParts = sanitizeExtraParts(body.extraParts);

    if (!prompt && extraParts.length === 0) {
      res.status(400).json({ error: 'HTTP 400: Thiếu nội dung prompt gửi tới Gemini.', status: 400 });
      return;
    }
    if (prompt.length > 200000) {
      res.status(413).json({ error: 'HTTP 413: Nội dung prompt quá dài (tối đa 200.000 ký tự).', status: 413 });
      return;
    }

    const userParts = prompt ? [...extraParts, { text: prompt }] : extraParts;
    const config = {};
    if (systemInstruction) config.systemInstruction = systemInstruction;
    if (expectJson) config.responseMimeType = 'application/json';

    const candidates = resolveModelCandidates(body.model);
    const MAX_OVERLOAD_RETRIES = 2;
    const RETRY_DELAY_MS = 1500;
    let lastStatus = 502;
    let lastDetail = '';

    for (const model of candidates) {
      let fatalAuth = false;
      for (let retryAttempt = 0; retryAttempt <= MAX_OVERLOAD_RETRIES; retryAttempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts: userParts }],
            config,
          });
          const parts = response?.candidates?.[0]?.content?.parts;
          const assembledParts = Array.isArray(parts)
            ? parts
                .filter((p) => p && typeof p.text === 'string' && !p.thought)
                .map((p) => p.text)
                .join('')
                .trim()
            : '';
          const text = assembledParts || (typeof response?.text === 'string' ? response.text.trim() : '');
          if (!text) {
            const finishReason = response?.candidates?.[0]?.finishReason || response?.promptFeedback?.blockReason || 'NO_TEXT_CANDIDATE';
            lastStatus = 502;
            lastDetail = `Model ${model} không trả về văn bản (finishReason: ${finishReason}).`;
            break;
          }
          res.json({ text, model });
          return;
        } catch (err) {
          lastStatus = extractUpstreamStatus(err);
          lastDetail = extractUpstreamMessage(err);
          if ((lastStatus === 429 || lastStatus === 503) && retryAttempt < MAX_OVERLOAD_RETRIES) {
            await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
            continue;
          }
          // Stop immediately on invalid key / auth errors; allow fallback on 429/503/404
          if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) {
            fatalAuth = true;
          }
          break;
        }
      }
      if (fatalAuth) break;
    }

    res.status(lastStatus).json({
      error: formatServerGeminiError(lastStatus, lastDetail),
      status: lastStatus,
    });
  });

  // Server-side SSE streaming endpoint (if client requests streaming generation)
  app.post('/api/gemini/stream', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Máy chủ chưa được cấu hình GEMINI_API_KEY. Hãy kiểm tra khóa API trong Settings > Secrets.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const systemInstruction = typeof body.systemInstruction === 'string' ? body.systemInstruction.trim().slice(0, 12000) : '';
    const extraParts = sanitizeExtraParts(body.extraParts);

    if (!prompt && extraParts.length === 0) {
      res.status(400).json({ error: 'Thiếu nội dung prompt gửi tới Gemini.' });
      return;
    }
    if (prompt.length > 200000) {
      res.status(413).json({ error: 'Nội dung prompt quá dài (tối đa 200.000 ký tự).' });
      return;
    }

    const userParts = prompt ? [...extraParts, { text: prompt }] : extraParts;
    const config = {};
    if (systemInstruction) config.systemInstruction = systemInstruction;

    const model = resolveModelCandidates(body.model)[0];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents: [{ role: 'user', parts: userParts }],
        config,
      });
      for await (const chunk of stream) {
        if (chunk?.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text, model })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true, model })}\n\n`);
      res.end();
    } catch (err) {
      const status = extractUpstreamStatus(err);
      res.write(`data: ${JSON.stringify({ error: formatServerGeminiError(status, err?.message) })}\n\n`);
      res.end();
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'custom',
    });
    app.use(express.static(path.resolve(__dirname, 'public')));
    app.use(vite.middlewares);
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(__dirname, 'index.html'));
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IMAT Study Arena server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
