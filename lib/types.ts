export type UserProfile = {
  id: string;
  name: string;
  wakeTime: string;
  sleepTime: string;
  healthGoal?: string;
  emergencyContact?: string;
};

export type MedicineFrequency = "daily" | "twice" | "weekly";

export type Medicine = {
  id: string;
  userId: string;
  name: string;
  dosage: string;
  frequency: MedicineFrequency;
  notes?: string;
  createdAt: string;
};

export type Schedule = {
  id: string;
  medicineId: string;
  userId: string;
  frequency: MedicineFrequency;
  timeSlots: string[];
  weekday?: number;
};

export type LogStatus = "taken" | "missed" | "skipped";

export type MedicineLog = {
  id: string;
  medicineId: string;
  userId: string;
  scheduledFor: string;
  status: LogStatus;
  createdAt: string;
};

export type DueReminder = {
  medicine: Medicine;
  schedule: Schedule;
  scheduledFor: string;
  originalScheduledFor: string;
  slotKey: string;
  isDueSoon: boolean;
  isOverdue: boolean;
};

export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number;
  feedback: string;
};

export type ExplanationResponse = {
  explanation: string;
  quiz: QuizQuestion[];
};
