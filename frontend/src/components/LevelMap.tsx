import React from "react";
import type { CategorySummary, LevelSummary } from "../types";
import { playTap } from "../utils/soundFx";

interface LevelMapProps {
  category: CategorySummary;
  onSelectLevel: (level: LevelSummary) => void;
}

export const LevelMap: React.FC<LevelMapProps> = ({
  category,
  onSelectLevel,
}) => {
  return (
    <section
      dir={category.rtl ? "rtl" : "ltr"}
      className="w-full max-w-4xl mx-auto mt-6"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {category.levels.map((level) => (
          <button
            key={level.id}
            type="button"
            onClick={() => {
              playTap();
              onSelectLevel(level);
            }}
            className="group relative bg-white rounded-3xl p-5 sm:p-6 shadow-md hover:shadow-xl border-4 border-white hover:border-sky-300 active:scale-[0.98] transition-all text-start flex items-center gap-4 min-h-[132px]"
          >
            <div
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex flex-col items-center justify-center shrink-0 text-white shadow-md relative"
              style={{ backgroundColor: level.theme_color }}
            >
              <span className="text-4xl sm:text-5xl leading-none">
                {level.icon}
              </span>
              <span className="absolute -top-2 -left-2 w-8 h-8 rounded-full bg-white text-slate-800 font-extrabold text-base flex items-center justify-center shadow">
                {level.order}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-extrabold">
                  {level.age_range} J.
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-xs font-extrabold">
                  {level.question_count}{" "}
                  {level.question_types.includes("memory_match")
                    ? "Runden"
                    : level.question_types.includes("vehicle_builder")
                    ? "Fahrzeuge"
                    : level.question_types.includes("shape_puzzle")
                    ? "Puzzles"
                    : "Aufgaben"}
                </span>
              </div>

              <h3
                className={`text-xl sm:text-2xl font-extrabold text-slate-800 leading-snug ${
                  level.rtl ? "arabic-text" : ""
                }`}
              >
                {level.title}
              </h3>
              <p
                className={`text-sm sm:text-base font-semibold text-slate-500 mt-0.5 ${
                  level.rtl ? "arabic-text" : ""
                }`}
              >
                {level.subtitle}
              </p>

              <div className="flex items-center gap-1.5 mt-3">
                {[1, 2, 3].map((starNum) => (
                  <span
                    key={starNum}
                    className={`text-2xl transition-transform ${
                      starNum <= level.best_stars
                        ? "opacity-100 scale-105"
                        : "opacity-25 grayscale"
                    }`}
                  >
                    ⭐
                  </span>
                ))}
              </div>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-sky-100 group-hover:bg-sky-500 text-sky-600 group-hover:text-white flex items-center justify-center text-2xl font-black shrink-0 transition-colors">
              {level.rtl ? "◀" : "▶"}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
