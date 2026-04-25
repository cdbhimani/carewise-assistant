import { create } from "zustand";

type ThemeState = {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
};

type ReminderState = {
  snoozedUntil: Record<string, string>;
  snooze: (key: string, until: string) => void;
};

export const useThemeStore = create<ThemeState>((set) => ({
  theme: "light",
  setTheme: (theme) => set({ theme })
}));

export const useReminderStore = create<ReminderState>((set) => ({
  snoozedUntil: {},
  snooze: (key, until) =>
    set((state) => ({
      snoozedUntil: {
        ...state.snoozedUntil,
        [key]: until
      }
    }))
}));
