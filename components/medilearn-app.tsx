"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  Brain,
  CalendarClock,
  Check,
  ClipboardList,
  HeartPulse,
  Moon,
  NotebookTabs,
  Pill,
  Plus,
  Search,
  ShieldPlus,
  Siren,
  Sparkles,
  Stethoscope,
  Sun,
  Trash2
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Pace = "gentle" | "steady" | "confident";
type LogStatus = "Taken" | "Missed" | "Skipped";

type Profile = {
  name: string;
  age: string;
  goal: string;
  language: string;
  pace: Pace;
};

type Condition = {
  id: string;
  name: string;
  since: string;
  notes: string;
  severity: "Stable" | "Watch" | "High attention";
};

type Medicine = {
  id: string;
  name: string;
  dose: string;
  time: string;
  instruction: string;
  stock: number;
  refillAt: number;
  condition: string;
};

type Doctor = {
  id: string;
  name: string;
  specialty: string;
  phone: string;
  hospital: string;
  priority: "Primary" | "Emergency" | "Specialist";
};

type ReminderLog = {
  id: string;
  medicineId: string;
  status: LogStatus;
  at: string;
};

type HealthState = {
  profile: Profile;
  conditions: Condition[];
  medicines: Medicine[];
  doctors: Doctor[];
  logs: ReminderLog[];
};

const storageKey = "carewise-static-state";

const seedState: HealthState = {
  profile: {
    name: "Asha",
    age: "42",
    goal: "Keep blood sugar steady and never miss evening medicine",
    language: "Simple English",
    pace: "gentle"
  },
  conditions: [
    {
      id: "cond_diabetes",
      name: "Type 2 Diabetes",
      since: "2021",
      notes: "Monitor fasting sugar twice a week. Prefer short explanations.",
      severity: "Stable"
    },
    {
      id: "cond_bp",
      name: "High Blood Pressure",
      since: "2023",
      notes: "Reduce salt and check BP after morning walk.",
      severity: "Watch"
    }
  ],
  medicines: [
    {
      id: "med_metformin",
      name: "Metformin",
      dose: "500 mg",
      time: "08:00",
      instruction: "After breakfast",
      stock: 18,
      refillAt: 7,
      condition: "Type 2 Diabetes"
    },
    {
      id: "med_amlodipine",
      name: "Amlodipine",
      dose: "5 mg",
      time: "20:30",
      instruction: "Same time daily",
      stock: 6,
      refillAt: 8,
      condition: "High Blood Pressure"
    }
  ],
  doctors: [
    {
      id: "doc_primary",
      name: "Dr. Meera Shah",
      specialty: "Family Physician",
      phone: "+91 98765 43210",
      hospital: "City Care Clinic",
      priority: "Primary"
    },
    {
      id: "doc_emergency",
      name: "Emergency Desk",
      specialty: "24/7 urgent care",
      phone: "108",
      hospital: "Local Emergency Service",
      priority: "Emergency"
    }
  ],
  logs: [
    {
      id: "log_1",
      medicineId: "med_metformin",
      status: "Taken",
      at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "log_2",
      medicineId: "med_amlodipine",
      status: "Missed",
      at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    }
  ]
};

const tabs = ["Dashboard", "History", "Medicines", "Doctors", "Assistant"] as const;
type Tab = (typeof tabs)[number];

function id(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function readState() {
  if (typeof window === "undefined") return seedState;
  const stored = window.localStorage.getItem(storageKey);
  return stored ? (JSON.parse(stored) as HealthState) : seedState;
}

function timeLabel(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(2026, 0, 1, hours, minutes));
}

function nextDoseText(time: string) {
  const now = new Date();
  const [hours, minutes] = time.split(":").map(Number);
  const dose = new Date();
  dose.setHours(hours, minutes, 0, 0);
  if (dose.getTime() < now.getTime()) dose.setDate(dose.getDate() + 1);
  const mins = Math.max(0, Math.round((dose.getTime() - now.getTime()) / 60000));
  if (mins < 60) return `in ${mins} min`;
  return `in ${Math.floor(mins / 60)} hr ${mins % 60} min`;
}

