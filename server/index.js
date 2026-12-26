import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT) || 3001;
const production = process.argv.includes('--production');
const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const elevenLabsApiKey = (
  process.env.ELEVENLABS_API_KEY || process.env.VITE_ELEVENLABS_API_KEY || ''
).trim();
const elevenLabsVoiceId = (
  process.env.ELEVENLABS_VOICE_ID || process.env.VITE_ELEVENLABS_VOICE_ID || ''
).trim();
const rateLimitWindowMs = 5 * 60 * 1000;
const rateLimitMaxRequests = 20;
const requestsByIp = new Map();

app.disable('x-powered-by');
app.use(express.json({ limit: '5kb' }));

app.post('/api/tts', async (req, res) => {
  const origin = req.get('origin');
  if (!origin || new URL(origin).host !== req.get('host')) {
    return res.status(403).json({ error: 'Request origin is not allowed' });
  }

  const now = Date.now();
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const rateLimit = requestsByIp.get(ip);
  if (!rateLimit || now - rateLimit.startedAt >= rateLimitWindowMs) {
    requestsByIp.set(ip, { startedAt: now, count: 1 });
  } else if (rateLimit.count >= rateLimitMaxRequests) {
    return res.status(429).json({ error: 'Too many speech requests; try again shortly' });
  } else {
    rateLimit.count += 1;
  }

  if (!elevenLabsApiKey || !elevenLabsVoiceId) {
    return res.status(503).json({ error: 'Text-to-speech is not configured' });
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 1200) {
    return res.status(400).json({ error: 'Text must be between 1 and 1200 characters' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(elevenLabsVoiceId)}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': elevenLabsApiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg'
        },
        signal: controller.signal,
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.78,
            style: 0.35,
            use_speaker_boost: true
          }
        })
      }
    );

    if (!upstream.ok) {
      let errorCategory = 'unknown';
      try {
        const upstreamError = await upstream.json();
        errorCategory = upstreamError?.detail?.status || upstreamError?.detail?.type || errorCategory;
      } catch {
        // Do not log provider response bodies or credentials.
      }
      console.warn(`ElevenLabs returned HTTP ${upstream.status} (${errorCategory})`);
      const status = upstream.status === 429 ? 429 : 502;
      return res.status(status).json({ error: 'ElevenLabs could not generate speech' });
    }

    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.includes('audio')) {
      return res.status(502).json({ error: 'ElevenLabs returned an invalid audio response' });
    }

    const audio = Buffer.from(await upstream.arrayBuffer());
    if (audio.length > 12 * 1024 * 1024) {
      return res.status(502).json({ error: 'Generated audio is too large' });
    }

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(audio.length),
      'Cache-Control': 'no-store'
    });
    return res.send(audio);
  } catch (error) {
    const status = error.name === 'AbortError' ? 504 : 502;
    return res.status(status).json({ error: 'Text-to-speech service is unavailable' });
  } finally {
    clearTimeout(timeout);
  }
});

if (production) {
  const distPath = path.join(appRoot, 'dist');
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(port, production ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`P.A.N.D.A API listening on port ${port}`);
});
