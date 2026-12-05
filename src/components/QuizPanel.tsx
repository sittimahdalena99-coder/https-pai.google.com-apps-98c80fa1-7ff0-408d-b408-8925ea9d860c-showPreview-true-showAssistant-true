import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { IndicatorCounts, QuizQuestion } from '../types/pai';

interface QuizPanelProps {
  title: string;
  subtitle?: string;
  questions: QuizQuestion[];
  answers: Record<number, number>;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onSubmit: () => void;
  score: number | null;
  errorMsg: string | null;
  feedbackItems: string[];
  correctCount: number | null;
  nextLabel?: string;
  onNext?: () => void;
}

export function computeQuizResult(
  questions: QuizQuestion[],
  answers: Record<number, number>
): {
  missingCount: number;
  score: number;
  correctCount: number;
  feedbackItems: string[];
  indicators: IndicatorCounts;
} {
  let missingCount = 0;
  let correctCount = 0;
  const feedbackItems: string[] = [];
  const indicators: IndicatorCounts = {
    iman: [0, 0],
    islam: [0, 0],
  };

  questions.forEach((question, index) => {
    const selected = answers[index];
    if (selected === undefined) {
      missingCount += 1;
      return;
    }
    indicators[question.indicator][1] += 1;
    if (selected === question.correctIndex) {
      correctCount += 1;
      indicators[question.indicator][0] += 1;
    } else {
      feedbackItems.push(`No. ${index + 1}: jawaban benar adalah ${question.options[question.correctIndex]}`);
    }
  });

  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  return { missingCount, score, correctCount, feedbackItems, indicators };
}

export function QuizPanel({
  title,
  subtitle,
  questions,
  answers,
  onSelectAnswer,
  onSubmit,
  score,
  errorMsg,
  feedbackItems,
  correctCount,
  nextLabel,
  onNext,
}: QuizPanelProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight text-[#18261E] dark:text-[#E6EFE9]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-1 text-sm text-[#56685D] dark:text-[#9BB0A2]">{subtitle}</p>
      )}

      <div className="mt-5 space-y-6">
        {questions.map((question, qIndex) => (
          <fieldset
            key={qIndex}
            className="rounded-xl border border-[#DCE5DF] bg-[#F7F9F7] p-4 dark:border-[#26352C] dark:bg-[#101813]"
          >
            <legend className="px-1 text-sm font-semibold text-[#18261E] dark:text-[#E6EFE9]">
              {qIndex + 1}. {question.prompt}
            </legend>
            <div className="mt-3 space-y-2">
              {question.options.map((option, oIndex) => {
                const isSelected = answers[qIndex] === oIndex;
                return (
                  <label
                    key={oIndex}
                    className={`flex min-h-[42px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 text-sm transition-colors duration-150 ${
                      isSelected
                        ? 'border-[#15803D] bg-[#E6F4EA] font-medium text-[#14532D] dark:border-[#34D399] dark:bg-[#1D3526] dark:text-[#DCFCE7]'
                        : 'border-transparent bg-white text-[#18261E] hover:bg-[#EDF4EF] dark:bg-[#16201A] dark:text-[#E6EFE9] dark:hover:bg-[#1D2B22]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${title}-${qIndex}`}
                      value={oIndex}
                      checked={isSelected}
                      onChange={() => onSelectAnswer(qIndex, oIndex)}
                      className="h-4 w-4 accent-[#15803D] dark:accent-[#34D399]"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onSubmit}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:bg-[#22C55E] dark:text-[#09150E] dark:hover:bg-[#4ADE80] whitespace-nowrap shrink-0"
        >
          Kirim jawaban
        </button>

        {score !== null && onNext && nextLabel && (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#DCE5DF] bg-[#EDF4EF] px-5 py-2.5 text-sm font-semibold text-[#15803D] transition-colors duration-150 hover:bg-[#DCECE1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#26352C] dark:bg-[#1D2B22] dark:text-[#4ADE80] dark:hover:bg-[#24362B] whitespace-nowrap shrink-0"
          >
            {nextLabel}
          </button>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#F5C2C2] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] dark:border-[#5C2323] dark:bg-[#2B1414] dark:text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {score !== null && !errorMsg && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-[#CBE4D3] bg-[#EDF4EF] px-4 py-3.5 text-sm text-[#18261E] dark:border-[#284433] dark:bg-[#192B20] dark:text-[#E6EFE9]"
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]"
              aria-hidden="true"
            />
            <span className="tabular-nums">
              Skor: {score} ({correctCount}/{questions.length} benar)
            </span>
          </div>
          {feedbackItems.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[#3B4D42] dark:text-[#B9CBC0]">
              {feedbackItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 font-medium text-[#15803D] dark:text-[#4ADE80]">
              Masyaallah, semua benar!
            </p>
          )}
        </div>
      )}
    </div>
  );
}
