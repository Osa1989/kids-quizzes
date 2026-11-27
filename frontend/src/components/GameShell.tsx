import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Level, Question } from "../types";
import {
  playCorrect,
  playFanfare,
  playTap,
  playWrong,
} from "../utils/soundFx";
import { containsArabic, speakPrompt, stopSpeech } from "../utils/speech";
import { shuffleArray } from "../utils/shuffle";
import { CategorySortEngine } from "./engines/CategorySortEngine";
import { CoinBuilderEngine } from "./engines/CoinBuilderEngine";
import { MemoryMatchEngine } from "./engines/MemoryMatchEngine";
import { MultipleChoiceEngine } from "./engines/MultipleChoiceEngine";
import { SequenceBuilderEngine } from "./engines/SequenceBuilderEngine";
import { ShapePuzzleEngine } from "./engines/ShapePuzzleEngine";
import { VehicleBuilderEngine } from "./engines/VehicleBuilderEngine";
import { VisualCountEngine } from "./engines/VisualCountEngine";

const CONFETTI_COLORS = [
  "#F59E0B",
  "#10B981",
  "#3B82F6",
  "#EC4899",
  "#8B5CF6",
  "#EF4444",
];

const STICKERS = ["🏆", "🦄", "🚀", "🌈", "🦖", "🦋", "👑", "🎨"];

interface GameShellProps {
  level: Level;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onComplete: (stars: number, score: number, totalQuestions: number) => void;
}

function prepareQuestions(questions: Question[]): Question[] {
  // Keep progressive Memory Match rounds ("Runde 1", "Runde 2", "Runde 3") in order;
  // randomize question order for every other level so each playthrough feels fresh.
  const isMemoryRounds = questions.every((q) => q.type === "memory_match");
  return isMemoryRounds ? [...questions] : shuffleArray(questions);
}

