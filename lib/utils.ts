import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { DueReminder, Medicine, MedicineLog, Schedule } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(2024, 0, 1, hours, minutes));
}

export function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function isoForToday(time: string, dayOffset = 0) {
  const now = new Date();
  const target = new Date(now);
  target.setDate(target.getDate() + dayOffset);
  const [hours, minutes] = time.split(":").map(Number);
  target.setHours(hours, minutes, 0, 0);
  return target.toISOString();
}

export function getDueReminders(
  medicines: Medicine[],
  schedules: Schedule[],
  logs: MedicineLog[],
  snoozedUntil: Record<string, string>
) {
  const now = Date.now();
  const upcoming: DueReminder[] = [];

  for (const schedule of schedules) {
    const medicine = medicines.find((item) => item.id === schedule.medicineId);
    if (!medicine) continue;

    const isWeeklyToday =
      schedule.frequency !== "weekly" || schedule.weekday === new Date().getDay();

    if (!isWeeklyToday) continue;

    for (const slot of schedule.timeSlots) {
      const slotKey = `${schedule.id}_${slot}`;
      const dueIso = isoForToday(slot);
      const dueTime = new Date(dueIso).getTime();
      const alreadyLogged = logs.some(
        (log) =>
          log.medicineId === medicine.id &&
          new Date(log.scheduledFor).toISOString() === dueIso
      );
      if (alreadyLogged) continue;

      const snoozed = snoozedUntil[slotKey];
      if (snoozed && new Date(snoozed).getTime() > now) {
        upcoming.push({
          medicine,
          schedule,
          scheduledFor: snoozed,
          originalScheduledFor: dueIso,
          slotKey,
          isDueSoon: new Date(snoozed).getTime() - now <= 30 * 60 * 1000,
          isOverdue: new Date(snoozed).getTime() < now
        });
        continue;
      }

      if (dueTime >= now - 2 * 60 * 60 * 1000 && dueTime <= now + 12 * 60 * 60 * 1000) {
        upcoming.push({
          medicine,
          schedule,
          scheduledFor: dueIso,
          originalScheduledFor: dueIso,
          slotKey,
          isDueSoon: dueTime - now <= 30 * 60 * 1000 && dueTime >= now,
          isOverdue: dueTime < now
        });
      }
    }
  }

  return upcoming.sort(
    (a, b) =>
      new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()
  );
}

export function computeAdherence(logs: MedicineLog[]) {
  const today = startOfDay(new Date()).getTime();
  const dailyLogs = logs.filter(
    (log) => new Date(log.scheduledFor).getTime() >= today
  );
  const takenToday = dailyLogs.filter((log) => log.status === "taken").length;
  const dailyPercent = dailyLogs.length
    ? Math.round((takenToday / dailyLogs.length) * 100)
    : 100;

  const weeklyChart = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - index));
    const dayStart = startOfDay(day).getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const dayLogs = logs.filter((log) => {
      const value = new Date(log.scheduledFor).getTime();
      return value >= dayStart && value < dayEnd;
    });
    const taken = dayLogs.filter((log) => log.status === "taken").length;
    const adherence = dayLogs.length ? Math.round((taken / dayLogs.length) * 100) : 100;
    return {
      name: day.toLocaleDateString("en-US", { weekday: "short" }),
      adherence
    };
  });

  const missedLastWeek = logs.filter((log) => {
    const age = Date.now() - new Date(log.scheduledFor).getTime();
    return age <= 7 * 24 * 60 * 60 * 1000 && log.status !== "taken";
  }).length;

  return {
    dailyPercent,
    weeklyChart,
    missedLastWeek
  };
}
