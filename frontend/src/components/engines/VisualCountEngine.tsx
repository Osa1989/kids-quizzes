import React, { useState } from "react";
import type { VisualCountQuestion } from "../../types";
import { playTap } from "../../utils/soundFx";

interface VisualCountEngineProps {
  question: VisualCountQuestion;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const VisualCountEngine: React.FC<VisualCountEngineProps> = ({
  question,
  locked,
  onCorrect,
  onWrong,
}) => {
  const [wrongAnswers, setWrongAnswers] = useState<number[]>([]);
  const [wobbleChoice, setWobbleChoice] = useState<number | null>(null);
  const [solvedChoice, setSolvedChoice] = useState<number | null>(null);
  const [countedKeys, setCountedKeys] = useState<string[]>([]);

  const toggleItemCounted = (key: string) => {
    playTap();
    setCountedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelect = (choice: number) => {
    if (locked || solvedChoice !== null) return;
    if (choice === question.correct_answer) {
      setSolvedChoice(choice);
      onCorrect();
    } else {
      if (!wrongAnswers.includes(choice)) {
        setWrongAnswers((prev) => [...prev, choice]);
      }
      setWobbleChoice(choice);
      onWrong();
      window.setTimeout(() => {
        setWobbleChoice((curr) => (curr === choice ? null : curr));
      }, 480);
    }
  };

  return (
    <div className="flex flex-col items-center gap-7" dir="ltr">
      {/* Countable Visual Groups */}
      <div className="flex items-center justify-center gap-4 sm:gap-6 flex-wrap w-full">
        {question.visual_groups.map((group, groupIdx) => (
          <React.Fragment key={groupIdx}>
            {groupIdx > 0 && (
              <div className="w-14 h-14 rounded-full bg-amber-400 text-white text-4xl font-black flex items-center justify-center shadow-md shrink-0">
                {question.operator || "+"}
              </div>
            )}
            <div className="bg-amber-50/80 border-4 border-amber-200 rounded-3xl p-4 sm:p-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-md">
              {Array.from({ length: group.count }).map((_, itemIdx) => {
                const key = `${groupIdx}-${itemIdx}`;
                const isCounted = countedKeys.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleItemCounted(key)}
                    aria-label="Count item"
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl text-4xl sm:text-5xl flex items-center justify-center transition-all active:scale-90 ${
                      isCounted
                        ? "bg-amber-200 ring-4 ring-amber-400 scale-105"
                        : "bg-white/80 hover:bg-white shadow-sm"
                    }`}
                  >
                    {group.icon}
                  </button>
                );
              })}
            </div>
          </React.Fragment>
        ))}
      </div>

      {/* Large Number Choice Buttons */}
      <div
        className={`grid gap-4 w-full max-w-xl ${
          question.choices.length === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4"
        }`}
      >
        {question.choices.map((num) => {
          const isSolved = solvedChoice === num;
          const isWrong = wrongAnswers.includes(num);
          const isWobbling = wobbleChoice === num;

          return (
            <button
              key={num}
              type="button"
              onClick={() => handleSelect(num)}
              disabled={locked || solvedChoice !== null}
              className={`min-h-[84px] sm:min-h-[96px] rounded-3xl border-4 text-4xl sm:text-5xl font-black shadow-md transition-all active:scale-95 ${
                isSolved
                  ? "bg-emerald-500 border-emerald-600 text-white scale-105"
                  : isWrong
                  ? "bg-slate-100 border-slate-200 text-slate-400 opacity-50"
                  : "bg-sky-50 hover:bg-sky-100 border-sky-200 hover:border-sky-400 text-slate-800"
              } ${isWobbling ? "animate-wobble border-rose-400 bg-rose-50" : ""}`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
};
