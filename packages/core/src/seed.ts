import type { Achievement } from "./domain";

const now = new Date().toISOString();

export const sampleAchievements: Achievement[] = [
  {
    id: "github-careeros-foundation",
    source: "GitHub",
    externalId: "careeros-foundation",
    title: "Published CareerOS foundation project",
    category: "project",
    occurredAt: "2026-07-27",
    verification: "verified",
    evidence: [{ id: "ev-github-careeros", kind: "url", label: "Repository evidence", uri: "https://github.com/", capturedAt: now }],
    skills: [{ skillId: "typescript", confidence: 0.9, contribution: 32 }, { skillId: "react", confidence: 0.8, contribution: 24 }, { skillId: "git", confidence: 0.9, contribution: 24 }],
    metadata: { visibility: "private" },
    createdAt: now
  },
  {
    id: "manual-cybersecurity-certificate",
    source: "Manual Evidence",
    title: "Completed cybersecurity learning milestone",
    category: "certificate",
    occurredAt: "2026-07-15",
    verification: "user-confirmed",
    evidence: [{ id: "ev-cyber-cert", kind: "manual", label: "Certificate pending import", capturedAt: now }],
    skills: [{ skillId: "cybersecurity", confidence: 0.75, contribution: 42 }, { skillId: "linux", confidence: 0.65, contribution: 27 }, { skillId: "networking", confidence: 0.7, contribution: 30 }],
    metadata: { importMethod: "manual" },
    createdAt: now
  }
];
