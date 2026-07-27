export type AchievementCategory = "certificate" | "project" | "coding" | "lab" | "badge" | "course";
export type VerificationStatus = "verified" | "user-confirmed" | "unverified";

export interface Evidence {
  id: string;
  kind: "url" | "file" | "manual";
  label: string;
  uri?: string;
  capturedAt: string;
}

export interface SkillEvidence {
  skillId: string;
  confidence: number;
  contribution: number;
}

export interface Achievement {
  id: string;
  source: string;
  externalId?: string;
  title: string;
  category: AchievementCategory;
  occurredAt: string;
  verification: VerificationStatus;
  evidence: Evidence[];
  skills: SkillEvidence[];
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface SkillSnapshot {
  id: string;
  name: string;
  score: number;
  level: "Exploring" | "Practicing" | "Demonstrated" | "Advanced";
  evidenceCount: number;
  sources: string[];
}
