import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

interface RekapRow {
  id: string;
  n: string;
  k: string;
  a: number | null;
  p: number | null;
  b: number;
  t: number;
  iman: number | null;
  islam: number | null;
  refHabit: string;
  ts: number;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'rekap.json');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const DIST_INDEX = path.join(DIST_DIR, 'index.html');

function ensureDataFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  }
}

function clampScore(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function readRows(): RekapRow[] {
  try {
    ensureDataFile();
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: sanitizeText(item.id, 64) || crypto.randomUUID(),
        n: sanitizeText(item.n, 120),
        k: sanitizeText(item.k, 60),
        a: clampScore(item.a),
        p: clampScore(item.p),
        b: clampScore(item.b) ?? 0,
        t: clampScore(item.t) ?? 75,
        iman: clampScore(item.iman),
        islam: clampScore(item.islam),
        refHabit: sanitizeText(item.refHabit, 300),
        ts: Number.isFinite(Number(item.ts)) ? Number(item.ts) : Date.now(),
      }))
      .sort((x, y) => x.ts - y.ts);
  } catch {
    return [];
  }
}

function writeRows(rows: RekapRow[]): void {
  ensureDataFile();
  const tempFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(rows, null, 2), 'utf8');
  fs.renameSync(tempFile, DATA_FILE);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/rekap', (_req, res) => {
    const rows = readRows();
    res.json({ rows });
  });

  app.post('/api/rekap', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Data tidak valid.' });
      return;
    }

    const nama = sanitizeText(body.n, 120);
    const bScore = clampScore(body.b);

    if (!nama) {
      res.status(400).json({ error: 'Nama peserta didik wajib diisi.' });
      return;
    }
    if (bScore === null) {
      res.status(400).json({ error: 'Nilai evaluasi akhir wajib diisi.' });
      return;
    }

    const newRow: RekapRow = {
      id: crypto.randomUUID(),
      n: nama,
      k: sanitizeText(body.k, 60),
      a: clampScore(body.a),
      p: clampScore(body.p),
      b: bScore,
      t: clampScore(body.t) ?? 75,
      iman: clampScore(body.iman),
      islam: clampScore(body.islam),
      refHabit: sanitizeText(body.refHabit, 300),
      ts: Number.isFinite(Number(body.ts)) ? Number(body.ts) : Date.now(),
    };

    const rows = readRows();
    if (rows.length >= 2000) {
      res.status(400).json({ error: 'Batas maksimum rekap tercapai. Unduh CSV lalu bersihkan rekap lama.' });
      return;
    }

    rows.push(newRow);
    writeRows(rows);
    res.status(201).json({ row: newRow });
  });

  app.delete('/api/rekap', (_req, res) => {
    writeRows([]);
    res.json({ ok: true });
  });

  app.delete('/api/rekap/:id', (req, res) => {
    const targetId = sanitizeText(req.params.id, 64);
    if (!targetId) {
      res.status(400).json({ error: 'ID tidak valid.' });
      return;
    }
    const rows = readRows().filter((row) => row.id !== targetId);
    writeRows(rows);
    res.json({ ok: true });
  });

  const isDev =
    process.env.NODE_ENV !== 'production' &&
    (process.env.npm_lifecycle_event === 'dev' ||
      process.argv.some((arg) => arg.includes('tsx')) ||
      !fs.existsSync(DIST_INDEX));

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(DIST_INDEX);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
