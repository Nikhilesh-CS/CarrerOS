import { describe, expect, it } from "vitest";
import { deriveSemesterGuardrail, type SemesterContext } from ".";
describe("Semester Intelligence", () => it("reduces career workload close to exams", () => { const context:SemesterContext={degree:"B.Tech",semesterNumber:2,subjects:[],weeklyCareerHours:10,workloadPreference:"ambitious",examDates:["2026-07-30"],createdAt:"2026"}; expect(deriveSemesterGuardrail(context,new Date("2026-07-27")).maxCareerHours).toBe(2); }));
