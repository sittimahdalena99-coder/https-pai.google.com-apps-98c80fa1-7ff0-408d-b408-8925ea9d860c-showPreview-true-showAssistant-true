import type { RekapRow } from '../types/pai';

const LOCAL_STORAGE_KEY = 'pai_rekap';
const THEME_STORAGE_KEY = 'pai_theme';

export function normalizeRow(raw: Partial<RekapRow> & Record<string, unknown>): RekapRow {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `${raw.ts ?? Date.now()}-${String(raw.n ?? '')}`,
    n: String(raw.n ?? ''),
    k: String(raw.k ?? ''),
    a: raw.a === null || raw.a === undefined ? null : Number(raw.a),
    p: raw.p === null || raw.p === undefined ? null : Number(raw.p),
    b: Number(raw.b) || 0,
    t: Number(raw.t) || 75,
    iman: raw.iman === null || raw.iman === undefined ? null : Number(raw.iman),
    islam: raw.islam === null || raw.islam === undefined ? null : Number(raw.islam),
    refHabit: typeof raw.refHabit === 'string' ? raw.refHabit : '',
    ts: Number(raw.ts) || 0,
  };
}

export function loadLocalRows(): RekapRow[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeRow(item)).sort((x, y) => x.ts - y.ts);
  } catch {
    return [];
  }
}

export function saveLocalRows(rows: RekapRow[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function clearLocalRows(): void {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore storage errors silently
  }
}

export function loadSavedTheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function persistTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}

function escapeCsvCell(value: string | number | null | undefined): string {
  let str = String(value ?? '');
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function downloadRekapCsv(rows: RekapRow[]): boolean {
  if (!rows.length) return false;
  const header = 'No,Nama,Kelas,Awal,Praktik,Akhir,Rukun Iman,Rukun Islam,KKTP,Status,Kebiasaan Baik\n';
  const body = rows
    .map((r, index) =>
      [
        index + 1,
        escapeCsvCell(r.n),
        escapeCsvCell(r.k),
        escapeCsvCell(r.a),
        escapeCsvCell(r.p),
        r.b,
        escapeCsvCell(r.iman),
        escapeCsvCell(r.islam),
        r.t,
        r.b >= r.t ? 'Tercapai' : 'Belum',
        escapeCsvCell(r.refHabit),
      ].join(',')
    )
    .join('\n');

  const csvContent = `\ufeff${header}${body}\n`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'rekap-pai.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}
