import React, { useMemo, useRef, useState } from "react";
import type { PuzzleShapeKind, ShapePuzzlePiece, ShapePuzzleQuestion } from "../../types";
import { playCorrect, playTap } from "../../utils/soundFx";
import { speakPrompt } from "../../utils/speech";

const ShapeSvg: React.FC<{
  shape: PuzzleShapeKind;
  color: string;
  ghost?: boolean;
  size?: number;
}> = ({ shape, color, ghost = false, size = 84 }) => {
  const fill = ghost ? `${color}22` : color;
  const stroke = ghost ? color : "#1E293B28";
  const strokeWidth = ghost ? 4.5 : 3;
  const dash = ghost ? "7 5" : undefined;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {shape === "circle" && (
        <circle
          cx="50"
          cy="50"
          r="38"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
      {shape === "square" && (
        <rect
          x="14"
          y="14"
          width="72"
          height="72"
          rx="14"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
      {shape === "triangle" && (
        <polygon
          points="50,12 88,84 12,84"
          strokeLinejoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
      {shape === "star" && (
        <polygon
          points="50,10 61,36 90,38 68,56 75,85 50,70 25,85 32,56 10,38 39,36"
          strokeLinejoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
      {shape === "heart" && (
        <path
          d="M50 86 C20 66 10 47 10 32 C10 18 22 10 34 10 C42 10 47 15 50 21 C53 15 58 10 66 10 C78 10 90 18 90 32 C90 47 80 66 50 86 Z"
          strokeLinejoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
      {shape === "diamond" && (
        <polygon
          points="50,10 88,50 50,90 12,50"
          strokeLinejoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
      {shape === "moon" && (
        <path
          d="M65 14 A36 36 0 1 0 84 68 A28 28 0 1 1 65 14 Z"
          strokeLinejoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
      {shape === "hexagon" && (
        <polygon
          points="50,10 86,30 86,70 50,90 14,70 14,30"
          strokeLinejoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
        />
      )}
    </svg>
  );
};

function renderPieceGraphic(piece: ShapePuzzlePiece, ghost: boolean, size = 80) {
  if (piece.shape) {
    return <ShapeSvg shape={piece.shape} color={piece.color} ghost={ghost} size={size} />;
  }
  return (
    <span
      className={`leading-none select-none transition-all ${
        size >= 80 ? "text-6xl sm:text-7xl" : "text-5xl sm:text-6xl"
      } ${ghost ? "brightness-0 opacity-20" : ""}`}
    >
      {piece.visual}
    </span>
  );
}

interface ShapePuzzleEngineProps {
  question: ShapePuzzleQuestion;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const ShapePuzzleEngine: React.FC<ShapePuzzleEngineProps> = ({
  question,
  locked,
  onCorrect,
  onWrong,
}) => {
  // Shuffle tray pieces deterministically away from slot order
  const trayPieces = useMemo(() => {
    const arr = [...question.pieces];
    if (arr.length >= 2) {
      const first = arr.shift()!;
      arr.push(first);
      if (arr.length >= 4) {
        [arr[0], arr[2]] = [arr[2], arr[0]];
      }
    }
    return arr;
  }, [question.pieces]);

  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [wobbleSlotId, setWobbleSlotId] = useState<string | null>(null);

  // Pointer drag state for touch tablets
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [hoveredSlotId, setHoveredSlotId] = useState<string | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const movedRef = useRef(false);

  const placePiece = (pieceId: string, slotId: string) => {
    if (locked || placedIds.includes(slotId)) return;
    if (pieceId === slotId) {
      const nextPlaced = [...placedIds, pieceId];
      setPlacedIds(nextPlaced);
      setSelectedPieceId(null);

      const pieceObj = question.pieces.find((p) => p.id === pieceId);
      if (pieceObj) {
        speakPrompt({ text: pieceObj.label, lang: question.speak_lang || "de-DE" });
      }

      if (nextPlaced.length === question.pieces.length) {
        onCorrect();
      } else {
        playCorrect();
      }
    } else {
      setWobbleSlotId(slotId);
      onWrong();
      window.setTimeout(() => {
        setWobbleSlotId((cur) => (cur === slotId ? null : cur));
      }, 460);
    }
  };

  const findSlotAt = (x: number, y: number): string | null => {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const slot = el.closest<HTMLElement>("[data-puzzle-slot-id]");
      if (slot?.dataset.puzzleSlotId) return slot.dataset.puzzleSlotId;
    }
    return null;
  };

  const handlePiecePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    piece: ShapePuzzlePiece
  ) => {
    if (locked || placedIds.includes(piece.id)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    setDraggingId(piece.id);
    setDragOffset({ x: 0, y: 0 });
    playTap();
  };

  const handlePiecePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingId || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > 8) {
      movedRef.current = true;
    }
    setDragOffset({ x: dx, y: dy });
    setHoveredSlotId(findSlotAt(e.clientX, e.clientY));
  };

  const handlePiecePointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    piece: ShapePuzzlePiece
  ) => {
    if (!draggingId) return;
    const dropSlot = findSlotAt(e.clientX, e.clientY);
    const wasDrag = movedRef.current;

    setDraggingId(null);
    setDragOffset({ x: 0, y: 0 });
    setHoveredSlotId(null);
    startRef.current = null;

    if (wasDrag && dropSlot) {
      placePiece(piece.id, dropSlot);
    } else if (!wasDrag) {
      // Friendly toddler tap behavior:
      // 1st tap selects & announces piece; 2nd tap on the SAME piece auto-snaps it!
      if (selectedPieceId === piece.id) {
        placePiece(piece.id, piece.id);
      } else {
        setSelectedPieceId(piece.id);
        speakPrompt({ text: piece.label, lang: question.speak_lang || "de-DE" });
      }
    }
  };

  const handleSlotTap = (slotId: string) => {
    if (locked || placedIds.includes(slotId)) return;
    if (selectedPieceId) {
      placePiece(selectedPieceId, slotId);
    } else {
      playTap();
    }
  };

  const gridCols =
    question.pieces.length === 2
      ? "grid-cols-2 max-w-lg"
      : question.pieces.length === 3
      ? "grid-cols-3 max-w-2xl"
      : "grid-cols-2 sm:grid-cols-4 max-w-3xl";

  return (
    <div className="flex flex-col items-center gap-6" dir="ltr">
      {question.theme && (
        <span className="px-5 py-1.5 rounded-full bg-violet-100 text-violet-800 font-extrabold text-lg">
          🧩 {question.theme}
        </span>
      )}

      {/* Puzzle Silhouette Board */}
      <div
        className={`w-full rounded-[2rem] bg-gradient-to-b from-amber-50 to-sky-50 border-4 border-amber-200 p-5 sm:p-6 grid gap-4 ${gridCols}`}
      >
        {question.pieces.map((piece) => {
          const isPlaced = placedIds.includes(piece.id);
          const isHovered = hoveredSlotId === piece.id && !isPlaced;
          const isWobbling = wobbleSlotId === piece.id;

          return (
            <button
              key={piece.id}
              type="button"
              data-puzzle-slot-id={piece.id}
              onClick={() => handleSlotTap(piece.id)}
              disabled={isPlaced || locked}
              style={{
                borderColor: isPlaced
                  ? "#10B981"
                  : isHovered
                  ? "#F59E0B"
                  : `${piece.color}77`,
              }}
              className={`min-h-[126px] sm:min-h-[144px] rounded-3xl border-4 flex flex-col items-center justify-center gap-1.5 transition-all ${
                isPlaced
                  ? "bg-white shadow-lg animate-pop border-solid"
                  : isHovered
                  ? "bg-amber-100/80 scale-105 border-dashed"
                  : selectedPieceId
                  ? "bg-white/75 border-dashed hover:bg-amber-50"
                  : "bg-white/60 border-dashed"
              } ${isWobbling ? "animate-wobble bg-rose-50" : ""}`}
            >
              {renderPieceGraphic(piece, !isPlaced, 86)}
              <span
                className={`text-base font-extrabold ${
                  isPlaced ? "text-slate-700" : "text-slate-400"
                }`}
              >
                {isPlaced ? piece.label : "?"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Chunky Draggable / Tappable Piece Tray */}
      <div className="flex items-center justify-center flex-wrap gap-4 w-full max-w-3xl">
        {trayPieces.map((piece) => {
          const isPlaced = placedIds.includes(piece.id);
          const isSelected = selectedPieceId === piece.id;
          const isDragging = draggingId === piece.id;

          return (
            <button
              key={piece.id}
              type="button"
              disabled={isPlaced || locked}
              onPointerDown={(e) => handlePiecePointerDown(e, piece)}
              onPointerMove={handlePiecePointerMove}
              onPointerUp={(e) => handlePiecePointerUp(e, piece)}
              onPointerCancel={(e) => handlePiecePointerUp(e, piece)}
              style={{
                transform: isDragging
                  ? `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(1.1)`
                  : undefined,
                touchAction: "none",
              }}
              className={`relative min-w-[116px] min-h-[116px] px-4 py-3 rounded-3xl border-4 flex flex-col items-center justify-center gap-1 shadow-lg transition-shadow select-none ${
                isPlaced
                  ? "opacity-20 scale-90 bg-slate-100 border-slate-200 pointer-events-none"
                  : isDragging
                  ? "z-30 bg-white border-amber-400 shadow-2xl cursor-grabbing"
                  : isSelected
                  ? "bg-amber-50 border-amber-400 ring-4 ring-amber-200 scale-105"
                  : "bg-white hover:bg-sky-50 border-sky-200 cursor-grab"
              }`}
            >
              {renderPieceGraphic(piece, false, 72)}
              <span className="text-base font-extrabold text-slate-700">
                {piece.label}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-sm font-bold text-slate-400 text-center">
        Ziehe ein Teil in seinen Schatten oder tippe es doppelt an!
      </p>
    </div>
  );
};
