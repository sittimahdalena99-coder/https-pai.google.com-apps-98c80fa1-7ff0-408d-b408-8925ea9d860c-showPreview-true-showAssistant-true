import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { RekapRow, StudentSession } from '../types/pai';

interface HasilRekapSectionProps {
  session: StudentSession;
  kktp: number;
  onChangeKktp: (value: number) => void;
  onSaveToRekap: () => Promise<void>;
  saveError: string | null;
  saveNotice: string | null;
  isSaving: boolean;
  rows: RekapRow[];
  storageStatus: string;
  isLoadingRows: boolean;
  onRefreshRows: () => void;
  onDownloadCsv: () => void;
  onDeleteAll: () => Promise<void>;
  onDeleteRow: (row: RekapRow) => Promise<void>;
}

function calcIndicatorPercent(counts?: [number, number]): number | null {
  if (!counts || counts[1] === 0) return null;
  return Math.round((counts[0] / counts[1]) * 100);
}

function ScoreBar({ label, value }: { label: string; value: number | null }) {
  const width = value ?? 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 shrink-0 text-sm text-[#4A5C51] dark:text-[#A9BCB0]">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#DCE5DF] dark:bg-[#26352C]">
        <div
          className="h-full rounded-full bg-[#15803D] transition-transform duration-300 dark:bg-[#34D399]"
          style={{ width: `${Math.max(0, Math.min(100, width))}%` }}
        />
      </div>
      <span className="w-10 text-right text-sm font-semibold tabular-nums text-[#18261E] dark:text-[#E6EFE9]">
        {value === null ? '–' : value}
      </span>
    </div>
  );
}

