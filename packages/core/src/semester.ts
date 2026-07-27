export type WorkloadPreference = "light" | "balanced" | "ambitious";

export interface SemesterSubject {
  id: string;
  name: string;
  weeklyHours: number;
  examDate?: string;
}

export interface SemesterContext {
  degree: string;
  specialization?: string;
  semesterNumber: number;
  subjects: SemesterSubject[];
  weeklyCareerHours: number;
  workloadPreference: WorkloadPreference;
  examDates: string[];
  createdAt: string;
}

export interface SemesterPlanGuardrail {
  maxCareerHours: number;
  reason: string;
}

export function deriveSemesterGuardrail(context: SemesterContext, today = new Date()): SemesterPlanGuardrail {
  const nextExam = context.examDates.map((value) => new Date(value)).filter((date) => date >= today).sort((a, b) => a.getTime() - b.getTime())[0];
  const daysToExam = nextExam ? Math.ceil((nextExam.getTime() - today.getTime()) / 86_400_000) : undefined;
  if (daysToExam !== undefined && daysToExam <= 7) return { maxCareerHours: Math.min(2, context.weeklyCareerHours), reason: "An exam is within seven days, so CareerOS protects academic focus." };
  if (context.workloadPreference === "light") return { maxCareerHours: Math.min(5, context.weeklyCareerHours), reason: "You selected a light, sustainable workload." };
  if (context.workloadPreference === "ambitious") return { maxCareerHours: Math.min(20, context.weeklyCareerHours), reason: "You selected an ambitious workload outside an exam period." };
  return { maxCareerHours: Math.min(10, context.weeklyCareerHours), reason: "Your balanced workload reserves steady time for both academics and career growth." };
}
