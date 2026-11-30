import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  handleCheckRewrite,
  handleCoachFeedback,
  handleTranslateKo,
} from './shared/coachService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/coach-feedback', async (req, res) => {
    const result = await handleCoachFeedback(req.body);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/check-rewrite', async (req, res) => {
    const result = await handleCheckRewrite(req.body);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/translate-ko', async (req, res) => {
    const result = await handleTranslateKo(req.body);
    res.status(result.status).json(result.payload);
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch {
      if (fs.existsSync(distPath)) {
        app.use(express.static(distPath));
        app.get('*', (_req, res) => {
          res.sendFile(path.join(distPath, 'index.html'));
        });
      }
    }
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Write Right! server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