function assistantCopy(profile: Profile, medicine: Medicine | undefined, topic: string, understood: string) {
  const base = medicine
    ? `${medicine.name} is linked to ${medicine.condition || "your care plan"}. Take ${medicine.dose} ${medicine.instruction.toLowerCase()} around ${timeLabel(medicine.time)}.`
    : `Your care plan is built around ${profile.goal || "your personal health goal"}.`;
  const pace =
    profile.pace === "gentle"
      ? "Short version: one small action at a time is enough. I will use simple words and repeat the key point."
      : profile.pace === "steady"
        ? "I will give practical detail, then a quick check so you can confirm you understood."
        : "I can use more clinical detail and help you compare patterns across medicines, symptoms, and stock.";
  const adapt =
    understood === "no"
      ? "Let us simplify: the main job is to keep the routine steady, notice warning signs, and ask your doctor before changing doses."
      : understood === "some"
        ? "You are close. Focus on the timing, the reason, and what to do if a dose is missed."
        : "Great. I will move a little faster and include the next useful action.";
  return `${base} ${pace} For "${topic}", ${adapt}`;
}

export function MediLearnApp() {
  const [state, setState] = useState<HealthState>(seedState);
  const [activeTab, setActiveTab] = useState<Tab>("Dashboard");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [selectedMedicine, setSelectedMedicine] = useState("med_metformin");
  const [assistantQuestion, setAssistantQuestion] = useState("Why is this important?");
  const [understood, setUnderstood] = useState("yes");
  const [medicineForm, setMedicineForm] = useState({
    name: "",
    dose: "",
    time: "08:00",
    instruction: "",
    stock: "10",
    refillAt: "5",
    condition: ""
  });
  const [conditionForm, setConditionForm] = useState({
    name: "",
    since: "",
    notes: "",
    severity: "Stable" as Condition["severity"]
  });
  const [doctorForm, setDoctorForm] = useState({
    name: "",
    specialty: "",
    phone: "",
    hospital: "",
    priority: "Primary" as Doctor["priority"]
  });

  useEffect(() => {
    setState(readState());
    const savedTheme = window.localStorage.getItem("carewise-theme") as "light" | "dark" | null;
    setTheme(savedTheme || "light");
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    window.localStorage.setItem("carewise-theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const selected = state.medicines.find((medicine) => medicine.id === selectedMedicine);
  const lowStock = state.medicines.filter((medicine) => medicine.stock <= medicine.refillAt);
  const takenCount = state.logs.filter((log) => log.status === "Taken").length;
  const adherence = state.logs.length ? Math.round((takenCount / state.logs.length) * 100) : 100;
  const urgentDoctor = state.doctors.find((doctor) => doctor.priority === "Emergency") || state.doctors[0];

  const chart = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const day = new Date();
        day.setDate(day.getDate() - (6 - index));
        return {
          day: day.toLocaleDateString("en-IN", { weekday: "short" }),
          wellness: Math.min(98, 68 + index * 4 + (index % 2 ? 6 : 0)),
          adherence: Math.min(100, adherence - 8 + index * 2)
        };
      }),
    [adherence]
  );

  const tips = useMemo(() => {
    const conditionText = state.conditions.map((condition) => condition.name.toLowerCase()).join(" ");
    const base = [
      "Keep a written symptom note before appointments so the doctor sees the pattern, not only today's feeling.",
      "Refill medicine when stock reaches one week, especially before travel or holidays.",
      "Use one daily anchor habit, such as breakfast or brushing teeth, to make reminders easier to follow."
    ];
    if (conditionText.includes("diabetes")) {
      base.unshift("Pair glucose checks with the same weekday and time so trends become easier to understand.");
    }
    if (conditionText.includes("pressure") || conditionText.includes("bp")) {
      base.unshift("Sit quietly for five minutes before checking blood pressure for a cleaner reading.");
    }
    return base.slice(0, 4);
  }, [state.conditions]);

  function updateProfile(profile: Partial<Profile>) {
    setState((current) => ({ ...current, profile: { ...current.profile, ...profile } }));
  }

  function addMedicine() {
    if (!medicineForm.name || !medicineForm.dose) return;
    setState((current) => ({
      ...current,
      medicines: [
        ...current.medicines,
        {
          id: id("med"),
          name: medicineForm.name,
          dose: medicineForm.dose,
          time: medicineForm.time,
          instruction: medicineForm.instruction || "Follow prescription",
          stock: Number(medicineForm.stock) || 0,
          refillAt: Number(medicineForm.refillAt) || 0,
          condition: medicineForm.condition || "General care"
        }
      ]
    }));
    setMedicineForm({ name: "", dose: "", time: "08:00", instruction: "", stock: "10", refillAt: "5", condition: "" });
  }

  function addCondition() {
    if (!conditionForm.name) return;
    setState((current) => ({
      ...current,
      conditions: [...current.conditions, { ...conditionForm, id: id("cond") }]
    }));
    setConditionForm({ name: "", since: "", notes: "", severity: "Stable" });
  }

  function addDoctor() {
    if (!doctorForm.name || !doctorForm.phone) return;
    setState((current) => ({
      ...current,
      doctors: [...current.doctors, { ...doctorForm, id: id("doc") }]
    }));
    setDoctorForm({ name: "", specialty: "", phone: "", hospital: "", priority: "Primary" });
  }

  function markDose(medicineId: string, status: LogStatus) {
    setState((current) => ({
      ...current,
      medicines:
        status === "Taken"
          ? current.medicines.map((medicine) =>
              medicine.id === medicineId ? { ...medicine, stock: Math.max(0, medicine.stock - 1) } : medicine
            )
          : current.medicines,
      logs: [{ id: id("log"), medicineId, status, at: new Date().toISOString() }, ...current.logs]
    }));
  }

  return (
    <main className="min-h-screen bg-[#f7f8f5] text-slate-950 dark:bg-[#111614] dark:text-white">
      <section className="border-b border-slate-200 bg-white dark:border-white/10 dark:bg-[#171d1a]">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-5 lg:grid-cols-[1fr,360px] lg:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-emerald-600 text-white shadow-sm">
              <HeartPulse size={28} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Personal health command center</p>
              <h1 className="text-3xl font-semibold tracking-normal sm:text-4xl">CareWise Assistant</h1>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">
                Disease history, medicine reminders, emergency doctors, stock alerts, adaptive coaching, and practical health tips in one static website.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat icon={<Activity size={18} />} label="Adherence" value={`${adherence}%`} />
            <Stat icon={<AlertTriangle size={18} />} label="Low stock" value={String(lowStock.length)} tone="amber" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-5 lg:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex max-w-full gap-1 overflow-auto rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/5">
            {tabs.map((tab) => (
              <button
                key={tab}
                className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium transition ${
                  activeTab === tab
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                }`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <button className="button-secondary gap-2" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>

        {activeTab === "Dashboard" && (
          <div className="grid gap-5 xl:grid-cols-[1.4fr,0.8fr]">
            <section className="panel p-5">
              <div className="mb-5 flex items-center justify-between gap-3">
                <Title icon={<CalendarClock size={18} />} title={`Today for ${state.profile.name}`} subtitle={state.profile.goal} />
                <span className="badge bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-200">{state.profile.pace} pace</span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {state.medicines.map((medicine) => (
                  <article key={medicine.id} className="rounded-lg border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{medicine.name}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-300">{medicine.dose} • {medicine.instruction}</p>
                      </div>
                      <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">
                        {nextDoseText(medicine.time)}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button className="button-primary gap-2" onClick={() => markDose(medicine.id, "Taken")}><Check size={15} />Taken</button>
                      <button className="button-secondary" onClick={() => markDose(medicine.id, "Skipped")}>Skip</button>
                      <button className="button-secondary" onClick={() => markDose(medicine.id, "Missed")}>Missed</button>
                    </div>
                  </article>
                ))}
              </div>
              <div className="mt-5 h-72 rounded-lg border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chart}>
                    <defs>
                      <linearGradient id="adherence" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="day" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} width={34} />
                    <Tooltip />
                    <Area dataKey="adherence" stroke="#059669" fill="url(#adherence)" strokeWidth={3} />
                    <Area dataKey="wellness" stroke="#2563eb" fill="#dbeafe" fillOpacity={0.18} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <aside className="space-y-5">
              <section className="panel p-5">
                <Title icon={<Siren size={18} />} title="Emergency List" subtitle="Fast access during health events" />
                <div className="mt-4 space-y-3">
                  {state.doctors.slice(0, 3).map((doctor) => (
                    <div key={doctor.id} className="rounded-lg border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">{doctor.name}</p>
                        <span className="text-xs text-red-600 dark:text-red-300">{doctor.priority}</span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-300">{doctor.specialty}</p>
                      <a className="mt-2 inline-flex text-sm font-semibold text-emerald-700 dark:text-emerald-300" href={`tel:${doctor.phone}`}>{doctor.phone}</a>
                    </div>
                  ))}
                </div>
              </section>
              <section className="panel p-5">
                <Title icon={<Sparkles size={18} />} title="Personal Health Tips" subtitle="Adjusted to history and pace" />
                <div className="mt-4 space-y-2">
                  {tips.map((tip) => (
                    <p key={tip} className="rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700 dark:bg-white/5 dark:text-slate-200">{tip}</p>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        )}

        {activeTab === "History" && (
          <div className="grid gap-5 lg:grid-cols-[0.85fr,1.15fr]">
            <section className="panel p-5">
              <Title icon={<ClipboardList size={18} />} title="Profile" subtitle="Personalization controls" />
              <div className="mt-4 grid gap-3">
                <input className="input" value={state.profile.name} onChange={(event) => updateProfile({ name: event.target.value })} placeholder="Name" />
                <input className="input" value={state.profile.age} onChange={(event) => updateProfile({ age: event.target.value })} placeholder="Age" />
                <textarea className="input" rows={3} value={state.profile.goal} onChange={(event) => updateProfile({ goal: event.target.value })} placeholder="Health goal" />
                <select className="input" value={state.profile.pace} onChange={(event) => updateProfile({ pace: event.target.value as Pace })}>
                  <option value="gentle">Gentle pace</option>
                  <option value="steady">Steady pace</option>
                  <option value="confident">Confident pace</option>
                </select>
              </div>
            </section>
            <section className="panel p-5">
              <Title icon={<NotebookTabs size={18} />} title="Disease History" subtitle="Conditions, years, notes, and attention level" />
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <input className="input" placeholder="Condition" value={conditionForm.name} onChange={(event) => setConditionForm({ ...conditionForm, name: event.target.value })} />
                <input className="input" placeholder="Since" value={conditionForm.since} onChange={(event) => setConditionForm({ ...conditionForm, since: event.target.value })} />
                <select className="input" value={conditionForm.severity} onChange={(event) => setConditionForm({ ...conditionForm, severity: event.target.value as Condition["severity"] })}>
                  <option>Stable</option>
                  <option>Watch</option>
                  <option>High attention</option>
                </select>
                <button className="button-primary gap-2" onClick={addCondition}><Plus size={16} />Add condition</button>
                <textarea className="input md:col-span-2" rows={3} placeholder="Notes" value={conditionForm.notes} onChange={(event) => setConditionForm({ ...conditionForm, notes: event.target.value })} />
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {state.conditions.map((condition) => (
                  <Card key={condition.id} title={condition.name} meta={`Since ${condition.since || "not set"} • ${condition.severity}`} body={condition.notes} />
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === "Medicines" && (
          <div className="grid gap-5 lg:grid-cols-[0.9fr,1.1fr]">
            <section className="panel p-5">
              <Title icon={<Pill size={18} />} title="Add Medicine" subtitle="Schedule and stock tracking" />
              <div className="mt-4 grid gap-3">
                <input className="input" placeholder="Medicine name" value={medicineForm.name} onChange={(event) => setMedicineForm({ ...medicineForm, name: event.target.value })} />
                <input className="input" placeholder="Dose" value={medicineForm.dose} onChange={(event) => setMedicineForm({ ...medicineForm, dose: event.target.value })} />
                <input className="input" type="time" value={medicineForm.time} onChange={(event) => setMedicineForm({ ...medicineForm, time: event.target.value })} />
                <input className="input" placeholder="Instruction" value={medicineForm.instruction} onChange={(event) => setMedicineForm({ ...medicineForm, instruction: event.target.value })} />
                <div className="grid grid-cols-2 gap-3">
                  <input className="input" type="number" placeholder="Stock" value={medicineForm.stock} onChange={(event) => setMedicineForm({ ...medicineForm, stock: event.target.value })} />
                  <input className="input" type="number" placeholder="Refill at" value={medicineForm.refillAt} onChange={(event) => setMedicineForm({ ...medicineForm, refillAt: event.target.value })} />
                </div>
                <input className="input" placeholder="Related condition" value={medicineForm.condition} onChange={(event) => setMedicineForm({ ...medicineForm, condition: event.target.value })} />
                <button className="button-primary gap-2" onClick={addMedicine}><Plus size={16} />Save medicine</button>
              </div>
            </section>
            <section className="panel p-5">
              <Title icon={<Bell size={18} />} title="Medicine Stock & Reminders" subtitle="Dose timing, refill alerts, and one-tap logs" />
              <div className="mt-4 grid gap-3">
                {state.medicines.map((medicine) => (
                  <div key={medicine.id} className="rounded-lg border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{medicine.name} <span className="text-sm font-normal text-slate-500">{medicine.dose}</span></p>
                        <p className="text-sm text-slate-500 dark:text-slate-300">{timeLabel(medicine.time)} • {medicine.condition}</p>
                      </div>
                      <span className={`rounded-md px-2 py-1 text-xs font-semibold ${medicine.stock <= medicine.refillAt ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
                        {medicine.stock} left
                      </span>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-slate-100 dark:bg-white/10">
                      <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${Math.min(100, medicine.stock * 5)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === "Doctors" && (
          <div className="grid gap-5 lg:grid-cols-[0.9fr,1.1fr]">
            <section className="panel p-5">
              <Title icon={<ShieldPlus size={18} />} title="Add Doctor" subtitle="Emergency and regular care contacts" />
              <div className="mt-4 grid gap-3">
                <input className="input" placeholder="Doctor or service name" value={doctorForm.name} onChange={(event) => setDoctorForm({ ...doctorForm, name: event.target.value })} />
                <input className="input" placeholder="Specialty" value={doctorForm.specialty} onChange={(event) => setDoctorForm({ ...doctorForm, specialty: event.target.value })} />
                <input className="input" placeholder="Phone" value={doctorForm.phone} onChange={(event) => setDoctorForm({ ...doctorForm, phone: event.target.value })} />
                <input className="input" placeholder="Hospital / clinic" value={doctorForm.hospital} onChange={(event) => setDoctorForm({ ...doctorForm, hospital: event.target.value })} />
                <select className="input" value={doctorForm.priority} onChange={(event) => setDoctorForm({ ...doctorForm, priority: event.target.value as Doctor["priority"] })}>
                  <option>Primary</option>
                  <option>Emergency</option>
                  <option>Specialist</option>
                </select>
                <button className="button-primary gap-2" onClick={addDoctor}><Plus size={16} />Save doctor</button>
              </div>
            </section>
            <section className="panel p-5">
              <Title icon={<Stethoscope size={18} />} title="Emergency Doctor List" subtitle={`Priority contact: ${urgentDoctor?.name || "not set"}`} />
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {state.doctors.map((doctor) => (
                  <div key={doctor.id} className="rounded-lg border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{doctor.name}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-300">{doctor.specialty}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{doctor.hospital}</p>
                      </div>
                      <span className="rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-400/10 dark:text-red-200">{doctor.priority}</span>
                    </div>
                    <a className="mt-4 inline-flex rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-950" href={`tel:${doctor.phone}`}>{doctor.phone}</a>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === "Assistant" && (
          <div className="grid gap-5 lg:grid-cols-[0.9fr,1.1fr]">
            <section className="panel p-5">
              <Title icon={<Brain size={18} />} title="Adaptive Assistant" subtitle="Personalizes content to pace and understanding" />
              <div className="mt-4 grid gap-3">
                <select className="input" value={selectedMedicine} onChange={(event) => setSelectedMedicine(event.target.value)}>
                  {state.medicines.map((medicine) => <option key={medicine.id} value={medicine.id}>{medicine.name}</option>)}
                </select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-3 text-slate-400" size={17} />
                  <input className="input pl-10" value={assistantQuestion} onChange={(event) => setAssistantQuestion(event.target.value)} />
                </div>
                <select className="input" value={understood} onChange={(event) => setUnderstood(event.target.value)}>
                  <option value="yes">I understand well</option>
                  <option value="some">I understand some</option>
                  <option value="no">Please simplify</option>
                </select>
                <select className="input" value={state.profile.pace} onChange={(event) => updateProfile({ pace: event.target.value as Pace })}>
                  <option value="gentle">Gentle explanations</option>
                  <option value="steady">Balanced explanations</option>
                  <option value="confident">Detailed explanations</option>
                </select>
              </div>
            </section>
            <section className="panel p-5">
              <Title icon={<Sparkles size={18} />} title="Assistant Response" subtitle="Static rule-based intelligence for demos" />
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-950 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-50">
                {assistantCopy(state.profile, selected, assistantQuestion, understood)}
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {["Confirm the next dose time.", "Check stock before it is low.", "Call a doctor for severe symptoms."].map((item) => (
                  <div key={item} className="rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-white/10 dark:bg-white/5">{item}</div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

function Title({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-emerald-700 dark:bg-white/10 dark:text-emerald-300">{icon}</div>
      <div className="min-w-0">
        <h2 className="truncate text-lg font-semibold">{title}</h2>
        <p className="truncate text-sm text-slate-500 dark:text-slate-300">{subtitle}</p>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, tone = "emerald" }: { icon: React.ReactNode; label: string; value: string; tone?: "emerald" | "amber" }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
      <div className={`mb-3 inline-flex rounded-md p-2 ${tone === "amber" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>{icon}</div>
      <p className="text-sm text-slate-500 dark:text-slate-300">{label}</p>
      <p className="text-3xl font-semibold">{value}</p>
    </div>
  );
}

function Card({ title, meta, body }: { title: string; meta: string; body: string }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-300">{meta}</p>
        </div>
        <Trash2 size={16} className="text-slate-300" />
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{body || "No extra notes yet."}</p>
    </article>
  );
}