export function HasilRekapSection({
  session,
  kktp,
  onChangeKktp,
  onSaveToRekap,
  saveError,
  saveNotice,
  isSaving,
  rows,
  storageStatus,
  isLoadingRows,
  onRefreshRows,
  onDownloadCsv,
  onDeleteAll,
  onDeleteRow,
}: HasilRekapSectionProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const imanPct = calcIndicatorPercent(session.indikator?.iman);
  const islamPct = calcIndicatorPercent(session.indikator?.islam);
  const isAchieved = session.evalAkhir !== null && session.evalAkhir >= kktp;
  const deltaPoints =
    session.evalAkhir !== null && session.evalAwal !== null
      ? session.evalAkhir - session.evalAwal
      : null;

  const filteredRows = rows.filter((row) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return row.n.toLowerCase().includes(q) || row.k.toLowerCase().includes(q);
  });

  const averageFinal =
    rows.length > 0
      ? Math.round(rows.reduce((sum, item) => sum + item.b, 0) / rows.length)
      : 0;
  const passedCount = rows.filter((item) => item.b >= item.t).length;

  function handleClearClick() {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      window.setTimeout(() => {
        setConfirmClearAll(false);
      }, 4000);
      return;
    }
    setConfirmClearAll(false);
    void onDeleteAll();
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#18261E] dark:text-[#E6EFE9]">
          7. Hasil Ketercapaian
        </h2>
        <p className="mt-1 text-sm text-[#56685D] dark:text-[#9BB0A2]">
          Ringkasan capaian belajar peserta didik dan rekap seluruh kelas.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#DCE5DF] bg-[#F7F9F7] p-4 dark:border-[#26352C] dark:bg-[#101813]">
            <p className="text-xs font-medium text-[#56685D] dark:text-[#9BB0A2]">Peserta didik</p>
            <p className="mt-1 text-base font-semibold text-[#18261E] dark:text-[#E6EFE9]">
              {session.hadir ? session.hadir.nama : 'Belum presensi'}
            </p>
            {session.hadir?.kelas && (
              <p className="mt-0.5 text-sm text-[#56685D] dark:text-[#9BB0A2]">
                Kelas / Absen: {session.hadir.kelas}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE5DF] bg-[#F7F9F7] p-4 dark:border-[#26352C] dark:bg-[#101813]">
            <label
              htmlFor="kktp-input"
              className="block text-xs font-medium text-[#56685D] dark:text-[#9BB0A2]"
            >
              Batas ketercapaian (KKTP)
            </label>
            <input
              id="kktp-input"
              type="number"
              min={0}
              max={100}
              value={kktp}
              onChange={(e) => {
                const next = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                onChangeKktp(next);
              }}
              className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-white px-3 py-2 text-sm font-semibold tabular-nums text-[#18261E] focus:border-[#15803D] focus:outline-none dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:focus:border-[#34D399]"
            />
          </div>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-[#DCE5DF] bg-white p-4 dark:border-[#26352C] dark:bg-[#16201A]">
          <ScoreBar label="Evaluasi awal" value={session.evalAwal} />
          <ScoreBar label="Praktik" value={session.praktik} />
          <ScoreBar label="Evaluasi akhir" value={session.evalAkhir} />
        </div>

        {session.evalAkhir === null ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#DCE5DF] bg-[#EDF4EF] px-4 py-3 text-sm text-[#3B4D42] dark:border-[#26352C] dark:bg-[#192B20] dark:text-[#B9CBC0]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
            <span>Selesaikan Evaluasi Akhir terlebih dahulu untuk melihat status ketercapaian.</span>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="space-y-3 rounded-xl border border-[#DCE5DF] bg-white p-4 dark:border-[#26352C] dark:bg-[#16201A]">
              <h3 className="text-sm font-semibold text-[#18261E] dark:text-[#E6EFE9]">
                Ketercapaian per indikator
              </h3>
              <ScoreBar label="Rukun iman" value={imanPct} />
              <ScoreBar label="Rukun Islam" value={islamPct} />
            </div>

            <div
              className={`rounded-xl border px-4 py-3.5 text-sm ${
                isAchieved
                  ? 'border-[#CBE4D3] bg-[#EDF4EF] text-[#18261E] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#E6EFE9]'
                  : 'border-[#F5C2C2] bg-[#FEF2F2] text-[#18261E] dark:border-[#5C2323] dark:bg-[#2B1414] dark:text-[#E6EFE9]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {isAchieved ? (
                  <>
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]"
                      aria-hidden="true"
                    />
                    <span className="text-[#15803D] dark:text-[#4ADE80]">
                      Status: Tercapai
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle
                      className="h-4 w-4 shrink-0 text-[#B91C1C] dark:text-[#F87171]"
                      aria-hidden="true"
                    />
                    <span className="text-[#B91C1C] dark:text-[#F87171]">
                      Status: Belum tercapai
                    </span>
                  </>
                )}
                <span className="font-normal tabular-nums text-[#4A5C51] dark:text-[#A9BCB0]">
                  (nilai {session.evalAkhir}, batas {kktp})
                </span>
              </div>

              {deltaPoints !== null && (
                <p className="mt-1.5 tabular-nums text-[#3B4D42] dark:text-[#B9CBC0]">
                  Peningkatan:{' '}
                  <strong className="font-semibold text-[#18261E] dark:text-[#E6EFE9]">
                    {deltaPoints >= 0 ? `+${deltaPoints}` : deltaPoints} poin
                  </strong>{' '}
                  dibanding evaluasi awal.
                </p>
              )}

              <p className="mt-1.5 text-[#3B4D42] dark:text-[#B9CBC0]">
                <strong className="font-semibold text-[#18261E] dark:text-[#E6EFE9]">
                  Tindak lanjut:
                </strong>{' '}
                {isAchieved
                  ? 'Pengayaan, misalnya mencari contoh penerapan rukun dalam kehidupan sekitar.'
                  : 'Ulangi materi pada indikator yang masih rendah, lalu praktik kembali.'}
              </p>

              {session.refleksi?.habit && (
                <p className="mt-2 border-t border-black/10 pt-2 text-[#3B4D42] dark:border-white/10 dark:text-[#B9CBC0]">
                  <strong className="font-semibold text-[#18261E] dark:text-[#E6EFE9]">
                    Kebiasaan baik yang direncanakan:
                  </strong>{' '}
                  {session.refleksi.habit}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="mt-5">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void onSaveToRekap()}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:bg-[#22C55E] dark:text-[#09150E] dark:hover:bg-[#4ADE80]"
          >
            <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isSaving ? 'Menyimpan...' : 'Simpan ke rekap kelas dan peserta berikutnya'}
            </span>
          </button>

          {saveError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#F5C2C2] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] dark:border-[#5C2323] dark:bg-[#2B1414] dark:text-[#FCA5A5]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{saveError}</span>
            </div>
          )}

          {saveNotice && !saveError && (
            <div
              role="status"
              className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#CBE4D3] bg-[#EDF4EF] px-4 py-3 text-sm text-[#15803D] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#4ADE80]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{saveNotice}</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[#DCE5DF] pt-6 dark:border-[#26352C]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#18261E] dark:text-[#E6EFE9]">
              Rekap seluruh siswa
            </h3>
            <p className="mt-0.5 text-xs text-[#56685D] dark:text-[#9BB0A2]">{storageStatus}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshRows}
              disabled={isLoadingRows}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#18261E] transition-colors duration-150 hover:bg-[#EDF4EF] disabled:opacity-60 dark:border-[#26352C] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:hover:bg-[#1D2B22] whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoadingRows ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Muat ulang</span>
            </button>

            <button
              type="button"
              onClick={onDownloadCsv}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-[#EDF4EF] px-3.5 py-2 text-xs font-semibold text-[#15803D] transition-colors duration-150 hover:bg-[#DCECE1] dark:border-[#26352C] dark:bg-[#1D2B22] dark:text-[#4ADE80] dark:hover:bg-[#24362B] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh CSV</span>
            </button>

            {rows.length > 0 && (
              <button
                type="button"
                onClick={handleClearClick}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  confirmClearAll
                    ? 'border-[#B91C1C] bg-[#B91C1C] text-white dark:border-[#DC2626] dark:bg-[#DC2626]'
                    : 'border-[#F5C2C2] bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2] dark:border-[#5C2323] dark:bg-[#2B1414] dark:text-[#FCA5A5] dark:hover:bg-[#3A1B1B]'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{confirmClearAll ? 'Klik lagi untuk konfirmasi' : 'Hapus semua rekap'}</span>
              </button>
            )}
          </div>
        </div>

        {rows.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#56685D] dark:text-[#9BB0A2]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau kelas..."
                aria-label="Cari nama atau kelas"
                className="w-full rounded-lg border border-[#DCE5DF] bg-[#F7F9F7] py-2 pr-3 pl-9 text-sm text-[#18261E] placeholder:text-[#73857A] focus:border-[#15803D] focus:outline-none dark:border-[#26352C] dark:bg-[#101813] dark:text-[#E6EFE9] dark:placeholder:text-[#6E8275] dark:focus:border-[#34D399]"
              />
            </div>

            <p className="text-xs font-medium tabular-nums text-[#56685D] dark:text-[#9BB0A2]">
              Rata-rata nilai akhir: <strong className="text-[#18261E] dark:text-[#E6EFE9]">{averageFinal}</strong>
              {' · '}
              Tercapai: <strong className="text-[#18261E] dark:text-[#E6EFE9]">{passedCount}/{rows.length}</strong>
            </p>
          </div>
        )}

        <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCE5DF] dark:border-[#26352C]">
          {rows.length === 0 ? (
            <div className="bg-[#F7F9F7] px-4 py-8 text-center text-sm text-[#56685D] dark:bg-[#101813] dark:text-[#9BB0A2]">
              Belum ada peserta tercatat dalam rekap kelas.
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="bg-[#F7F9F7] px-4 py-8 text-center text-sm text-[#56685D] dark:bg-[#101813] dark:text-[#9BB0A2]">
              Tidak ada data siswa yang cocok dengan pencarian.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE5DF] bg-[#F7F9F7] text-xs font-semibold text-[#4A5C51] dark:border-[#26352C] dark:bg-[#101813] dark:text-[#9BB0A2]">
                  <th className="px-3.5 py-2.5 whitespace-nowrap">No</th>
                  <th className="px-3.5 py-2.5 whitespace-nowrap">Nama</th>
                  <th className="px-3.5 py-2.5 whitespace-nowrap">Kelas</th>
                  <th className="px-3.5 py-2.5 text-right whitespace-nowrap">Awal</th>
                  <th className="px-3.5 py-2.5 text-right whitespace-nowrap">Praktik</th>
                  <th className="px-3.5 py-2.5 text-right whitespace-nowrap">Akhir</th>
                  <th className="px-3.5 py-2.5 whitespace-nowrap">Status</th>
                  <th className="px-3.5 py-2.5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5DF] bg-white dark:divide-[#26352C] dark:bg-[#16201A]">
                {filteredRows.map((row, index) => {
                  const ok = row.b >= row.t;
                  return (
                    <tr key={row.id} className="hover:bg-[#F7F9F7] dark:hover:bg-[#19241D]">
                      <td className="px-3.5 py-2.5 tabular-nums text-[#56685D] dark:text-[#9BB0A2]">
                        {index + 1}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-[#18261E] dark:text-[#E6EFE9]">
                        {row.n}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#56685D] dark:text-[#9BB0A2]">
                        {row.k || '–'}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-[#18261E] dark:text-[#E6EFE9]">
                        {row.a === null ? '–' : row.a}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-[#18261E] dark:text-[#E6EFE9]">
                        {row.p === null ? '–' : row.p}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-[#18261E] dark:text-[#E6EFE9]">
                        {row.b}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            ok
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#B91C1C] dark:text-[#F87171]'
                          }`}
                        >
                          {ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{ok ? 'Tercapai' : 'Belum'}</span>
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteRow(row)}
                          aria-label={`Hapus data ${row.n}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#56685D] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:text-[#9BB0A2] dark:hover:bg-[#2B1414] dark:hover:text-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <p className="mt-4 border-t border-dashed border-[#DCE5DF] pt-3 text-xs leading-relaxed text-[#56685D] dark:border-[#26352C] dark:text-[#9BB0A2]">
          <strong className="font-semibold text-[#18261E] dark:text-[#E6EFE9]">Catatan:</strong>{' '}
          Rekap kelas tersimpan secara otomatis di basis data server dan juga dicadangkan di browser
          perangkat ini sehingga tetap tersedia kapan saja serta dapat diunduh sebagai file CSV.
        </p>
      </div>
    </div>
  );
}