export const GameShell: React.FC<GameShellProps> = ({
  level,
  muted,
  onToggleMute,
  onExit,
  onComplete,
}) => {
  const [runId, setRunId] = useState(0);
  const [orderedQuestions, setOrderedQuestions] = useState<Question[]>(() =>
    prepareQuestions(level.questions)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [hadMistakeOnCurrent, setHadMistakeOnCurrent] = useState(false);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);
  const [showSuccessBurst, setShowSuccessBurst] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [earnedStars, setEarnedStars] = useState(3);
  const [finalScore, setFinalScore] = useState(0);

  const advancingRef = useRef(false);
  const totalQuestions = orderedQuestions.length;
  const question: Question | undefined = orderedQuestions[currentIdx];

  const speakCurrentQuestion = useCallback(
    (q: Question) => {
      if (q.speak_text || q.audio_file) {
        speakPrompt({
          text: q.speak_text,
          lang: q.speak_lang,
          audioFile: q.audio_file,
        });
      }
    },
    []
  );

  useEffect(() => {
    if (!finished && question) {
      const timer = window.setTimeout(() => {
        speakCurrentQuestion(question);
      }, 220);
      return () => {
        window.clearTimeout(timer);
        stopSpeech();
      };
    }
    return () => stopSpeech();
  }, [currentIdx, finished, question, speakCurrentQuestion]);

  const handleWrong = useCallback(() => {
    setHadMistakeOnCurrent(true);
    playWrong();
  }, []);

  const handleCorrect = useCallback(() => {
    if (advancingRef.current) return;
    advancingRef.current = true;

    const nextFirstTry = firstTryCorrectCount + (hadMistakeOnCurrent ? 0 : 1);
    setFirstTryCorrectCount(nextFirstTry);
    setShowSuccessBurst(true);
    playCorrect();

    window.setTimeout(() => {
      setShowSuccessBurst(false);
      setShowHint(false);
      setHadMistakeOnCurrent(false);
      advancingRef.current = false;

      if (currentIdx + 1 >= totalQuestions) {
        const ratio = nextFirstTry / totalQuestions;
        const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
        setEarnedStars(stars);
        setFinalScore(nextFirstTry);
        setFinished(true);
        playFanfare();
        onComplete(stars, nextFirstTry, totalQuestions);
      } else {
        setCurrentIdx((prev) => prev + 1);
      }
    }, 1100);
  }, [
    currentIdx,
    firstTryCorrectCount,
    hadMistakeOnCurrent,
    onComplete,
    totalQuestions,
  ]);

  const handleReplay = () => {
    playTap();
    setRunId((prev) => prev + 1);
    setOrderedQuestions(prepareQuestions(level.questions));
    setCurrentIdx(0);
    setHadMistakeOnCurrent(false);
    setFirstTryCorrectCount(0);
    setShowHint(false);
    setShowSuccessBurst(false);
    setFinished(false);
    advancingRef.current = false;
  };

  if (finished) {
    const sticker =
      STICKERS[(level.order + earnedStars) % STICKERS.length];
    return (
      <div
        dir={level.rtl ? "rtl" : "ltr"}
        className="min-h-screen bg-gradient-to-b from-amber-100 via-sky-50 to-emerald-100 flex flex-col items-center justify-center p-6 relative overflow-hidden"
      >
        {/* Confetti burst */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="absolute top-0 w-4 h-4 rounded-sm animate-confetti"
              style={{
                left: `${(i * 4.2 + 2) % 98}%`,
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDelay: `${(i % 6) * 0.12}s`,
              }}
            />
          ))}
        </div>

        <div className="bg-white rounded-[2rem] p-8 sm:p-10 max-w-lg w-full shadow-2xl border-4 border-amber-300 text-center animate-pop relative z-10">
          <div className="text-7xl sm:text-8xl mb-4 animate-float">
            {sticker}
          </div>

          <h2
            className={`text-3xl sm:text-4xl font-extrabold text-slate-800 mb-2 ${
              level.rtl ? "arabic-text" : ""
            }`}
          >
            {level.rtl ? "أَحْسَنْتَ! رَائِعٌ جِدًّا!" : "Super gemacht!"}
          </h2>

          <p
            className={`text-lg font-bold text-slate-500 mb-6 ${
              level.rtl ? "arabic-text" : ""
            }`}
          >
            {level.title}
          </p>

          <div className="flex items-center justify-center gap-4 mb-6">
            {[1, 2, 3].map((starNum) => (
              <span
                key={starNum}
                className={`text-6xl transition-all ${
                  starNum <= earnedStars
                    ? "scale-110 drop-shadow-md"
                    : "opacity-20 grayscale"
                }`}
              >
                ⭐
              </span>
            ))}
          </div>

          <div className="inline-block px-5 py-2 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-lg mb-8">
            {level.rtl
              ? `${finalScore} مِنْ ${totalQuestions} مِنَ الْمُحَاوَلَةِ الْأُولَى`
              : `${finalScore} von ${totalQuestions} beim ersten Versuch!`}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleReplay}
              className="flex-1 min-h-[64px] rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xl shadow-md active:scale-95 transition-transform"
            >
              🔄 {level.rtl ? "الْعَبْ مُجَدَّدًا" : "Nochmal spielen"}
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                onExit();
              }}
              className="flex-1 min-h-[64px] rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xl shadow-md active:scale-95 transition-transform"
            >
              🗺️ {level.rtl ? "قَائِمَةُ الْمُسْتَوَيَات" : "Zu den Levels"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!question) return null;

  const promptIsArabic = level.rtl || containsArabic(question.prompt);
  const progressPct = Math.round(((currentIdx + 1) / totalQuestions) * 100);
  const hasAudio = Boolean(question.speak_text || question.audio_file);

  return (
    <div
      dir={level.rtl ? "rtl" : "ltr"}
      className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-indigo-50 flex flex-col"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b-2 border-sky-100 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              playTap();
              onExit();
            }}
            aria-label="Back to levels"
            className="min-w-[56px] min-h-[56px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-2xl flex items-center justify-center active:scale-95"
          >
            {level.rtl ? "→" : "←"}
          </button>

          <div className="flex-1">
            <div className="flex items-center justify-between text-sm font-extrabold text-slate-600 mb-1">
              <span className={level.rtl ? "arabic-text" : ""}>
                {level.icon} {level.title}
              </span>
              <span>
                {currentIdx + 1} / {totalQuestions}
              </span>
            </div>
            <div className="h-4 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: level.theme_color,
                }}
              />
            </div>
          </div>

          {question.hint && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setShowHint((prev) => !prev);
              }}
              aria-label="Toggle hint"
              className={`min-w-[56px] min-h-[56px] rounded-2xl font-bold text-2xl flex items-center justify-center active:scale-95 transition-colors ${
                showHint
                  ? "bg-amber-300 text-amber-950"
                  : "bg-amber-100 hover:bg-amber-200 text-amber-800"
              }`}
            >
              💡
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onToggleMute();
            }}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className={`min-w-[56px] min-h-[56px] rounded-2xl font-bold text-2xl flex items-center justify-center active:scale-95 ${
              muted
                ? "bg-rose-100 text-rose-700"
                : "bg-sky-100 hover:bg-sky-200 text-sky-700"
            }`}
          >
            {muted ? "🔇" : "🔊"}
          </button>
        </div>
      </header>

      {/* Main Question Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div
          className={`w-full max-w-4xl bg-white rounded-[2rem] shadow-xl border-4 p-5 sm:p-8 transition-all relative ${
            showSuccessBurst
              ? "border-emerald-400 ring-8 ring-emerald-100"
              : "border-sky-100"
          }`}
        >
          {/* Question Prompt + Large Speaker Button */}
          <div className="flex items-center justify-center gap-4 mb-5 flex-wrap">
            {hasAudio && (
              <button
                type="button"
                onClick={() => speakCurrentQuestion(question)}
                aria-label="Play question audio"
                className="min-w-[68px] min-h-[68px] rounded-full bg-sky-500 hover:bg-sky-600 text-white text-3xl flex items-center justify-center shadow-lg active:scale-90 transition-transform shrink-0"
              >
                🔊
              </button>
            )}
            <h2
              dir={promptIsArabic ? "rtl" : "ltr"}
              className={`text-2xl sm:text-3xl font-extrabold text-slate-800 text-center ${
                promptIsArabic ? "arabic-text text-3xl sm:text-4xl" : ""
              }`}
            >
              {question.prompt}
            </h2>
          </div>

          {showHint && question.hint && (
            <div
              dir={containsArabic(question.hint) ? "rtl" : "ltr"}
              className={`mb-5 px-5 py-3 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-900 font-bold text-lg text-center ${
                containsArabic(question.hint) ? "arabic-text text-xl" : ""
              }`}
            >
              💡 {question.hint}
            </div>
          )}

          {/* Engine Dispatch */}
          <div key={`${runId}-${question.id}`}>
            {question.type === "multiple_choice" && (
              <MultipleChoiceEngine
                question={question}
                rtl={level.rtl}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
            {question.type === "category_sort" && (
              <CategorySortEngine
                question={question}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
            {question.type === "sequence_builder" && (
              <SequenceBuilderEngine
                question={question}
                rtl={level.rtl}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
            {question.type === "visual_count" && (
              <VisualCountEngine
                question={question}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
            {question.type === "coin_builder" && (
              <CoinBuilderEngine
                question={question}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
            {question.type === "memory_match" && (
              <MemoryMatchEngine
                question={question}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
            {question.type === "shape_puzzle" && (
              <ShapePuzzleEngine
                question={question}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
            {question.type === "vehicle_builder" && (
              <VehicleBuilderEngine
                question={question}
                locked={showSuccessBurst}
                onCorrect={handleCorrect}
                onWrong={handleWrong}
              />
            )}
          </div>

          {/* Gentle celebratory badge on correct answer */}
          {showSuccessBurst && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[1.8rem] bg-emerald-400/15">
              <div className="bg-emerald-500 text-white px-8 py-4 rounded-full text-3xl sm:text-4xl font-extrabold shadow-2xl animate-pop">
                ✨ {level.rtl ? "مُمْتَاز!" : "Richtig!"} ✨
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
