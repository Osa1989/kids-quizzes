import React, { useMemo, useState } from "react";
import type { MemoryMatchQuestion } from "../../types";
import { playCorrect, playTap, playWrong } from "../../utils/soundFx";
import { containsArabic, speakPrompt } from "../../utils/speech";

interface MemoryCard {
  cardId: string;
  pairId: string;
  side: "left" | "right";
  label: string;
  lang: string;
  visual: string;
  color?: string | null;
  audioFile?: string | null;
}

function shuffleDeterministicSeed<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface MemoryMatchEngineProps {
  question: MemoryMatchQuestion;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const MemoryMatchEngine: React.FC<MemoryMatchEngineProps> = ({
  question,
  locked,
  onCorrect,
  onWrong,
}) => {
  const cards = useMemo<MemoryCard[]>(() => {
    const raw: MemoryCard[] = [];
    for (const pair of question.pairs) {
      raw.push({
        cardId: `${pair.id}-L`,
        pairId: pair.id,
        side: "left",
        label: pair.left_label,
        lang: pair.left_lang,
        visual: pair.visual,
        color: pair.left_color,
        audioFile: pair.left_audio_file,
      });
      raw.push({
        cardId: `${pair.id}-R`,
        pairId: pair.id,
        side: "right",
        label: pair.right_label,
        lang: pair.right_lang,
        visual: pair.visual,
        color: null,
        audioFile: pair.right_audio_file,
      });
    }
    return shuffleDeterministicSeed(
      raw,
      `${question.id}-${question.pairs.length}-${Date.now()}`
    );
  }, [question.id, question.pairs]);

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [mismatchCount, setMismatchCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const handleCardFlip = (card: MemoryCard) => {
    if (
      locked ||
      busy ||
      matchedPairIds.includes(card.pairId) ||
      flippedIds.includes(card.cardId)
    ) {
      return;
    }

    playTap();
    speakPrompt({
      text: card.label,
      lang: card.lang,
      audioFile: card.audioFile,
    });

    const nextFlipped = [...flippedIds, card.cardId];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setBusy(true);
      const first = cards.find((c) => c.cardId === nextFlipped[0])!;
      const second = card;

      if (first.pairId === second.pairId) {
        const nextMatched = [...matchedPairIds, first.pairId];
        window.setTimeout(() => {
          setMatchedPairIds(nextMatched);
          setFlippedIds([]);
          setBusy(false);

          if (nextMatched.length === question.pairs.length) {
            onCorrect();
          } else {
            playCorrect();
          }
        }, 420);
      } else {
        const nextMismatches = mismatchCount + 1;
        setMismatchCount(nextMismatches);
        window.setTimeout(() => {
          if (nextMismatches === question.pairs.length + 2) {
            onWrong();
          } else {
            playWrong();
          }
          setFlippedIds([]);
          setBusy(false);
        }, 950);
      }
    }
  };

  const totalCards = cards.length;
  const gridCols = totalCards <= 8 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3 sm:grid-cols-4";

  return (
    <div className="flex flex-col items-center gap-4" dir="ltr">
      {question.round_label && (
        <div className="px-5 py-1.5 rounded-full bg-violet-100 text-violet-800 font-extrabold text-lg">
          {question.round_label} · {matchedPairIds.length} /{" "}
          {question.pairs.length}
        </div>
      )}

      <div className={`grid ${gridCols} gap-3 sm:gap-4 w-full max-w-3xl`}>
        {cards.map((card) => {
          const isMatched = matchedPairIds.includes(card.pairId);
          const isRevealed = isMatched || flippedIds.includes(card.cardId);
          const isArabicCard = containsArabic(card.label);

          return (
            <button
              key={card.cardId}
              type="button"
              onClick={() => handleCardFlip(card)}
              disabled={isMatched || locked}
              className={`min-h-[108px] sm:min-h-[124px] rounded-3xl p-3 border-4 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 shadow-md ${
                isMatched
                  ? "bg-emerald-50 border-emerald-400 scale-[0.98]"
                  : isRevealed
                  ? "bg-white border-violet-400 scale-[1.02] shadow-lg"
                  : "bg-gradient-to-br from-violet-500 to-indigo-600 border-violet-400 text-white hover:brightness-110"
              }`}
            >
              {isRevealed ? (
                <>
                  <span className="text-3xl sm:text-4xl leading-none">
                    {card.visual}
                  </span>
                  <span
                    dir={isArabicCard ? "rtl" : "ltr"}
                    style={
                      card.color && !isMatched
                        ? { color: card.color }
                        : undefined
                    }
                    className={`font-extrabold text-center leading-tight mt-1 ${
                      isArabicCard
                        ? "arabic-text text-2xl sm:text-3xl text-slate-800"
                        : "text-lg sm:text-xl text-slate-800"
                    }`}
                  >
                    {card.label}
                  </span>
                </>
              ) : (
                <span className="text-4xl select-none">⭐</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
