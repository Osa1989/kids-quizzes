import type {
  CategoriesResponse,
  Level,
  Profile,
  ProgressPayload,
} from "../types";

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${detail}`);
  }
  if (res.status === 204) {
    return undefined as unknown as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  getProfiles: () => apiFetch<Profile[]>("/api/profiles"),
  createProfile: (name: string, avatar: string) =>
    apiFetch<Profile>("/api/profiles", {
      method: "POST",
      body: JSON.stringify({ name, avatar }),
    }),
  updateProfile: (id: number, name: string, avatar: string) =>
    apiFetch<Profile>(`/api/profiles/${id}`, {
      method: "PUT",
      body: JSON.stringify({ name, avatar }),
    }),
  getCategories: (profileId?: number) => {
    const query = profileId ? `?profile_id=${profileId}` : "";
    return apiFetch<CategoriesResponse>(`/api/categories${query}`);
  },
  getLevel: (levelId: string) =>
    apiFetch<Level>(`/api/levels/${encodeURIComponent(levelId)}`),
  saveProgress: (payload: ProgressPayload) =>
    apiFetch("/api/progress", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
