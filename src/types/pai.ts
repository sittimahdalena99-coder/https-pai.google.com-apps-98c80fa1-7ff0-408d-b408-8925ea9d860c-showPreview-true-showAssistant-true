export type IndicatorKey = 'iman' | 'islam';

export interface MaterialItem {
  title: string;
  description: string;
  arabic?: string;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  indicator: IndicatorKey;
}

export interface PracticeItem {
  statement: string;
  rukunIndex: number;
}

export interface IndicatorCounts {
  iman: [number, number];
  islam: [number, number];
}

export interface ReflectionData {
  understood: string;
  difficult: string;
  habit: string;
}

export interface StudentSession {
  hadir: {
    nama: string;
    kelas: string;
  } | null;
  evalAwal: number | null;
  evalAkhir: number | null;
  refleksi: ReflectionData | null;
  praktik: number | null;
  indikator: IndicatorCounts | null;
  done: Record<number, boolean>;
}

export interface RekapRow {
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
