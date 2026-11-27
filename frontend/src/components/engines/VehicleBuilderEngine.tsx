import React, { useMemo, useRef, useState } from "react";
import type {
  VehicleBuilderQuestion,
  VehiclePart,
  VehicleTemplate,
} from "../../types";
import { playCorrect, playTap } from "../../utils/soundFx";
import { speakPrompt } from "../../utils/speech";

interface SlotGeometry {
  slotId: string;
  render: (color: string, ghost: boolean) => React.ReactNode;
}

function strokeProps(color: string, ghost: boolean) {
  return ghost
    ? {
        fill: `${color}24`,
        stroke: color,
        strokeWidth: 4,
        strokeDasharray: "7 5",
      }
    : {
        fill: color,
        stroke: "#0F172A33",
        strokeWidth: 3,
      };
}

function renderWheel(cx: number, cy: number, r: number, color: string, ghost: boolean) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} {...strokeProps(color, ghost)} />
      {!ghost && (
        <>
          <circle cx={cx} cy={cy} r={r * 0.5} fill="#E2E8F0" />
          <circle cx={cx} cy={cy} r={r * 0.2} fill="#64748B" />
        </>
      )}
    </g>
  );
}

function getVehicleSlots(vehicle: VehicleTemplate): Record<string, SlotGeometry["render"]> {
  switch (vehicle) {
    case "car":
    case "police_car":
      return {
        body: (c, g) => (
          <g>
            <rect x="75" y="105" width="270" height="62" rx="22" {...strokeProps(c, g)} />
            {!g && <circle cx="332" cy="134" r="9" fill="#FEF08A" />}
            {!g && <rect x="82" y="128" width="12" height="14" rx="4" fill="#FCA5A5" />}
          </g>
        ),
        roof: (c, g) => (
          <path
            d="M128 108 L158 58 L266 58 L296 108 Z"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        siren: (c, g) => (
          <rect x="194" y="34" width="36" height="24" rx="10" {...strokeProps(c, g)} />
        ),
        wheel_left: (c, g) => renderWheel(138, 168, 30, c, g),
        wheel_right: (c, g) => renderWheel(284, 168, 30, c, g),
      };

    case "fire_truck":
      return {
        body: (c, g) => (
          <g>
            <rect x="65" y="88" width="290" height="78" rx="16" {...strokeProps(c, g)} />
            {!g && <rect x="275" y="102" width="58" height="32" rx="8" fill="#BAE6FD" />}
          </g>
        ),
        ladder: (c, g) => (
          <g>
            <rect x="82" y="54" width="185" height="24" rx="6" {...strokeProps(c, g)} />
            {!g &&
              [105, 135, 165, 195, 225, 250].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="56"
                  x2={x}
                  y2="76"
                  stroke="#92400E"
                  strokeWidth="4"
                />
              ))}
          </g>
        ),
        siren: (c, g) => (
          <rect x="292" y="60" width="36" height="26" rx="10" {...strokeProps(c, g)} />
        ),
        wheel_left: (c, g) => renderWheel(130, 168, 30, c, g),
        wheel_right: (c, g) => renderWheel(295, 168, 30, c, g),
      };

    case "bus":
      return {
        body: (c, g) => (
          <rect x="60" y="62" width="300" height="104" rx="20" {...strokeProps(c, g)} />
        ),
        windows: (c, g) => (
          <g>
            <rect x="82" y="80" width="52" height="36" rx="8" {...strokeProps(c, g)} />
            <rect x="148" y="80" width="52" height="36" rx="8" {...strokeProps(c, g)} />
            <rect x="214" y="80" width="52" height="36" rx="8" {...strokeProps(c, g)} />
            <rect x="280" y="80" width="60" height="36" rx="8" {...strokeProps(c, g)} />
          </g>
        ),
        wheel_left: (c, g) => renderWheel(132, 168, 29, c, g),
        wheel_right: (c, g) => renderWheel(292, 168, 29, c, g),
      };

    case "dump_truck":
      return {
        bed: (c, g) => (
          <polygon
            points="72,72 240,72 232,158 84,158"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        cab: (c, g) => (
          <g>
            <path
              d="M245 84 L322 84 L348 122 L348 160 L245 160 Z"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
            {!g && <rect x="262" y="98" width="52" height="28" rx="6" fill="#BAE6FD" />}
          </g>
        ),
        wheel_left: (c, g) => renderWheel(136, 168, 30, c, g),
        wheel_right: (c, g) => renderWheel(296, 168, 30, c, g),
      };

    case "tractor":
      return {
        body: (c, g) => (
          <g>
            <rect x="200" y="102" width="136" height="58" rx="14" {...strokeProps(c, g)} />
            {!g && <rect x="298" y="66" width="14" height="38" rx="4" fill="#334155" />}
          </g>
        ),
        cab: (c, g) => (
          <g>
            <rect x="108" y="56" width="102" height="102" rx="14" {...strokeProps(c, g)} />
            {!g && <rect x="124" y="72" width="70" height="44" rx="8" fill="#BAE6FD" />}
          </g>
        ),
        wheel_big: (c, g) => renderWheel(148, 162, 42, c, g),
        wheel_small: (c, g) => renderWheel(298, 174, 24, c, g),
      };

    case "plane":
      return {
        body: (c, g) => (
          <g>
            <rect x="88" y="88" width="234" height="52" rx="26" {...strokeProps(c, g)} />
            {!g && (
              <>
                <circle cx="160" cy="112" r="9" fill="#E0F2FE" />
                <circle cx="195" cy="112" r="9" fill="#E0F2FE" />
                <circle cx="230" cy="112" r="9" fill="#E0F2FE" />
                <circle cx="268" cy="112" r="11" fill="#BAE6FD" />
              </>
            )}
          </g>
        ),
        wings: (c, g) => (
          <g>
            <polygon
              points="182,92 228,92 204,34 176,34"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
            <polygon
              points="182,136 232,136 206,196 176,196"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
          </g>
        ),
        tail: (c, g) => (
          <polygon
            points="82,92 126,92 104,42 72,42"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        propeller: (c, g) => (
          <g>
            <ellipse cx="334" cy="114" rx="12" ry="44" {...strokeProps(c, g)} />
            {!g && <circle cx="334" cy="114" r="10" fill="#1E293B" />}
          </g>
        ),
      };

    case "helicopter":
      return {
        body: (c, g) => (
          <g>
            <rect x="140" y="86" width="164" height="78" rx="38" {...strokeProps(c, g)} />
            {!g && <path d="M235 94 Q292 94 294 128 L235 128 Z" fill="#BAE6FD" />}
          </g>
        ),
        rotor: (c, g) => (
          <g>
            <rect x="115" y="42" width="214" height="16" rx="8" {...strokeProps(c, g)} />
            {!g && <rect x="215" y="58" width="14" height="28" fill="#475569" />}
          </g>
        ),
        tail: (c, g) => (
          <g>
            <polygon
              points="70,104 148,112 148,132 70,126"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
            <circle cx="72" cy="114" r="18" {...strokeProps(c, g)} />
          </g>
        ),
        skids: (c, g) => (
          <g>
            <rect x="148" y="182" width="148" height="12" rx="6" {...strokeProps(c, g)} />
            <rect x="176" y="162" width="10" height="22" {...strokeProps(c, g)} />
            <rect x="254" y="162" width="10" height="22" {...strokeProps(c, g)} />
          </g>
        ),
      };

    case "rocket":
      return {
        body: (c, g) => (
          <rect x="168" y="76" width="84" height="110" rx="14" {...strokeProps(c, g)} />
        ),
        nose: (c, g) => (
          <polygon
            points="210,18 252,78 168,78"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        window: (c, g) => (
          <circle cx="210" cy="122" r="24" {...strokeProps(c, g)} />
        ),
        fins: (c, g) => (
          <g>
            <polygon
              points="168,140 124,192 168,184"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
            <polygon
              points="252,140 296,192 252,184"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
          </g>
        ),
      };

    case "boat":
      return {
        hull: (c, g) => (
          <polygon
            points="78,142 342,142 308,192 112,192"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        sail: (c, g) => (
          <g>
            {!g && <rect x="206" y="42" width="8" height="100" fill="#78350F" />}
            <polygon
              points="214,46 318,136 214,136"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
            <polygon
              points="204,64 132,136 204,136"
              strokeLinejoin="round"
              {...strokeProps(c, g)}
            />
          </g>
        ),
        flag: (c, g) => (
          <polygon
            points="210,20 264,34 210,48"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
      };

    case "train":
      return {
        body: (c, g) => (
          <rect x="176" y="96" width="166" height="68" rx="16" {...strokeProps(c, g)} />
        ),
        cab: (c, g) => (
          <g>
            <rect x="82" y="58" width="102" height="106" rx="14" {...strokeProps(c, g)} />
            {!g && <rect x="100" y="76" width="66" height="38" rx="8" fill="#BAE6FD" />}
          </g>
        ),
        chimney: (c, g) => (
          <polygon
            points="276,44 316,44 308,98 284,98"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        wheel_left: (c, g) => renderWheel(138, 170, 29, c, g),
        wheel_right: (c, g) => renderWheel(286, 170, 29, c, g),
      };

    case "jet":
      return {
        body: (c, g) => (
          <path
            d="M84 126 Q210 86 350 116 Q240 148 84 134 Z"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        cockpit: (c, g) => (
          <ellipse cx="258" cy="100" rx="34" ry="16" {...strokeProps(c, g)} />
        ),
        wings: (c, g) => (
          <polygon
            points="164,120 248,120 202,188 156,188"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
        tail: (c, g) => (
          <polygon
            points="92,118 142,118 104,56 80,56"
            strokeLinejoin="round"
            {...strokeProps(c, g)}
          />
        ),
      };
  }
}

function getSceneBg(vehicle: VehicleTemplate): string {
  if (vehicle === "rocket") return "from-indigo-900 via-indigo-800 to-slate-900";
  if (vehicle === "plane" || vehicle === "helicopter" || vehicle === "jet") {
    return "from-sky-200 via-sky-100 to-white";
  }
  if (vehicle === "boat") return "from-sky-200 via-cyan-100 to-blue-300";
  return "from-sky-100 via-emerald-50 to-slate-200";
}

function getPartPreviewIcon(part: VehiclePart): React.ReactNode {
  const c = part.color;
  switch (part.part_kind) {
    case "wheel":
    case "wheel_big":
      return (
        <svg width="64" height="64" viewBox="0 0 80 80">
          {renderWheel(40, 40, part.part_kind === "wheel_big" ? 34 : 28, c, false)}
        </svg>
      );
    case "ladder":
      return (
        <svg width="72" height="54" viewBox="0 0 100 60">
          <rect x="8" y="18" width="84" height="24" rx="5" fill={c} />
          {[22, 40, 58, 76].map((x) => (
            <line key={x} x1={x} y1="20" x2={x} y2="40" stroke="#92400E" strokeWidth="4" />
          ))}
        </svg>
      );
    case "siren":
      return (
        <svg width="64" height="54" viewBox="0 0 80 60">
          <rect x="20" y="16" width="40" height="30" rx="12" fill={c} />
          <line x1="40" y1="4" x2="40" y2="12" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
          <line x1="16" y1="10" x2="22" y2="16" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
          <line x1="64" y1="10" x2="58" y2="16" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "wings":
      return (
        <svg width="72" height="60" viewBox="0 0 90 70">
          <polygon points="20,60 44,10 72,10 56,60" fill={c} />
        </svg>
      );
    case "propeller":
      return (
        <svg width="64" height="64" viewBox="0 0 80 80">
          <ellipse cx="40" cy="40" rx="12" ry="34" fill={c} />
          <circle cx="40" cy="40" r="9" fill="#1E293B" />
        </svg>
      );
    case "rotor":
      return (
        <svg width="76" height="54" viewBox="0 0 100 60">
          <rect x="6" y="18" width="88" height="14" rx="7" fill={c} />
          <rect x="44" y="32" width="12" height="20" fill="#475569" />
        </svg>
      );
    case "sail":
      return (
        <svg width="68" height="64" viewBox="0 0 80 80">
          <polygon points="36,10 72,68 36,68" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="3" />
          <polygon points="32,24 8,68 32,68" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="3" />
        </svg>
      );
    case "flag":
      return (
        <svg width="64" height="54" viewBox="0 0 80 60">
          <polygon points="18,10 68,26 18,44" fill={c} />
        </svg>
      );
    case "rocket_nose":
      return (
        <svg width="64" height="64" viewBox="0 0 80 80">
          <polygon points="40,10 68,66 12,66" fill={c} />
        </svg>
      );
    case "round_window":
      return (
        <svg width="60" height="60" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="26" fill={c} stroke="#334155" strokeWidth="5" />
        </svg>
      );
    case "rocket_fins":
      return (
        <svg width="72" height="58" viewBox="0 0 90 70">
          <polygon points="36,16 10,60 36,54" fill={c} />
          <polygon points="54,16 80,60 54,54" fill={c} />
        </svg>
      );
    case "chimney":
      return (
        <svg width="60" height="60" viewBox="0 0 80 80">
          <polygon points="22,16 58,16 50,66 30,66" fill={c} />
        </svg>
      );
    case "windows":
      return (
        <svg width="76" height="52" viewBox="0 0 100 60">
          <rect x="8" y="14" width="24" height="30" rx="5" fill={c} />
          <rect x="38" y="14" width="24" height="30" rx="5" fill={c} />
          <rect x="68" y="14" width="24" height="30" rx="5" fill={c} />
        </svg>
      );
    default:
      return (
        <svg width="72" height="56" viewBox="0 0 100 70">
          <rect x="10" y="16" width="80" height="38" rx="14" fill={c} />
        </svg>
      );
  }
}

interface VehicleBuilderEngineProps {
  question: VehicleBuilderQuestion;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const VehicleBuilderEngine: React.FC<VehicleBuilderEngineProps> = ({
  question,
  locked,
  onCorrect,
  onWrong,
}) => {
  const trayParts = useMemo(() => {
    const arr = [...question.parts];
    if (arr.length >= 2) {
      const first = arr.shift()!;
      arr.push(first);
    }
    return arr;
  }, [question.parts]);

  // Map of slot_id -> placed part_id
  const [placedBySlot, setPlacedBySlot] = useState<Record<string, string>>({});
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [completedZoom, setCompletedZoom] = useState(false);

  const [draggingPartId, setDraggingPartId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const movedRef = useRef(false);

  const placedPartIds = Object.values(placedBySlot);
  const slotRenderers = useMemo(
    () => getVehicleSlots(question.vehicle),
    [question.vehicle]
  );

  const snapPartToSlot = (part: VehiclePart, targetSlotId: string) => {
    if (locked || placedPartIds.includes(part.id) || placedBySlot[targetSlotId]) {
      return;
    }
    const targetPartSpec = question.parts.find((p) => p.slot_id === targetSlotId);
    if (!targetPartSpec) return;

    if (targetPartSpec.part_kind === part.part_kind) {
      const nextPlaced = { ...placedBySlot, [targetSlotId]: part.id };
      setPlacedBySlot(nextPlaced);
      setSelectedPartId(null);

      speakPrompt({ text: part.label, lang: question.speak_lang || "de-DE" });

      if (Object.keys(nextPlaced).length === question.parts.length) {
        setCompletedZoom(true);
        onCorrect();
      } else {
        playCorrect();
      }
    } else {
      onWrong();
    }
  };

  const findAutoMatchingSlot = (part: VehiclePart): string | null => {
    const match = question.parts.find(
      (p) => p.part_kind === part.part_kind && !placedBySlot[p.slot_id]
    );
    return match ? match.slot_id : null;
  };

  const findSlotAtPoint = (x: number, y: number): string | null => {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const slotEl = el.closest<HTMLElement>("[data-vehicle-slot-id]");
      if (slotEl?.dataset.vehicleSlotId) return slotEl.dataset.vehicleSlotId;
    }
    return null;
  };

  const handlePartPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    part: VehiclePart
  ) => {
    if (locked || placedPartIds.includes(part.id)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    setDraggingPartId(part.id);
    setDragOffset({ x: 0, y: 0 });
    playTap();
  };

  const handlePartPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingPartId || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > 8) movedRef.current = true;
    setDragOffset({ x: dx, y: dy });
  };

  const handlePartPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    part: VehiclePart
  ) => {
    if (!draggingPartId) return;
    const dropSlot = findSlotAtPoint(e.clientX, e.clientY);
    const wasDrag = movedRef.current;

    setDraggingPartId(null);
    setDragOffset({ x: 0, y: 0 });
    startRef.current = null;

    if (wasDrag) {
      if (dropSlot) {
        snapPartToSlot(part, dropSlot);
      } else {
        // Check if toddler dropped anywhere onto the vehicle blueprint canvas -> magnetic assist!
        const overCanvas = document
          .elementsFromPoint(e.clientX, e.clientY)
          .some((el) => el.closest("[data-vehicle-canvas]"));
        if (overCanvas) {
          const autoSlot = findAutoMatchingSlot(part);
          if (autoSlot) snapPartToSlot(part, autoSlot);
        }
      }
    } else {
      // Friendly under-3 tap interaction: tap a part to snap it straight onto its spot!
      if (selectedPartId === part.id) {
        const autoSlot = findAutoMatchingSlot(part);
        if (autoSlot) snapPartToSlot(part, autoSlot);
      } else {
        setSelectedPartId(part.id);
        speakPrompt({ text: part.label, lang: question.speak_lang || "de-DE" });
      }
    }
  };

  const handleSlotClick = (slotId: string) => {
    if (locked || placedBySlot[slotId]) return;
    if (selectedPartId) {
      const part = question.parts.find((p) => p.id === selectedPartId);
      if (part) snapPartToSlot(part, slotId);
    } else {
      playTap();
    }
  };

  const isRocket = question.vehicle === "rocket";
  const isAir =
    question.vehicle === "plane" ||
    question.vehicle === "helicopter" ||
    question.vehicle === "jet";

  return (
    <div className="flex flex-col items-center gap-6" dir="ltr">
      {/* Interactive SVG Blueprint Canvas */}
      <div
        data-vehicle-canvas="true"
        className={`w-full max-w-2xl rounded-[2rem] border-4 border-sky-200 bg-gradient-to-b ${getSceneBg(
          question.vehicle
        )} p-3 sm:p-4 shadow-inner overflow-hidden relative`}
      >
        <div
          className="transition-transform duration-700 ease-in"
          style={{
            transform: completedZoom
              ? isRocket
                ? "translateY(-80px) scale(1.06)"
                : isAir
                ? "translate(90px, -24px) scale(1.05)"
                : "translateX(95px)"
              : "none",
          }}
        >
          <svg
            viewBox="0 0 420 220"
            className="w-full h-auto max-h-[260px] select-none"
            role="img"
            aria-label={question.vehicle_name}
          >
            {/* Scenery details */}
            {isRocket && (
              <g fill="#FEF08A" opacity="0.8">
                <circle cx="55" cy="40" r="3" />
                <circle cx="95" cy="85" r="2.5" />
                <circle cx="350" cy="48" r="3.5" />
                <circle cx="372" cy="110" r="2.5" />
                <circle cx="60" cy="160" r="2" />
              </g>
            )}
            {isAir && (
              <g fill="#FFFFFF" opacity="0.85">
                <ellipse cx="75" cy="48" rx="34" ry="15" />
                <ellipse cx="348" cy="182" rx="42" ry="16" />
              </g>
            )}
            {question.vehicle === "boat" && (
              <path
                d="M0 184 Q35 170 70 184 T140 184 T210 184 T280 184 T350 184 T420 184 L420 220 L0 220 Z"
                fill="#0284C7"
                opacity="0.65"
              />
            )}
            {!isRocket && !isAir && question.vehicle !== "boat" && (
              <g>
                <rect x="0" y="186" width="420" height="34" fill="#64748B" />
                <line
                  x1="16"
                  y1="203"
                  x2="404"
                  y2="203"
                  stroke="#F8FAFC"
                  strokeWidth="4"
                  strokeDasharray="24 18"
                />
              </g>
            )}

            {/* Render each vehicle part slot (ghost outline until placed) */}
            {question.parts.map((partSpec) => {
              const placedId = placedBySlot[partSpec.slot_id];
              const isPlaced = Boolean(placedId);
              const renderer = slotRenderers[partSpec.slot_id];
              if (!renderer) return null;

              return (
                <g
                  key={partSpec.slot_id}
                  data-vehicle-slot-id={partSpec.slot_id}
                  onClick={() => handleSlotClick(partSpec.slot_id)}
                  className={isPlaced ? "" : "cursor-pointer"}
                >
                  {renderer(partSpec.color, !isPlaced)}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="absolute top-3 right-4 px-3 py-1 rounded-full bg-white/85 text-slate-700 font-extrabold text-sm shadow">
          {Object.keys(placedBySlot).length} / {question.parts.length} Teile
        </div>
      </div>

      {/* Chunky Vehicle Parts Tray */}
      <div className="flex items-center justify-center flex-wrap gap-3 sm:gap-4 w-full max-w-3xl">
        {trayParts.map((part) => {
          const isPlaced = placedPartIds.includes(part.id);
          const isSelected = selectedPartId === part.id;
          const isDragging = draggingPartId === part.id;

          return (
            <button
              key={part.id}
              type="button"
              disabled={isPlaced || locked}
              onPointerDown={(e) => handlePartPointerDown(e, part)}
              onPointerMove={handlePartPointerMove}
              onPointerUp={(e) => handlePartPointerUp(e, part)}
              onPointerCancel={(e) => handlePartPointerUp(e, part)}
              style={{
                transform: isDragging
                  ? `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(1.12)`
                  : undefined,
                touchAction: "none",
              }}
              className={`relative min-w-[108px] min-h-[108px] px-3 py-2.5 rounded-3xl border-4 flex flex-col items-center justify-center gap-1 shadow-md transition-shadow select-none ${
                isPlaced
                  ? "opacity-20 scale-90 bg-slate-100 border-slate-200 pointer-events-none"
                  : isDragging
                  ? "z-30 bg-white border-amber-400 shadow-2xl cursor-grabbing"
                  : isSelected
                  ? "bg-amber-50 border-amber-400 ring-4 ring-amber-200 scale-105"
                  : "bg-white hover:bg-sky-50 border-sky-200 cursor-grab"
              }`}
            >
              {getPartPreviewIcon(part)}
              <span className="text-sm sm:text-base font-extrabold text-slate-700">
                {part.label}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-sm font-bold text-slate-400 text-center">
        Ziehe die Teile auf das {question.vehicle_name} oder tippe ein Teil doppelt an!
      </p>
    </div>
  );
};
