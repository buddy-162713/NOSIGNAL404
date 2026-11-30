import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_SPA_ROUTES = new Set([
  '/',
  '/index.html',
  '/home',
  '/crimson-house',
  '/ashen-fog',
  '/blood-terminal',
  '/audio-lab',
  '/video-studio',
]);

async function createServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '25mb' }));

  let vite: import('vite').ViteDevServer | null = null;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
  }

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', signal: '104.4 MHz' });
  });

  app.post('/api/animate-video', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const { imageBase64, mimeType, prompt, aspectRatio, duration } = req.body ?? {};
      if (typeof imageBase64 !== 'string' || imageBase64.length < 16) {
        return res.status(400).json({ error: 'Please upload a valid image.' });
      }

      const safeMime =
        mimeType === 'image/png' || mimeType === 'image/webp' || mimeType === 'image/jpeg'
          ? mimeType
          : 'image/jpeg';
      const safeAspect = aspectRatio === '9:16' ? '9:16' : '16:9';
      const safeDuration =
        duration === '5s' || duration === '8s' || duration === '10s' ? duration : '6s';
      const safePrompt =
        typeof prompt === 'string' && prompt.trim().length > 0
          ? prompt.trim().slice(0, 1200)
          : 'Bring this eerie horror scene to life with subtle flickering warm lamp light, drifting fog, and a sudden unsettling twitch from the spectral figure in the shadows.';

      const ai = new GoogleGenAI({ apiKey });
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            {
              type: 'image',
              mime_type: safeMime,
              data: imageBase64,
            },
            {
              type: 'text',
              text: safePrompt,
            },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: safeAspect,
            duration: safeDuration,
            resolution: '720p',
          },
        },
        { timeout: 300000 }
      );

      const videoPart = interaction.output_video;
      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        return res.status(502).json({
          error: 'The model completed without returning a video output.',
        });
      }

      let videoBase64 = videoPart.data ?? '';
      const outMime = videoPart.mime_type || 'video/mp4';

      if (!videoBase64 && videoPart.uri) {
        const dlRes = await fetch(videoPart.uri, {
          headers: { 'x-goog-api-key': apiKey },
        });
        if (dlRes.ok) {
          const buf = Buffer.from(await dlRes.arrayBuffer());
          videoBase64 = buf.toString('base64');
        }
      }

      return res.status(200).json({
        videoBase64,
        mimeType: outMime,
        aspectRatio: safeAspect,
        videoUri: videoPart.uri ?? null,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Video generation failed unexpectedly.';
      console.error('animate-video error:', msg);
      return res.status(500).json({ error: msg });
    }
  });

  app.use(async (req, res, next) => {
    if (req.method !== 'GET') {
      return next();
    }

    const reqPath = req.path;

    // Never hijack static asset paths that actually failed to resolve
    if (/\.[a-zA-Z0-9]+$/.test(reqPath) && reqPath !== '/index.html') {
      return res.status(404).type('text/plain').send('404 Asset Not Found');
    }

    try {
      const templatePath = isProd
        ? path.resolve(__dirname, 'dist/index.html')
        : path.resolve(__dirname, 'index.html');

      let html = fs.readFileSync(templatePath, 'utf-8');
      if (vite) {
        html = await vite.transformIndexHtml(req.originalUrl, html);
      }

      const isKnownRoute = VALID_SPA_ROUTES.has(reqPath);
      const statusCode = isKnownRoute ? 200 : 404;

      res.status(statusCode).set({ 'Content-Type': 'text/html' }).end(html);
    } catch (err) {
      if (vite && err instanceof Error) {
        vite.ssrFixStacktrace(err);
      }
      next(err);
    }
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`NO SIGNAL 404 server listening on http://0.0.0.0:${port}`);
  });
}

createServer();
