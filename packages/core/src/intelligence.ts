import type { Achievement, SkillSnapshot } from "./domain";

const names: Record<string, string> = {
  cybersecurity: "Cybersecurity",
  linux: "Linux",
  networking: "Networking",
  python: "Python",
  git: "Git & GitHub",
  react: "React",
  typescript: "TypeScript",
  cloud: "Cloud Security"
};

function levelFor(score: number): SkillSnapshot["level"] {
  if (score >= 75) return "Advanced";
  if (score >= 45) return "Demonstrated";
  if (score >= 20) return "Practicing";
  return "Exploring";
}

export function deriveSkills(achievements: Achievement[]): SkillSnapshot[] {
  const grouped = new Map<string, { score: number; sources: Set<string>; evidence: Set<string> }>();
  for (const achievement of achievements) {
    const verificationWeight = achievement.verification === "verified" ? 1 : achievement.verification === "user-confirmed" ? 0.8 : 0.45;
    for (const item of achievement.skills) {
      const current = grouped.get(item.skillId) ?? { score: 0, sources: new Set(), evidence: new Set() };
      current.score += item.contribution * item.confidence * verificationWeight;
      current.sources.add(achievement.source);
      achievement.evidence.forEach((evidence) => current.evidence.add(evidence.id));
      grouped.set(item.skillId, current);
    }
  }
  return [...grouped.entries()]
    .map(([id, value]) => ({
      id,
      name: names[id] ?? id,
      score: Math.min(100, Math.round(value.score)),
      level: levelFor(value.score),
      evidenceCount: value.evidence.size,
      sources: [...value.sources]
    }))
    .sort((a, b) => b.score - a.score);
}

export function careerScore(skills: SkillSnapshot[]): number {
  if (!skills.length) return 0;
  return Math.round(skills.reduce((sum, skill) => sum + skill.score, 0) / skills.length);
}
