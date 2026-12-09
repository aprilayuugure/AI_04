import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import tasksRouter from './routes/tasks.js';

const app = express();

const allowedOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

app.use(cors({ origin: [allowedOrigin] }));
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/tasks', tasksRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err);

  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: unknown }).type === 'entity.too.large'
  ) {
    res.status(413).json({ error: 'Payload too large' });
    return;
  }

  res.status(500).json({ error: 'Internal server error' });
});

export default app;
