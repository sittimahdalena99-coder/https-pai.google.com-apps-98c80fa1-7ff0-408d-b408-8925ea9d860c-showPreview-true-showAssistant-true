import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Moon,
  Sun,
} from 'lucide-react';
import {
  EVALUASI_AKHIR_QUESTIONS,
  EVALUASI_AWAL_QUESTIONS,
  LEARNING_OBJECTIVES,
  PRAKTIK_ITEMS,
  RUKUN_IMAN_ITEMS,
  RUKUN_ISLAM_ITEMS,
  RUKUN_LIST,
  STEP_NAMES,
} from './data/paiContent';
import type { RekapRow, StudentSession } from './types/pai';
import {
  clearLocalRows,
  downloadRekapCsv,
  loadLocalRows,
  loadSavedTheme,
  normalizeRow,
  persistTheme,
  saveLocalRows,
} from './utils/storage';
import { computeQuizResult, QuizPanel } from './components/QuizPanel';
import { HasilRekapSection } from './components/HasilRekapSection';

function createInitialSession(): StudentSession {
  return {
    hadir: null,
    evalAwal: null,
    evalAkhir: null,
    refleksi: null,
    praktik: null,
    indikator: null,
    done: {},
  };
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadSavedTheme());
  const [step, setStep] = useState<number>(0);
  const [session, setSession] = useState<StudentSession>(() => createInitialSession());

  // Step 1: Presensi
  const [namaInput, setNamaInput] = useState('');
  const [kelasInput, setKelasInput] = useState('');
  const [presensiMsg, setPresensiMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Step 2: Materi
  const [materiTab, setMateriTab] = useState<0 | 1>(0);

  // Step 3: Evaluasi Awal
  const [awalAnswers, setAwalAnswers] = useState<Record<number, number>>({});
  const [awalFeedback, setAwalFeedback] = useState<string[]>([]);
  const [awalCorrectCount, setAwalCorrectCount] = useState<number | null>(null);
  const [awalError, setAwalError] = useState<string | null>(null);

  // Step 4: Refleksi
  const [ref1, setRef1] = useState('');
  const [ref2, setRef2] = useState('');
  const [ref3, setRef3] = useState('');
  const [refleksiMsg, setRefleksiMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Step 5: Praktik
  const [praktikSelections, setPraktikSelections] = useState<Record<number, string>>({});
  const [praktikResult, setPraktikResult] = useState<{
    ok: boolean;
    message: string;
    score?: number;
    correct?: number;
    feedback?: string[];
  } | null>(null);

  // Step 6: Evaluasi Akhir
  const [akhirAnswers, setAkhirAnswers] = useState<Record<number, number>>({});
  const [akhirFeedback, setAkhirFeedback] = useState<string[]>([]);
  const [akhirCorrectCount, setAkhirCorrectCount] = useState<number | null>(null);
  const [akhirError, setAkhirError] = useState<string | null>(null);

  // Step 7: Hasil & Rekap
  const [kktp, setKktp] = useState<number>(75);
  const [rows, setRows] = useState<RekapRow[]>(() => loadLocalRows());
  const [storageStatus, setStorageStatus] = useState<string>('Memuat data rekap kelas...');
  const [isLoadingRows, setIsLoadingRows] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Apply light/dark theme to documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    persistTheme(theme);
  }, [theme]);

  const fetchServerRows = useCallback(async () => {
    setIsLoadingRows(true);
    try {
      const response = await fetch('/api/rekap', { cache: 'no-store' });
      if (!response.ok) throw new Error('Gagal memuat rekap');
      const data = (await response.json()) as { rows?: unknown[] };
      const serverRows = Array.isArray(data.rows)
        ? data.rows.map((item) => normalizeRow(item as Record<string, unknown>))
        : [];
      const localRows = loadLocalRows();

      // Merge server + any unsynced local rows by timestamp/name if server is empty
      const mergedMap = new Map<string, RekapRow>();
      for (const r of serverRows) {
        mergedMap.set(r.id, r);
      }
      for (const l of localRows) {
        const duplicate = serverRows.some(
          (s) => s.id === l.id || (s.ts === l.ts && s.n === l.n)
        );
        if (!duplicate) {
          mergedMap.set(l.id, l);
        }
      }
      const merged = Array.from(mergedMap.values()).sort((a, b) => a.ts - b.ts);
      setRows(merged);
      saveLocalRows(merged);
      setStorageStatus('Rekap tersimpan di basis data server dan dicadangkan di perangkat ini.');
    } catch {
      const localRows = loadLocalRows();
      setRows(localRows);
      setStorageStatus('Mode offline: rekap tersimpan di browser perangkat ini.');
    } finally {
      setIsLoadingRows(false);
    }
  }, []);

  useEffect(() => {
    void fetchServerRows();
  }, [fetchServerRows]);

  const completedCount = Object.keys(session.done).length;
  const progressPercent = Math.round((completedCount / STEP_NAMES.length) * 100);

  function goToStep(targetStep: number) {
    setStep(targetStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function markStepDone(stepIndex: number) {
    setSession((prev) => ({
      ...prev,
      done: { ...prev.done, [stepIndex]: true },
    }));
  }

  function handlePresensiSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = namaInput.trim();
    const trimmedKelas = kelasInput.trim();
    if (!trimmedName) {
      setPresensiMsg({ ok: false, text: 'Isi nama peserta didik terlebih dahulu.' });
      return;
    }
    setSession((prev) => ({
      ...prev,
      hadir: { nama: trimmedName, kelas: trimmedKelas },
      done: { ...prev.done, 0: true },
    }));
    setPresensiMsg({
      ok: true,
      text: `Hadir tercatat: ${trimmedName}${trimmedKelas ? ` (${trimmedKelas})` : ''}. Selamat belajar!`,
    });
  }

  function handleCompleteMateri() {
    markStepDone(1);
    goToStep(2);
  }

  function handleSubmitAwal() {
    const result = computeQuizResult(EVALUASI_AWAL_QUESTIONS, awalAnswers);
    if (result.missingCount > 0) {
      setAwalError(`Masih ada ${result.missingCount} soal yang belum dijawab.`);
      return;
    }
    setAwalError(null);
    setAwalFeedback(result.feedbackItems);
    setAwalCorrectCount(result.correctCount);
    setSession((prev) => ({
      ...prev,
      evalAwal: result.score,
      done: { ...prev.done, 2: true },
    }));
  }

  function handleRefleksiSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ref1.trim() || !ref2.trim()) {
      setRefleksiMsg({ ok: false, text: 'Lengkapi dua kolom refleksi pertama terlebih dahulu.' });
      return;
    }
    setSession((prev) => ({
      ...prev,
      refleksi: {
        understood: ref1.trim(),
        difficult: ref2.trim(),
        habit: ref3.trim(),
      },
      done: { ...prev.done, 3: true },
    }));
    setRefleksiMsg({ ok: true, text: 'Refleksi tersimpan.' });
  }

  function handlePraktikCheck() {
    let correct = 0;
    const feedback: string[] = [];

    for (let i = 0; i < PRAKTIK_ITEMS.length; i += 1) {
      const selected = praktikSelections[i];
      if (selected === undefined || selected === '') {
        setPraktikResult({
          ok: false,
          message: 'Lengkapi semua pilihan pencocokan perilaku terlebih dahulu.',
        });
        return;
      }
      if (Number(selected) === PRAKTIK_ITEMS[i].rukunIndex) {
        correct += 1;
      } else {
        feedback.push(`No. ${i + 1} seharusnya: ${RUKUN_LIST[PRAKTIK_ITEMS[i].rukunIndex]}`);
      }
    }

    const score = Math.round((correct / PRAKTIK_ITEMS.length) * 100);
    setPraktikResult({
      ok: true,
      message: `Skor praktik: ${score} (${correct}/${PRAKTIK_ITEMS.length})`,
      score,
      correct,
      feedback,
    });
    setSession((prev) => ({
      ...prev,
      praktik: score,
      done: { ...prev.done, 4: true },
    }));
  }

  function handleSubmitAkhir() {
    const result = computeQuizResult(EVALUASI_AKHIR_QUESTIONS, akhirAnswers);
    if (result.missingCount > 0) {
      setAkhirError(`Masih ada ${result.missingCount} soal yang belum dijawab.`);
      return;
    }
    setAkhirError(null);
    setAkhirFeedback(result.feedbackItems);
    setAkhirCorrectCount(result.correctCount);
    setSession((prev) => ({
      ...prev,
      evalAkhir: result.score,
      indikator: result.indicators,
      done: { ...prev.done, 5: true, 6: true },
    }));
  }

  async function handleSaveToRekap() {
    setSaveError(null);
    setSaveNotice(null);

    if (!session.hadir || session.evalAkhir === null) {
      setSaveError('Lengkapi Presensi dan Evaluasi Akhir terlebih dahulu sebelum menyimpan.');
      return;
    }

    const imanScore =
      session.indikator && session.indikator.iman[1] > 0
        ? Math.round((session.indikator.iman[0] / session.indikator.iman[1]) * 100)
        : null;
    const islamScore =
      session.indikator && session.indikator.islam[1] > 0
        ? Math.round((session.indikator.islam[0] / session.indikator.islam[1]) * 100)
        : null;

    const payload = {
      n: session.hadir.nama,
      k: session.hadir.kelas,
      a: session.evalAwal,
      p: session.praktik,
      b: session.evalAkhir,
      t: kktp,
      iman: imanScore,
      islam: islamScore,
      refHabit: session.refleksi?.habit ?? '',
      ts: Date.now(),
    };

    setIsSaving(true);
    try {
      const response = await fetch('/api/rekap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Server save failed');
      const data = (await response.json()) as { row: RekapRow };
      const savedRow = normalizeRow(data.row as unknown as Record<string, unknown>);
      setRows((prev) => {
        const next = [...prev, savedRow].sort((x, y) => x.ts - y.ts);
        saveLocalRows(next);
        return next;
      });
      setStorageStatus('Tersimpan di basis data server dan perangkat ini.');
    } catch {
      const localRow = normalizeRow({ ...payload, id: `local-${payload.ts}` });
      setRows((prev) => {
        const next = [...prev, localRow].sort((x, y) => x.ts - y.ts);
        saveLocalRows(next);
        return next;
      });
      setStorageStatus('Tersimpan di browser perangkat ini (mode offline).');
    } finally {
      setIsSaving(false);
    }

    // Reset current student session for next participant
    setSession(createInitialSession());
    setNamaInput('');
    setKelasInput('');
    setPresensiMsg(null);
    setAwalAnswers({});
    setAwalFeedback([]);
    setAwalCorrectCount(null);
    setAwalError(null);
    setRef1('');
    setRef2('');
    setRef3('');
    setRefleksiMsg(null);
    setPraktikSelections({});
    setPraktikResult(null);
    setAkhirAnswers({});
    setAkhirFeedback([]);
    setAkhirCorrectCount(null);
    setAkhirError(null);
    setSaveNotice(`Data ${payload.n} berhasil disimpan ke rekap kelas.`);
    goToStep(0);
  }

  async function handleDeleteAll() {
    try {
      await fetch('/api/rekap', { method: 'DELETE' });
    } catch {
      // Ignore network errors and still clear local fallback
    }
    clearLocalRows();
    setRows([]);
    setStorageStatus('Seluruh data rekap telah dihapus.');
  }

  async function handleDeleteRow(targetRow: RekapRow) {
    try {
      await fetch(`/api/rekap/${encodeURIComponent(targetRow.id)}`, { method: 'DELETE' });
    } catch {
      // Ignore network error
    }
    setRows((prev) => {
      const next = prev.filter((item) => item.id !== targetRow.id);
      saveLocalRows(next);
      return next;
    });
  }

  function handleDownloadCsv() {
    const downloaded = downloadRekapCsv(rows);
    if (!downloaded) {
      setStorageStatus('Belum ada data rekap untuk diunduh.');
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#18261E] transition-colors duration-150 dark:bg-[#0E1511] dark:text-[#E6EFE9]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-[#DCE5DF] bg-white dark:border-[#26352C] dark:bg-[#16201A]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => goToStep(0)}
            className="cursor-pointer text-left text-lg font-bold tracking-tight text-[#18261E] whitespace-nowrap shrink-0 dark:text-[#E6EFE9]"
          >
            Kelas PAI
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A5C51] dark:text-[#A9BCB0]">
            <button
              type="button"
              onClick={() => goToStep(0)}
              className="cursor-pointer hover:text-[#15803D] hover:underline underline-offset-4 dark:hover:text-[#4ADE80] whitespace-nowrap shrink-0"
            >
              Presensi
            </button>
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="cursor-pointer hover:text-[#15803D] hover:underline underline-offset-4 dark:hover:text-[#4ADE80] whitespace-nowrap shrink-0"
            >
              Materi
            </button>
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="cursor-pointer hover:text-[#15803D] hover:underline underline-offset-4 dark:hover:text-[#4ADE80] whitespace-nowrap shrink-0"
            >
              Praktik
            </button>
            <button
              type="button"
              onClick={() => goToStep(5)}
              className="cursor-pointer hover:text-[#15803D] hover:underline underline-offset-4 dark:hover:text-[#4ADE80] whitespace-nowrap shrink-0"
            >
              Evaluasi
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => goToStep(6)}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:bg-[#22C55E] dark:text-[#09150E] dark:hover:bg-[#4ADE80] whitespace-nowrap shrink-0"
            >
              Rekap Kelas
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Lesson Title & Workspace Toolbar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-balance text-[#18261E] sm:text-3xl dark:text-[#E6EFE9]">
              Rukun Iman dan Rukun Islam
            </h1>
            <p className="mt-1 text-sm text-[#56685D] dark:text-[#9BB0A2]">
              <span>Pendidikan Agama Islam</span>
              <span aria-hidden="true"> · </span>
              <span>Media interaktif untuk kegiatan di kelas</span>
              <span aria-hidden="true"> · </span>
              <span>Evaluasi otomatis</span>
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <span className="text-xs font-medium tabular-nums text-[#56685D] dark:text-[#9BB0A2] whitespace-nowrap">
              {completedCount}/7 tahap selesai
            </span>
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#DCE5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#18261E] transition-colors duration-150 hover:bg-[#EDF4EF] dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:hover:bg-[#1D2B22] whitespace-nowrap shrink-0"
              aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mode Gelap</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mode Terang</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#DCE5DF] dark:bg-[#26352C]">
          <div
            className="h-full rounded-full bg-[#15803D] transition-all duration-300 dark:bg-[#34D399]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* 7-Step Horizontal Navigator */}
        <div
          role="tablist"
          aria-label="Tahapan pembelajaran"
          className="mt-4 flex gap-2 overflow-x-auto pb-2"
        >
          {STEP_NAMES.map((name, index) => {
            const isActive = step === index;
            const isDone = Boolean(session.done[index]);
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => goToStep(index)}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#15803D] bg-[#15803D] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#09150E]'
                    : 'border-[#DCE5DF] bg-white text-[#18261E] hover:bg-[#EDF4EF] dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:hover:bg-[#1D2B22]'
                }`}
              >
                <span>
                  {index + 1}. {name}
                </span>
                {isDone && (
                  <Check
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive
                        ? 'text-white dark:text-[#09150E]'
                        : 'text-[#15803D] dark:text-[#4ADE80]'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {saveNotice && step === 0 && (
          <div
            role="status"
            className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#CBE4D3] bg-[#EDF4EF] px-4 py-3 text-sm text-[#15803D] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#4ADE80]"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{saveNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveNotice(null)}
              className="cursor-pointer text-xs font-semibold underline underline-offset-2"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Two-Zone Classroom Layout */}
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
          {/* Primary Interactive Stage */}
          <section className="rounded-2xl border border-[#DCE5DF] bg-white p-5 sm:p-7 dark:border-[#26352C] dark:bg-[#16201A]">
            {step === 0 && (
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[#18261E] dark:text-[#E6EFE9]">
                  1. Presensi
                </h2>
                <p className="mt-1 text-sm text-[#56685D] dark:text-[#9BB0A2]">
                  Catat kehadiran sebelum memulai pembelajaran hari ini.
                </p>

                <form onSubmit={handlePresensiSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="nama-peserta"
                      className="block text-sm font-medium text-[#4A5C51] dark:text-[#A9BCB0]"
                    >
                      Nama peserta didik
                    </label>
                    <input
                      id="nama-peserta"
                      type="text"
                      value={namaInput}
                      onChange={(e) => setNamaInput(e.target.value)}
                      placeholder="Nama lengkap"
                      className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F7F9F7] px-3.5 py-2.5 text-base text-[#18261E] placeholder:text-[#73857A] focus:border-[#15803D] focus:bg-white focus:outline-none dark:border-[#26352C] dark:bg-[#101813] dark:text-[#E6EFE9] dark:placeholder:text-[#6E8275] dark:focus:border-[#34D399]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="kelas-absen"
                      className="block text-sm font-medium text-[#4A5C51] dark:text-[#A9BCB0]"
                    >
                      Kelas dan nomor absen
                    </label>
                    <input
                      id="kelas-absen"
                      type="text"
                      value={kelasInput}
                      onChange={(e) => setKelasInput(e.target.value)}
                      placeholder="Contoh: VII-A / 12"
                      className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F7F9F7] px-3.5 py-2.5 text-base text-[#18261E] placeholder:text-[#73857A] focus:border-[#15803D] focus:bg-white focus:outline-none dark:border-[#26352C] dark:bg-[#101813] dark:text-[#E6EFE9] dark:placeholder:text-[#6E8275] dark:focus:border-[#34D399]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:bg-[#22C55E] dark:text-[#09150E] dark:hover:bg-[#4ADE80]"
                    >
                      Hadir
                    </button>

                    {session.hadir && (
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-[#EDF4EF] px-5 py-2.5 text-sm font-semibold text-[#15803D] transition-colors duration-150 hover:bg-[#DCECE1] dark:border-[#26352C] dark:bg-[#1D2B22] dark:text-[#4ADE80] dark:hover:bg-[#24362B]"
                      >
                        <span>Lanjut ke Materi</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </form>

                {presensiMsg && (
                  <div
                    role={presensiMsg.ok ? 'status' : 'alert'}
                    className={`mt-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
                      presensiMsg.ok
                        ? 'border-[#CBE4D3] bg-[#EDF4EF] text-[#15803D] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#4ADE80]'
                        : 'border-[#F5C2C2] bg-[#FEF2F2] text-[#991B1B] dark:border-[#5C2323] dark:bg-[#2B1414] dark:text-[#FCA5A5]'
                    }`}
                  >
                    {presensiMsg.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{presensiMsg.text}</span>
                  </div>
                )}

                <div className="mt-6 border-t border-dashed border-[#DCE5DF] pt-4 text-sm text-[#56685D] dark:border-[#26352C] dark:text-[#9BB0A2]">
                  <strong className="font-semibold text-[#18261E] dark:text-[#E6EFE9]">
                    Tujuan pembelajaran:
                  </strong>{' '}
                  (1) menyebutkan 6 rukun iman, (2) menyebutkan 5 rukun Islam, (3) mengaitkan
                  perilaku sehari-hari dengan rukun yang sesuai.
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[#18261E] dark:text-[#E6EFE9]">
                  2. Materi
                </h2>
                <p className="mt-1 text-sm text-[#56685D] dark:text-[#9BB0A2]">
                  Pelajari kedua bagian materi di bawah ini secara berurutan.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-[#DCE5DF] bg-[#F7F9F7] p-1 dark:border-[#26352C] dark:bg-[#101813]">
                  <button
                    type="button"
                    onClick={() => setMateriTab(0)}
                    className={`min-h-[42px] cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-150 whitespace-nowrap ${
                      materiTab === 0
                        ? 'bg-[#15803D] text-white dark:bg-[#22C55E] dark:text-[#09150E]'
                        : 'text-[#4A5C51] hover:text-[#18261E] dark:text-[#A9BCB0] dark:hover:text-[#E6EFE9]'
                    }`}
                  >
                    6 Rukun Iman
                  </button>
                  <button
                    type="button"
                    onClick={() => setMateriTab(1)}
                    className={`min-h-[42px] cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-150 whitespace-nowrap ${
                      materiTab === 1
                        ? 'bg-[#15803D] text-white dark:bg-[#22C55E] dark:text-[#09150E]'
                        : 'text-[#4A5C51] hover:text-[#18261E] dark:text-[#A9BCB0] dark:hover:text-[#E6EFE9]'
                    }`}
                  >
                    5 Rukun Islam
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {(materiTab === 0 ? RUKUN_IMAN_ITEMS : RUKUN_ISLAM_ITEMS).map((item, idx) => (
                    <article
                      key={item.title}
                      className="rounded-xl border border-[#DCE5DF] bg-[#F7F9F7] p-4 dark:border-[#26352C] dark:bg-[#101813]"
                    >
                      <h3 className="text-base font-semibold text-[#15803D] dark:text-[#4ADE80]">
                        {idx + 1}. {item.title}
                      </h3>
                      <p className="mt-1 max-w-[65ch] text-[15px] leading-relaxed text-[#18261E] dark:text-[#E6EFE9]">
                        {item.description}
                      </p>
                      {item.arabic && (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic mt-3 rounded-lg border border-[#DCE5DF] bg-white px-4 py-3 text-right text-2xl leading-loose text-[#9A6700] dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#FBBF24]"
                        >
                          {item.arabic}
                        </p>
                      )}
                    </article>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setMateriTab(materiTab === 0 ? 1 : 0)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#DCE5DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#18261E] transition-colors duration-150 hover:bg-[#EDF4EF] dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:hover:bg-[#1D2B22]"
                  >
                    {materiTab === 0 ? 'Buka 5 Rukun Islam' : 'Lihat 6 Rukun Iman'}
                  </button>

                  <button
                    type="button"
                    onClick={handleCompleteMateri}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#09150E] dark:hover:bg-[#4ADE80]"
                  >
                    <span>Saya sudah mempelajari materi</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <QuizPanel
                title="3. Evaluasi Awal"
                subtitle="Tidak perlu khawatir, ini untuk mengetahui pengetahuan awalmu."
                questions={EVALUASI_AWAL_QUESTIONS}
                answers={awalAnswers}
                onSelectAnswer={(qIdx, oIdx) =>
                  setAwalAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                }
                onSubmit={handleSubmitAwal}
                score={session.evalAwal}
                errorMsg={awalError}
                feedbackItems={awalFeedback}
                correctCount={awalCorrectCount}
                nextLabel="Lanjut ke Refleksi"
                onNext={() => goToStep(3)}
              />
            )}

            {step === 3 && (
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[#18261E] dark:text-[#E6EFE9]">
                  4. Refleksi
                </h2>
                <div className="mt-3 rounded-xl border border-[#CBE4D3] bg-[#EDF4EF] px-4 py-3.5 text-sm leading-relaxed text-[#18261E] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#E6EFE9]">
                  <strong className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    Penguatan:
                  </strong>{' '}
                  Iman diwujudkan dalam keyakinan, ucapan, dan perbuatan. Rukun iman menjadi dasar
                  keyakinan, sedangkan rukun Islam menjadi pokok pengamalan.
                </div>

                <form onSubmit={handleRefleksiSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="refleksi-1"
                      className="block text-sm font-medium text-[#4A5C51] dark:text-[#A9BCB0]"
                    >
                      Rukun yang paling saya pahami dan alasannya
                    </label>
                    <textarea
                      id="refleksi-1"
                      rows={2}
                      value={ref1}
                      onChange={(e) => setRef1(e.target.value)}
                      placeholder="Tuliskan pemahamanmu..."
                      className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F7F9F7] px-3.5 py-2.5 text-sm text-[#18261E] focus:border-[#15803D] focus:bg-white focus:outline-none dark:border-[#26352C] dark:bg-[#101813] dark:text-[#E6EFE9] dark:focus:border-[#34D399]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="refleksi-2"
                      className="block text-sm font-medium text-[#4A5C51] dark:text-[#A9BCB0]"
                    >
                      Bagian yang masih sulit bagi saya
                    </label>
                    <textarea
                      id="refleksi-2"
                      rows={2}
                      value={ref2}
                      onChange={(e) => setRef2(e.target.value)}
                      placeholder="Tuliskan bagian yang masih perlu diperdalam..."
                      className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F7F9F7] px-3.5 py-2.5 text-sm text-[#18261E] focus:border-[#15803D] focus:bg-white focus:outline-none dark:border-[#26352C] dark:bg-[#101813] dark:text-[#E6EFE9] dark:focus:border-[#34D399]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="refleksi-3"
                      className="block text-sm font-medium text-[#4A5C51] dark:text-[#A9BCB0]"
                    >
                      Satu kebiasaan baik yang akan saya lakukan minggu ini
                    </label>
                    <textarea
                      id="refleksi-3"
                      rows={2}
                      value={ref3}
                      onChange={(e) => setRef3(e.target.value)}
                      placeholder="Contoh: Menjaga salat lima waktu tepat waktu..."
                      className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F7F9F7] px-3.5 py-2.5 text-sm text-[#18261E] focus:border-[#15803D] focus:bg-white focus:outline-none dark:border-[#26352C] dark:bg-[#101813] dark:text-[#E6EFE9] dark:focus:border-[#34D399]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#09150E] dark:hover:bg-[#4ADE80]"
                    >
                      Simpan refleksi
                    </button>

                    {session.refleksi && (
                      <button
                        type="button"
                        onClick={() => goToStep(4)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-[#EDF4EF] px-5 py-2.5 text-sm font-semibold text-[#15803D] transition-colors duration-150 hover:bg-[#DCECE1] dark:border-[#26352C] dark:bg-[#1D2B22] dark:text-[#4ADE80] dark:hover:bg-[#24362B]"
                      >
                        <span>Lanjut ke Praktik</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </form>

                {refleksiMsg && (
                  <div
                    role={refleksiMsg.ok ? 'status' : 'alert'}
                    className={`mt-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
                      refleksiMsg.ok
                        ? 'border-[#CBE4D3] bg-[#EDF4EF] text-[#15803D] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#4ADE80]'
                        : 'border-[#F5C2C2] bg-[#FEF2F2] text-[#991B1B] dark:border-[#5C2323] dark:bg-[#2B1414] dark:text-[#FCA5A5]'
                    }`}
                  >
                    {refleksiMsg.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{refleksiMsg.text}</span>
                  </div>
                )}
              </div>
            )}

            {step === 4 && (
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[#18261E] dark:text-[#E6EFE9]">
                  5. Praktik: Cocokkan Perilaku dengan Rukunnya
                </h2>
                <p className="mt-1 text-sm text-[#56685D] dark:text-[#9BB0A2]">
                  Pilih rukun yang paling sesuai untuk setiap pernyataan.
                </p>

                <div className="mt-5 space-y-3.5">
                  {PRAKTIK_ITEMS.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#DCE5DF] bg-[#F7F9F7] p-4 dark:border-[#26352C] dark:bg-[#101813]"
                    >
                      <label
                        htmlFor={`praktik-select-${idx}`}
                        className="block text-sm font-medium text-[#18261E] dark:text-[#E6EFE9]"
                      >
                        {idx + 1}. {item.statement}
                      </label>
                      <select
                        id={`praktik-select-${idx}`}
                        value={praktikSelections[idx] ?? ''}
                        onChange={(e) =>
                          setPraktikSelections((prev) => ({
                            ...prev,
                            [idx]: e.target.value,
                          }))
                        }
                        className="mt-2 w-full rounded-lg border border-[#DCE5DF] bg-white px-3 py-2.5 text-sm text-[#18261E] focus:border-[#15803D] focus:outline-none dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:focus:border-[#34D399]"
                      >
                        <option value="">— pilih rukun —</option>
                        {RUKUN_LIST.map((rukun, rIdx) => (
                          <option key={rukun} value={String(rIdx)}>
                            {rukun}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePraktikCheck}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#09150E] dark:hover:bg-[#4ADE80]"
                  >
                    Periksa
                  </button>

                  {praktikResult?.ok && (
                    <button
                      type="button"
                      onClick={() => goToStep(5)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-[#EDF4EF] px-5 py-2.5 text-sm font-semibold text-[#15803D] transition-colors duration-150 hover:bg-[#DCECE1] dark:border-[#26352C] dark:bg-[#1D2B22] dark:text-[#4ADE80] dark:hover:bg-[#24362B]"
                    >
                      <span>Lanjut ke Evaluasi Akhir</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {praktikResult && (
                  <div
                    role={praktikResult.ok ? 'status' : 'alert'}
                    className={`mt-4 rounded-lg border px-4 py-3.5 text-sm ${
                      praktikResult.ok
                        ? 'border-[#CBE4D3] bg-[#EDF4EF] text-[#18261E] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#E6EFE9]'
                        : 'border-[#F5C2C2] bg-[#FEF2F2] text-[#991B1B] dark:border-[#5C2323] dark:bg-[#2B1414] dark:text-[#FCA5A5]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {praktikResult.ok ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span className="tabular-nums">{praktikResult.message}</span>
                    </div>
                    {praktikResult.ok &&
                      (praktikResult.feedback && praktikResult.feedback.length > 0 ? (
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-[#3B4D42] dark:text-[#B9CBC0]">
                          {praktikResult.feedback.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1.5 font-medium text-[#15803D] dark:text-[#4ADE80]">
                          Semua cocok!
                        </p>
                      ))}
                  </div>
                )}
              </div>
            )}

            {step === 5 && (
              <QuizPanel
                title="6. Evaluasi Akhir"
                subtitle="Uji pemahamanmu setelah mempelajari materi dan menyelesaikan praktik."
                questions={EVALUASI_AKHIR_QUESTIONS}
                answers={akhirAnswers}
                onSelectAnswer={(qIdx, oIdx) =>
                  setAkhirAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                }
                onSubmit={handleSubmitAkhir}
                score={session.evalAkhir}
                errorMsg={akhirError}
                feedbackItems={akhirFeedback}
                correctCount={akhirCorrectCount}
                nextLabel="Lihat Hasil Ketercapaian"
                onNext={() => goToStep(6)}
              />
            )}

            {step === 6 && (
              <HasilRekapSection
                session={session}
                kktp={kktp}
                onChangeKktp={setKktp}
                onSaveToRekap={handleSaveToRekap}
                saveError={saveError}
                saveNotice={saveNotice}
                isSaving={isSaving}
                rows={rows}
                storageStatus={storageStatus}
                isLoadingRows={isLoadingRows}
                onRefreshRows={() => void fetchServerRows()}
                onDownloadCsv={handleDownloadCsv}
                onDeleteAll={handleDeleteAll}
                onDeleteRow={handleDeleteRow}
              />
            )}

            {/* Step Footer Controls */}
            <div className="mt-8 flex items-center justify-between border-t border-[#DCE5DF] pt-4 dark:border-[#26352C]">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => goToStep(Math.max(0, step - 1))}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#18261E] transition-colors hover:bg-[#EDF4EF] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:hover:bg-[#1D2B22]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>

              <span className="text-xs font-medium tabular-nums text-[#56685D] dark:text-[#9BB0A2]">
                Tahap {step + 1} dari {STEP_NAMES.length}
              </span>

              <button
                type="button"
                disabled={step === STEP_NAMES.length - 1}
                onClick={() => goToStep(Math.min(STEP_NAMES.length - 1, step + 1))}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#18261E] transition-colors hover:bg-[#EDF4EF] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:hover:bg-[#1D2B22]"
              >
                <span>Berikutnya</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Right Context & Progress Deck */}
          <aside className="space-y-4">
            <div className="rounded-2xl border border-[#DCE5DF] bg-white p-5 dark:border-[#26352C] dark:bg-[#16201A]">
              <h2 className="text-sm font-semibold text-[#18261E] dark:text-[#E6EFE9]">
                Ringkasan Peserta
              </h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#56685D] dark:text-[#9BB0A2]">Nama</dt>
                  <dd className="truncate font-medium text-[#18261E] dark:text-[#E6EFE9]">
                    {session.hadir ? session.hadir.nama : 'Belum presensi'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#56685D] dark:text-[#9BB0A2]">Kelas / Absen</dt>
                  <dd className="truncate font-medium text-[#18261E] dark:text-[#E6EFE9]">
                    {session.hadir?.kelas || '–'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#DCE5DF] pt-2.5 dark:border-[#26352C]">
                  <dt className="text-[#56685D] dark:text-[#9BB0A2]">Evaluasi Awal</dt>
                  <dd className="font-semibold tabular-nums text-[#18261E] dark:text-[#E6EFE9]">
                    {session.evalAwal === null ? '–' : session.evalAwal}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#56685D] dark:text-[#9BB0A2]">Praktik</dt>
                  <dd className="font-semibold tabular-nums text-[#18261E] dark:text-[#E6EFE9]">
                    {session.praktik === null ? '–' : session.praktik}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#56685D] dark:text-[#9BB0A2]">Evaluasi Akhir</dt>
                  <dd className="font-semibold tabular-nums text-[#18261E] dark:text-[#E6EFE9]">
                    {session.evalAkhir === null ? '–' : session.evalAkhir}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#DCE5DF] pt-2.5 dark:border-[#26352C]">
                  <dt className="text-[#56685D] dark:text-[#9BB0A2]">Total Rekap Kelas</dt>
                  <dd className="font-semibold tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                    {rows.length} siswa
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-[#DCE5DF] bg-white p-5 dark:border-[#26352C] dark:bg-[#16201A]">
              <h2 className="text-sm font-semibold text-[#18261E] dark:text-[#E6EFE9]">
                Tujuan Pembelajaran
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[#4A5C51] dark:text-[#A9BCB0]">
                {LEARNING_OBJECTIVES.map((objective) => (
                  <li key={objective}>{objective}</li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
