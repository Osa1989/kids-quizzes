import React, { useRef, useState } from "react";
import type { CategorySortQuestion } from "../../types";
import { playTap } from "../../utils/soundFx";

interface CategorySortEngineProps {
  question: CategorySortQuestion;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const CategorySortEngine: React.FC<CategorySortEngineProps> = ({
  question,
  locked,
  onCorrect,
  onWrong,
}) => {
  const [wrongBuckets, setWrongBuckets] = useState<string[]>([]);
  const [wobbleBucket, setWobbleBucket] = useState<string | null>(null);
  const [solvedBucket, setSolvedBucket] = useState<string | null>(null);

  // Touch & pointer drag state
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [hoveredBucket, setHoveredBucket] = useState<string | null>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);

  const attemptSort = (bucketId: string) => {
    if (locked || solvedBucket) return;
    if (bucketId === question.correct_bucket) {
      setSolvedBucket(bucketId);
      onCorrect();
    } else {
      if (!wrongBuckets.includes(bucketId)) {
        setWrongBuckets((prev) => [...prev, bucketId]);
      }
      setWobbleBucket(bucketId);
      onWrong();
      window.setTimeout(() => {
        setWobbleBucket((curr) => (curr === bucketId ? null : curr));
      }, 480);
    }
  };

  const findBucketAtPoint = (x: number, y: number): string | null => {
    const elements = document.elementsFromPoint(x, y);
    for (const el of elements) {
      const bucketEl = el.closest<HTMLElement>("[data-bucket-id]");
      if (bucketEl?.dataset.bucketId) {
        return bucketEl.dataset.bucketId;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (locked || solvedBucket) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startPointRef.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
    setDragOffset({ x: 0, y: 0 });
    playTap();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !startPointRef.current) return;
    const dx = e.clientX - startPointRef.current.x;
    const dy = e.clientY - startPointRef.current.y;
    setDragOffset({ x: dx, y: dy });
    setHoveredBucket(findBucketAtPoint(e.clientX, e.clientY));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const targetBucket = findBucketAtPoint(e.clientX, e.clientY);
    setDragging(false);
    setDragOffset({ x: 0, y: 0 });
    setHoveredBucket(null);
    startPointRef.current = null;
    if (targetBucket) {
      attemptSort(targetBucket);
    }
  };

  const correctBucketObj = question.buckets.find(
    (b) => b.id === solvedBucket
  );

  return (
    <div className="flex flex-col items-center gap-7">
      {/* Draggable Target Card */}
      <div className="flex flex-col items-center">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            transform: dragging
              ? `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(1.06)`
              : "none",
            touchAction: "none",
          }}
          className={`relative z-10 px-10 py-6 rounded-3xl bg-gradient-to-b from-white to-sky-50 border-4 shadow-xl flex flex-col items-center gap-2 select-none cursor-grab active:cursor-grabbing transition-shadow ${
            dragging
              ? "border-sky-400 shadow-2xl"
              : solvedBucket
              ? "border-emerald-400 bg-emerald-50"
              : "border-sky-200"
          }`}
        >
          {question.visual && (
            <span className="text-7xl sm:text-8xl leading-none">
              {question.visual}
            </span>
          )}
          <div className="text-3xl sm:text-4xl font-black text-slate-800 mt-1 flex items-center gap-2">
            {correctBucketObj && (
              <span
                className="px-3 py-0.5 rounded-xl text-white"
                style={{ backgroundColor: correctBucketObj.color }}
              >
                {correctBucketObj.label}
              </span>
            )}
            <span>{question.display_word}</span>
          </div>
          {!solvedBucket && (
            <span className="text-xs font-bold text-slate-400 mt-1">
              Tippe eine Farbe oder ziehe die Karte hinein
            </span>
          )}
        </div>
      </div>

      {/* Colored Buckets */}
      <div
        className={`grid gap-4 w-full max-w-2xl ${
          question.buckets.length === 2 ? "grid-cols-2" : "grid-cols-3"
        }`}
      >
        {question.buckets.map((bucket) => {
          const isSolved = solvedBucket === bucket.id;
          const isWrong = wrongBuckets.includes(bucket.id);
          const isWobbling = wobbleBucket === bucket.id;
          const isHovered = hoveredBucket === bucket.id;

          return (
            <button
              key={bucket.id}
              type="button"
              data-bucket-id={bucket.id}
              onClick={() => attemptSort(bucket.id)}
              disabled={locked || Boolean(solvedBucket)}
              style={{
                backgroundColor: bucket.color,
              }}
              className={`min-h-[96px] sm:min-h-[112px] rounded-3xl text-white font-black text-3xl sm:text-4xl shadow-lg flex flex-col items-center justify-center transition-all active:scale-95 ${
                isSolved
                  ? "ring-8 ring-emerald-300 scale-105"
                  : isHovered
                  ? "ring-8 ring-amber-300 scale-105"
                  : isWrong
                  ? "opacity-45"
                  : "hover:brightness-110"
              } ${isWobbling ? "animate-wobble" : ""}`}
            >
              <span>{bucket.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
