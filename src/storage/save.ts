const KEY = "flock-frame-save-v1";

export interface Save {
  bestScore: number;
  lifeList: string[];
}

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { bestScore: 0, lifeList: [] };
    const parsed = JSON.parse(raw) as Partial<Save>;
    return {
      bestScore: typeof parsed.bestScore === "number" ? parsed.bestScore : 0,
      lifeList: Array.isArray(parsed.lifeList) ? parsed.lifeList.filter((x) => typeof x === "string") : [],
    };
  } catch {
    return { bestScore: 0, lifeList: [] };
  }
}

export function storeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage may be unavailable (private mode); the game still works.
  }
}
