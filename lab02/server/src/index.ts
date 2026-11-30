import cors from 'cors';
import express from 'express';
import tasksRouter from './routes/tasks.js';

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/tasks', tasksRouter);

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
