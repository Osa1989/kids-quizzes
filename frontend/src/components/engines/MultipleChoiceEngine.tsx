import React, { useMemo, useState } from "react";
import type { MultipleChoiceQuestion } from "../../types";
import { shuffleArray } from "../../utils/shuffle";
import { containsArabic } from "../../utils/speech";

interface MultipleChoiceEngineProps {
  question: MultipleChoiceQuestion;
  rtl: boolean;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const MultipleChoiceEngine: React.FC<MultipleChoiceEngineProps> = ({
  question,
  rtl,
  locked,
  onCorrect,
  onWrong,
}) => {
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [wobbleId, setWobbleId] = useState<string | null>(null);
  const [selectedCorrectId, setSelectedCorrectId] = useState<string | null>(
    null
  );

  const shuffledOptions = useMemo(
    () => shuffleArray(question.options),
    [question.id, question.options]
  );

  const handleSelect = (optionId: string) => {
    if (locked || selectedCorrectId) return;
    if (optionId === question.correct_id) {
      setSelectedCorrectId(optionId);
      onCorrect();
    } else {
      if (!wrongIds.includes(optionId)) {
        setWrongIds((prev) => [...prev, optionId]);
      }
      setWobbleId(optionId);
      onWrong();
      window.setTimeout(() => {
        setWobbleId((curr) => (curr === optionId ? null : curr));
      }, 480);
    }
  };

  const isMathEquation =
    question.visual && /[+\-×=]/.test(question.visual);

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Visual Area */}
      {(question.visual || question.highlight_word || question.visual_grid) && (
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="flex items-center justify-center gap-5 flex-wrap">
            {question.visual && (
              <div
                className={
                  isMathEquation
                    ? "px-8 py-4 rounded-3xl bg-indigo-50 border-4 border-indigo-200 text-4xl sm:text-5xl font-black text-indigo-800 tracking-wide"
                    : "text-7xl sm:text-8xl leading-none select-none"
                }
                dir="ltr"
              >
                {question.visual}
              </div>
            )}

            {question.highlight_word && (
              <div
                dir="rtl"
                className="px-8 py-3 rounded-3xl bg-teal-50 border-4 border-teal-200 text-5xl sm:text-6xl font-extrabold text-teal-900 arabic-text"
              >
                {question.highlight_word}
              </div>
            )}
          </div>

          {question.visual_grid && (
            <div
              className="inline-flex flex-col gap-2 p-4 rounded-3xl bg-amber-50 border-2 border-amber-200"
              aria-label={`${question.visual_grid.rows} rows of ${question.visual_grid.cols}`}
            >
              {Array.from({ length: question.visual_grid.rows }).map(
                (_, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="flex items-center justify-center gap-1.5 sm:gap-2"
                  >
                    {Array.from({ length: question.visual_grid!.cols }).map(
                      (_, colIdx) => (
                        <span
                          key={colIdx}
                          className="text-2xl sm:text-3xl leading-none"
                        >
                          {question.visual_grid!.icon}
                        </span>
                      )
                    )}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* Option Cards */}
      <div
        className={`grid gap-4 w-full max-w-2xl ${
          question.options.length === 3
            ? "grid-cols-1 sm:grid-cols-3"
            : "grid-cols-2"
        }`}
      >
        {shuffledOptions.map((opt) => {
          const optIsArabic = rtl || containsArabic(opt.label);
          const isShortArabic = optIsArabic && opt.label.length <= 4;
          const isCorrect = selectedCorrectId === opt.id;
          const isWrong = wrongIds.includes(opt.id);
          const isWobbling = wobbleId === opt.id;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt.id)}
              disabled={locked || Boolean(selectedCorrectId)}
              dir={optIsArabic ? "rtl" : "ltr"}
              className={`min-h-[88px] sm:min-h-[104px] rounded-3xl px-5 py-4 border-4 font-extrabold transition-all flex items-center justify-center gap-3 shadow-md active:scale-95 ${
                isCorrect
                  ? "bg-emerald-500 border-emerald-600 text-white scale-105 shadow-lg"
                  : isWrong
                  ? "bg-slate-100 border-slate-200 text-slate-400 opacity-55"
                  : "bg-sky-50 hover:bg-sky-100 border-sky-200 hover:border-sky-400 text-slate-800"
              } ${isWobbling ? "animate-wobble border-rose-400 bg-rose-50" : ""}`}
            >
              {opt.visual && <span className="text-4xl">{opt.visual}</span>}
              <span
                className={`${
                  optIsArabic ? "arabic-text" : ""
                } ${
                  isShortArabic
                    ? "text-5xl sm:text-6xl"
                    : optIsArabic
                    ? "text-3xl sm:text-4xl"
                    : "text-2xl sm:text-3xl"
                }`}
              >
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
