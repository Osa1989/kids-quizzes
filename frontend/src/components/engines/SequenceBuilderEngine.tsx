import React, { useMemo, useState } from "react";
import type { SequenceBuilderQuestion } from "../../types";
import { playTap } from "../../utils/soundFx";
import { containsArabic } from "../../utils/speech";

interface SequenceBuilderEngineProps {
  question: SequenceBuilderQuestion;
  rtl: boolean;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const SequenceBuilderEngine: React.FC<SequenceBuilderEngineProps> = ({
  question,
  rtl,
  locked,
  onCorrect,
  onWrong,
}) => {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [wobbleTray, setWobbleTray] = useState(false);
  const [solved, setSolved] = useState(false);

  const isArabic = useMemo(
    () => rtl || question.tiles.some((t) => containsArabic(t)),
    [question.tiles, rtl]
  );

  const isNumericSequence = useMemo(
    () => question.tiles.every((t) => /^\d+$/.test(t)),
    [question.tiles]
  );

  const selectedTiles = selectedIndices.map((idx) => question.tiles[idx]);
  const liveJoined = isNumericSequence
    ? selectedTiles.join(" · ")
    : selectedTiles.join("").replace(/ـ/g, "");

  const handleTileTap = (tileIndex: number) => {
    if (locked || solved || selectedIndices.includes(tileIndex)) return;
    playTap();

    const nextIndices = [...selectedIndices, tileIndex];
    setSelectedIndices(nextIndices);

    if (nextIndices.length === question.correct_sequence.length) {
      const attempt = nextIndices.map((idx) => question.tiles[idx]);
      const isMatch = attempt.every(
        (val, pos) => val === question.correct_sequence[pos]
      );

      if (isMatch) {
        setSolved(true);
        onCorrect();
      } else {
        setWobbleTray(true);
        onWrong();
        window.setTimeout(() => {
          setWobbleTray(false);
          setSelectedIndices([]);
        }, 700);
      }
    }
  };

  const handleRemoveSlot = (slotPos: number) => {
    if (locked || solved) return;
    playTap();
    setSelectedIndices((prev) => prev.filter((_, idx) => idx !== slotPos));
  };

  const handleClear = () => {
    if (locked || solved || selectedIndices.length === 0) return;
    playTap();
    setSelectedIndices([]);
  };

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="flex flex-col items-center gap-6"
    >
      {/* Visual Icon */}
      {question.visual && (
        <div className="text-7xl sm:text-8xl leading-none">
          {question.visual}
        </div>
      )}

      {/* Assembly Slots */}
      <div
        className={`w-full max-w-2xl rounded-3xl p-4 sm:p-5 border-4 transition-all ${
          solved
            ? "bg-emerald-50 border-emerald-400"
            : wobbleTray
            ? "bg-rose-50 border-rose-400 animate-wobble"
            : "bg-slate-50 border-dashed border-sky-300"
        }`}
      >
        <div className="flex items-center justify-center gap-3 flex-wrap min-h-[76px]">
          {question.correct_sequence.map((_, slotIdx) => {
            const tileIdx = selectedIndices[slotIdx];
            const hasTile = tileIdx !== undefined;
            const tileText = hasTile ? question.tiles[tileIdx] : "";

            return (
              <button
                key={slotIdx}
                type="button"
                disabled={!hasTile || locked || solved}
                onClick={() => handleRemoveSlot(slotIdx)}
                className={`min-w-[74px] min-h-[74px] px-4 rounded-2xl border-4 font-extrabold transition-all flex items-center justify-center ${
                  hasTile
                    ? solved
                      ? "bg-emerald-500 border-emerald-600 text-white shadow-md"
                      : "bg-sky-500 border-sky-600 text-white shadow-md active:scale-95"
                    : "bg-white border-slate-200 text-slate-300"
                } ${
                  isArabic
                    ? "arabic-text text-4xl sm:text-5xl"
                    : "text-2xl sm:text-3xl"
                }`}
              >
                {hasTile ? tileText : "·"}
              </button>
            );
          })}
        </div>

        {/* Live Connected Result Preview */}
        <div className="mt-4 pt-3 border-t-2 border-slate-200/70 flex items-center justify-between gap-3">
          <div
            className={`flex-1 text-center font-black tracking-wide min-h-[48px] flex items-center justify-center ${
              solved ? "text-emerald-700" : "text-slate-700"
            } ${
              isArabic
                ? "arabic-text text-4xl sm:text-5xl"
                : "text-3xl sm:text-4xl"
            }`}
          >
            {solved && question.display_result
              ? question.display_result
              : liveJoined || (isArabic ? "___" : "...")}
          </div>

          {selectedIndices.length > 0 && !solved && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear tiles"
              className="min-w-[56px] min-h-[56px] rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-2xl font-bold flex items-center justify-center active:scale-95"
            >
              ↩️
            </button>
          )}
        </div>
      </div>

      {/* Scrambled Tile Pool */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap max-w-2xl">
        {question.tiles.map((tile, idx) => {
          const isUsed = selectedIndices.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={isUsed || locked || solved}
              onClick={() => handleTileTap(idx)}
              className={`min-w-[84px] min-h-[80px] px-5 py-3 rounded-3xl border-4 font-extrabold shadow-md transition-all active:scale-95 ${
                isUsed
                  ? "bg-slate-100 border-slate-200 text-slate-300 opacity-35 scale-95"
                  : "bg-amber-50 hover:bg-amber-100 border-amber-300 hover:border-amber-500 text-slate-800"
              } ${
                isArabic
                  ? "arabic-text text-4xl sm:text-5xl"
                  : "text-2xl sm:text-3xl"
              }`}
            >
              {tile}
            </button>
          );
        })}
      </div>
    </div>
  );
};
