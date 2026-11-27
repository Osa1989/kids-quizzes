import React from "react";
import type { CategoryName, CategorySummary } from "../types";
import { playTap } from "../utils/soundFx";

const TAB_STYLES: Record<
  CategoryName,
  { icon: string; active: string; inactive: string }
> = {
  arabic: {
    icon: "🌙",
    active: "bg-teal-500 text-white shadow-lg ring-4 ring-teal-200",
    inactive: "bg-white text-teal-800 hover:bg-teal-50 border-2 border-teal-200",
  },
  german: {
    icon: "🦉",
    active: "bg-blue-600 text-white shadow-lg ring-4 ring-blue-200",
    inactive: "bg-white text-blue-800 hover:bg-blue-50 border-2 border-blue-200",
  },
  math: {
    icon: "🧮",
    active: "bg-amber-500 text-white shadow-lg ring-4 ring-amber-200",
    inactive:
      "bg-white text-amber-900 hover:bg-amber-50 border-2 border-amber-200",
  },
  toddler: {
    icon: "🧸",
    active: "bg-rose-500 text-white shadow-lg ring-4 ring-rose-200",
    inactive: "bg-white text-rose-800 hover:bg-rose-50 border-2 border-rose-200",
  },
};

interface CategoryTabsProps {
  categories: CategorySummary[];
  activeCategory: CategoryName;
  onSelect: (category: CategoryName) => void;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  categories,
  activeCategory,
  onSelect,
}) => {
  return (
    <nav
      aria-label="Learning categories"
      className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 w-full max-w-4xl mx-auto"
    >
      {categories.map((cat) => {
        const style = TAB_STYLES[cat.id];
        const isActive = cat.id === activeCategory;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              playTap();
              onSelect(cat.id);
            }}
            className={`min-h-[72px] rounded-3xl px-3 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 transition-all active:scale-95 ${
              isActive ? style.active : style.inactive
            }`}
          >
            <span className="text-3xl sm:text-4xl">{style.icon}</span>
            <div className="flex flex-col items-center sm:items-start">
              <span
                className={`text-xl sm:text-2xl font-extrabold leading-tight ${
                  cat.rtl ? "arabic-text" : ""
                }`}
                dir={cat.rtl ? "rtl" : "ltr"}
              >
                {cat.native_label}
              </span>
              <span
                className={`text-xs sm:text-sm font-bold ${
                  isActive ? "text-white/90" : "text-slate-500"
                }`}
              >
                ⭐ {cat.total_stars_earned} / {cat.max_stars}
              </span>
            </div>
          </button>
        );
      })}
    </nav>
  );
};
