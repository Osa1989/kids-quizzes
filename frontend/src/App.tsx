import { useCallback, useEffect, useState } from "react";
import { CategoryTabs } from "./components/CategoryTabs";
import { GameShell } from "./components/GameShell";
import { LevelMap } from "./components/LevelMap";
import { ProfilePicker } from "./components/ProfilePicker";
import type {
  CategoryName,
  CategorySummary,
  Level,
  LevelSummary,
  Profile,
} from "./types";
import { api } from "./utils/api";
import { isSoundMuted, playTap, setSoundMuted } from "./utils/soundFx";
import { stopSpeech } from "./utils/speech";

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [activeCategory, setActiveCategory] = useState<CategoryName>("arabic");
  const [activeLevel, setActiveLevel] = useState<Level | null>(null);
  const [muted, setMuted] = useState<boolean>(isSoundMuted());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    const list = await api.getProfiles();
    setProfiles(list);
    return list;
  }, []);

  const loadCategories = useCallback(async (profileId?: number) => {
    const data = await api.getCategories(profileId);
    setCategories(data.categories);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await loadProfiles();
        const savedIdRaw = localStorage.getItem("kidslearn_profile_id");
        const savedId = savedIdRaw ? Number(savedIdRaw) : null;
        const found = savedId ? list.find((p) => p.id === savedId) ?? null : null;
        if (mounted && found) {
          setActiveProfile(found);
          await loadCategories(found.id);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Failed to load data");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadCategories, loadProfiles]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (next) stopSpeech();
  };

  const handleSelectProfile = async (profile: Profile) => {
    setActiveProfile(profile);
    localStorage.setItem("kidslearn_profile_id", String(profile.id));
    await loadCategories(profile.id);
  };

  const handleCreateProfile = async (name: string, avatar: string) => {
    const created = await api.createProfile(name, avatar);
    await loadProfiles();
    await handleSelectProfile(created);
  };

  const handleUpdateProfile = async (
    id: number,
    name: string,
    avatar: string
  ) => {
    const updated = await api.updateProfile(id, name, avatar);
    await loadProfiles();
    if (activeProfile?.id === id) {
      setActiveProfile(updated);
    }
  };

  const handleSelectLevel = async (summary: LevelSummary) => {
    try {
      const fullLevel = await api.getLevel(summary.id);
      setActiveLevel(fullLevel);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Level failed to load");
    }
  };

  const handleCompleteLevel = async (
    stars: number,
    score: number,
    totalQuestions: number
  ) => {
    if (!activeProfile || !activeLevel) return;
    try {
      await api.saveProgress({
        profile_id: activeProfile.id,
        level_id: activeLevel.id,
        stars,
        score,
        total_questions: totalQuestions,
      });
      const updatedProfiles = await loadProfiles();
      const refreshed = updatedProfiles.find((p) => p.id === activeProfile.id);
      if (refreshed) setActiveProfile(refreshed);
      await loadCategories(activeProfile.id);
    } catch {
      // Non-fatal: keep celebration screen smooth
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-sky-50 flex flex-col items-center justify-center gap-4">
        <div className="text-7xl animate-float">🌟</div>
        <p className="text-2xl font-extrabold text-sky-700">KidsLearn Hub...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-rose-50 flex flex-col items-center justify-center p-6 text-center gap-4">
        <div className="text-6xl">🐣</div>
        <p className="text-xl font-extrabold text-rose-800">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[56px] px-8 rounded-2xl bg-sky-500 text-white font-extrabold text-lg"
        >
          Neu laden
        </button>
      </div>
    );
  }

  if (!activeProfile) {
    return (
      <ProfilePicker
        profiles={profiles}
        onSelect={handleSelectProfile}
        onCreate={handleCreateProfile}
        onUpdate={handleUpdateProfile}
      />
    );
  }

  if (activeLevel) {
    return (
      <GameShell
        level={activeLevel}
        muted={muted}
        onToggleMute={handleToggleMute}
        onExit={() => setActiveLevel(null)}
        onComplete={handleCompleteLevel}
      />
    );
  }

  const currentCategoryObj =
    categories.find((c) => c.id === activeCategory) ?? categories[0];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 via-sky-50 to-amber-50 pb-12">
      {/* Header with 1-tap Profile Switcher & Mute */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b-2 border-sky-100 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              playTap();
              localStorage.removeItem("kidslearn_profile_id");
              setActiveProfile(null);
            }}
            className="min-h-[56px] px-4 py-2 rounded-2xl bg-sky-50 hover:bg-sky-100 border-2 border-sky-200 flex items-center gap-3 active:scale-95 transition-transform"
          >
            <span className="text-3xl">{activeProfile.avatar}</span>
            <div className="text-left">
              <div className="text-lg font-extrabold text-slate-800 leading-tight">
                {activeProfile.name}
              </div>
              <div className="text-xs font-bold text-amber-700">
                ⭐ {activeProfile.total_stars} Sterne · Wechseln
              </div>
            </div>
          </button>

          <div className="hidden sm:flex items-center gap-2 font-extrabold text-2xl text-sky-700">
            <span>🌟</span>
            <span>KidsLearn Hub</span>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "Unmute" : "Mute"}
            className={`min-w-[56px] min-h-[56px] rounded-2xl text-2xl flex items-center justify-center active:scale-95 ${
              muted
                ? "bg-rose-100 text-rose-700"
                : "bg-sky-100 hover:bg-sky-200 text-sky-700"
            }`}
          >
            {muted ? "🔇" : "🔊"}
          </button>
        </div>
      </header>

      <main className="px-4 pt-6">
        <CategoryTabs
          categories={categories}
          activeCategory={activeCategory}
          onSelect={setActiveCategory}
        />

        {currentCategoryObj && (
          <LevelMap
            category={currentCategoryObj}
            onSelectLevel={handleSelectLevel}
          />
        )}
      </main>
    </div>
  );
}
