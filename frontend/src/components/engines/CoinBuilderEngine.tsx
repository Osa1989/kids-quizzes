import React, { useState } from "react";
import type { CoinBuilderQuestion } from "../../types";
import { playCoin, playTap } from "../../utils/soundFx";

function formatCents(cents: number): string {
  if (cents < 100) {
    return `${cents} ct`;
  }
  const euros = Math.floor(cents / 100);
  const rem = cents % 100;
  return `${euros},${rem.toString().padStart(2, "0")} €`;
}

const EuroCoinSvg: React.FC<{ cents: number; size?: number }> = ({
  cents,
  size = 74,
}) => {
  const is2Euro = cents === 200;
  const is1Euro = cents === 100;
  const isCopper = cents <= 5;
  const label = cents >= 100 ? `${cents / 100} €` : `${cents} ct`;

  const outerFill = is2Euro
    ? "#CBD5E1"
    : is1Euro
    ? "#FACC15"
    : isCopper
    ? "#D97706"
    : "#FBBF24";
  const outerStroke = is2Euro
    ? "#64748B"
    : is1Euro
    ? "#B45309"
    : isCopper
    ? "#92400E"
    : "#B45309";
  const innerFill = is2Euro
    ? "#FACC15"
    : is1Euro
    ? "#E2E8F0"
    : isCopper
    ? "#B45309"
    : "#FDE047";
  const textColor = isCopper ? "#FFFBEB" : "#1E293B";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      aria-hidden="true"
      className="drop-shadow-sm"
    >
      <circle
        cx="40"
        cy="40"
        r="36"
        fill={outerFill}
        stroke={outerStroke}
        strokeWidth="4"
      />
      <circle
        cx="40"
        cy="40"
        r={is2Euro || is1Euro ? "24" : "29"}
        fill={innerFill}
        stroke={outerStroke}
        strokeWidth="1.5"
        strokeDasharray={is2Euro || is1Euro ? undefined : "3 3"}
      />
      <text
        x="40"
        y="46"
        textAnchor="middle"
        fontSize={cents >= 100 ? "18" : "16"}
        fontWeight="900"
        fill={textColor}
        fontFamily="Nunito, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
};

interface CoinBuilderEngineProps {
  question: CoinBuilderQuestion;
  locked: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

export const CoinBuilderEngine: React.FC<CoinBuilderEngineProps> = ({
  question,
  locked,
  onCorrect,
  onWrong,
}) => {
  const [trayCoins, setTrayCoins] = useState<number[]>([]);
  const [overshootWobble, setOvershootWobble] = useState(false);
  const [solved, setSolved] = useState(false);

  const trayTotal = trayCoins.reduce((sum, c) => sum + c, 0);
  const isOver = trayTotal > question.target_cents;

  const addCoin = (cents: number) => {
    if (locked || solved) return;
    const nextCoins = [...trayCoins, cents];
    const nextTotal = trayTotal + cents;
    setTrayCoins(nextCoins);

    if (nextTotal === question.target_cents) {
      setSolved(true);
      onCorrect();
    } else if (nextTotal > question.target_cents) {
      setOvershootWobble(true);
      onWrong();
      window.setTimeout(() => setOvershootWobble(false), 500);
    } else {
      playCoin();
    }
  };

  const removeCoinAt = (idx: number) => {
    if (locked || solved) return;
    playTap();
    setTrayCoins((prev) => prev.filter((_, i) => i !== idx));
  };

  const clearTray = () => {
    if (locked || solved || trayCoins.length === 0) return;
    playTap();
    setTrayCoins([]);
  };

  return (
    <div className="flex flex-col items-center gap-6" dir="ltr">
      {/* Kiosk Item & Price Tag */}
      <div className="flex items-center justify-center gap-6 bg-amber-50 border-4 border-amber-200 rounded-3xl px-8 py-4 shadow-sm">
        <span className="text-7xl leading-none">{question.visual}</span>
        <div className="flex flex-col items-start">
          <span className="text-2xl font-extrabold text-slate-700">
            {question.item_name}
          </span>
          <span className="mt-1 px-4 py-1.5 rounded-2xl bg-amber-500 text-white text-3xl font-black shadow">
            {question.price_label}
          </span>
        </div>
      </div>

      {/* Payment Tray */}
      <div
        className={`w-full max-w-2xl rounded-3xl p-4 sm:p-5 border-4 transition-all ${
          solved
            ? "bg-emerald-50 border-emerald-400"
            : isOver
            ? "bg-rose-50 border-rose-400"
            : "bg-slate-50 border-sky-200"
        } ${overshootWobble ? "animate-wobble" : ""}`}
      >
        <div className="flex items-center justify-between mb-3 gap-2">
          <div className="flex items-center gap-2">
            <span className="text-lg font-extrabold text-slate-600">
              Im Bezahlfach:
            </span>
            <span
              className={`px-3 py-1 rounded-xl text-2xl font-black ${
                solved
                  ? "bg-emerald-500 text-white"
                  : isOver
                  ? "bg-rose-500 text-white"
                  : "bg-white text-slate-800 border-2 border-slate-200"
              }`}
            >
              {formatCents(trayTotal)}
            </span>
          </div>

          {trayCoins.length > 0 && !solved && (
            <button
              type="button"
              onClick={clearTray}
              className="min-h-[48px] px-4 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-extrabold text-base active:scale-95"
            >
              🗑️ Leeren
            </button>
          )}
        </div>

        <div className="min-h-[82px] flex items-center justify-center flex-wrap gap-2">
          {trayCoins.length === 0 ? (
            <span className="text-slate-400 font-bold text-lg">
              Tippe unten auf Münzen zum Bezahlen!
            </span>
          ) : (
            trayCoins.map((c, idx) => (
              <button
                key={`${c}-${idx}`}
                type="button"
                onClick={() => removeCoinAt(idx)}
                disabled={locked || solved}
                title="Münze entfernen"
                className="active:scale-90 transition-transform hover:opacity-80"
              >
                <EuroCoinSvg cents={c} size={62} />
              </button>
            ))
          )}
        </div>

        {isOver && !solved && (
          <p className="text-center text-rose-700 font-extrabold text-base mt-2">
            Etwas zu viel! Tippe eine Münze im Fach an, um sie wegzunehmen.
          </p>
        )}
      </div>

      {/* Coin Wallet */}
      <div className="flex items-center justify-center flex-wrap gap-3 sm:gap-4 max-w-2xl">
        {question.available_coins.map((coin) => (
          <button
            key={coin}
            type="button"
            disabled={locked || solved}
            onClick={() => addCoin(coin)}
            aria-label={`Add ${formatCents(coin)}`}
            className="min-w-[82px] min-h-[82px] p-2 rounded-full bg-white hover:bg-amber-50 border-4 border-slate-200 hover:border-amber-400 shadow-md active:scale-90 transition-all flex items-center justify-center"
          >
            <EuroCoinSvg cents={coin} size={68} />
          </button>
        ))}
      </div>
    </div>
  );
};
