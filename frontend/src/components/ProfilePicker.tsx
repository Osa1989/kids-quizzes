import React, { useState } from "react";
import type { Profile } from "../types";
import { playTap } from "../utils/soundFx";

const AVATAR_CHOICES = [
  "🦊",
  "🦁",
  "🐼",
  "🐯",
  "🐸",
  "🐰",
  "🦄",
  "🐙",
  "🦉",
  "🐻",
  "🐱",
  "🐶",
];

interface ProfilePickerProps {
  profiles: Profile[];
  onSelect: (profile: Profile) => void;
  onCreate: (name: string, avatar: string) => Promise<void>;
  onUpdate: (id: number, name: string, avatar: string) => Promise<void>;
}

export const ProfilePicker: React.FC<ProfilePickerProps> = ({
  profiles,
  onSelect,
  onCreate,
  onUpdate,
}) => {
  const [modalMode, setModalMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [avatarInput, setAvatarInput] = useState("🦊");
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    playTap();
    setEditingProfile(null);
    setNameInput("");
    setAvatarInput(AVATAR_CHOICES[profiles.length % AVATAR_CHOICES.length]);
    setModalMode("create");
  };

  const openEdit = (e: React.MouseEvent, profile: Profile) => {
    e.stopPropagation();
    playTap();
    setEditingProfile(profile);
    setNameInput(profile.name);
    setAvatarInput(profile.avatar);
    setModalMode("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      if (modalMode === "edit" && editingProfile) {
        await onUpdate(editingProfile.id, trimmed, avatarInput);
      } else {
        await onCreate(trimmed, avatarInput);
      }
      setModalMode("closed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-50 flex flex-col items-center justify-center p-6">
      <div className="max-w-3xl w-full text-center">
        <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white/90 shadow-md mb-6">
          <span className="text-4xl">🌟</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-sky-700 tracking-tight">
            KidsLearn Hub
          </h1>
          <span className="text-4xl">🎈</span>
        </div>

        <p className="text-xl sm:text-2xl font-bold text-slate-600 mb-8">
          Wer spielt heute? ·{" "}
          <span className="arabic-text" dir="rtl">
            مَنْ يَلْعَبُ الْيَوْم؟
          </span>
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 mb-8">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                playTap();
                onSelect(profile);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  playTap();
                  onSelect(profile);
                }
              }}
              className="relative group bg-white rounded-3xl p-6 shadow-lg border-4 border-white hover:border-sky-400 active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center min-h-[190px]"
            >
              <button
                type="button"
                aria-label={`Edit ${profile.name}`}
                onClick={(e) => openEdit(e, profile)}
                className="absolute top-3 right-3 w-11 h-11 rounded-full bg-slate-100 hover:bg-sky-100 text-slate-600 flex items-center justify-center text-lg shadow-sm"
              >
                ✏️
              </button>

              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-100 to-sky-100 flex items-center justify-center text-6xl mb-3 shadow-inner group-hover:scale-105 transition-transform">
                {profile.avatar}
              </div>

              <span className="text-2xl font-extrabold text-slate-800 truncate max-w-full">
                {profile.name}
              </span>

              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-base">
                <span>⭐</span>
                <span>{profile.total_stars}</span>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={openCreate}
            className="bg-white/70 hover:bg-white rounded-3xl p-6 border-4 border-dashed border-sky-300 hover:border-sky-500 active:scale-95 transition-all flex flex-col items-center justify-center min-h-[190px] text-sky-700"
          >
            <div className="w-20 h-20 rounded-full bg-sky-100 flex items-center justify-center text-5xl mb-3">
              ➕
            </div>
            <span className="text-xl font-extrabold">Neues Kind</span>
            <span className="text-base font-bold text-sky-600 arabic-text">
              طِفْلٌ جَدِيد
            </span>
          </button>
        </div>
      </div>

      {modalMode !== "closed" && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border-4 border-sky-200"
          >
            <h2 className="text-2xl font-extrabold text-slate-800 mb-5 text-center">
              {modalMode === "edit" ? "Profil bearbeiten" : "Neues Kind"}
            </h2>

            <div className="mb-5">
              <label className="block text-base font-bold text-slate-600 mb-2">
                Name
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={24}
                placeholder="z.B. Sami"
                autoFocus
                className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 focus:border-sky-500 focus:outline-none text-xl font-bold text-slate-800"
              />
            </div>

            <div className="mb-6">
              <label className="block text-base font-bold text-slate-600 mb-2">
                Tier-Avatar
              </label>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_CHOICES.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      playTap();
                      setAvatarInput(emoji);
                    }}
                    className={`h-14 rounded-2xl text-3xl flex items-center justify-center transition-all ${
                      avatarInput === emoji
                        ? "bg-sky-100 ring-4 ring-sky-500 scale-105"
                        : "bg-slate-100 hover:bg-slate-200"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setModalMode("closed")}
                className="flex-1 min-h-[56px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-lg"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={!nameInput.trim() || saving}
                className="flex-1 min-h-[56px] rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-extrabold text-lg shadow-md"
              >
                {saving ? "..." : "Speichern"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
