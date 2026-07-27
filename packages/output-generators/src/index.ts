import type { Achievement, LearnerProfile, SkillSnapshot } from "../../core/src";

export interface GeneratedArtifact {
  filename: string;
  contentType: string;
  content: string;
  reviewNotes: string[];
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function displayGoal(goal: LearnerProfile["goal"]): string {
  return goal === "ai-ml" ? "AI / ML" : goal.replace("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function generateResume(profile: LearnerProfile, achievements: Achievement[], skills: SkillSnapshot[]): GeneratedArtifact {
  const projects = achievements.filter((achievement) => achievement.category === "project");
  const certificates = achievements.filter((achievement) => achievement.category === "certificate");
  const lines = [
    "# Your Name",
    `Aspiring ${displayGoal(profile.goal)} professional`,
    "",
    "## Professional Summary",
    `CareerOS evidence-backed profile focused on ${displayGoal(profile.goal)}. Building practical skills through documented learning, projects, and verified achievements.`,
    "",
    "## Skills",
    skills.length ? skills.map((skill) => `- ${skill.name} — ${skill.level} (${skill.evidenceCount} evidence record${skill.evidenceCount === 1 ? "" : "s"})`).join("\n") : "- Add verified learning evidence to populate this section.",
    "",
    "## Projects",
    projects.length ? projects.map((project) => `### ${project.title}\n- ${project.evidence[0]?.uri ?? "Evidence recorded in CareerOS"}\n- Skills: ${project.skills.map((skill) => skill.skillId).join(", ") || "Not classified"}`).join("\n\n") : "- Add a documented project to your Career Graph.",
    "",
    "## Certifications",
    certificates.length ? certificates.map((certificate) => `- ${certificate.title} (${certificate.occurredAt})`).join("\n") : "- Add verified certifications when earned.",
    "",
    "## Review before sharing",
    "- Replace 'Your Name' with your name and add your contact details.",
    "- Confirm every project description and evidence link.",
    "- CareerOS never invents education, employment history, or achievements."
  ];
  return { filename: "careeros-resume.md", contentType: "text/markdown", content: lines.join("\n"), reviewNotes: ["Add your contact information.", "Review generated descriptions before use."] };
}

export function generatePortfolio(profile: LearnerProfile, achievements: Achievement[], skills: SkillSnapshot[]): GeneratedArtifact {
  const projects = achievements.filter((achievement) => achievement.category === "project");
  const skillsMarkup = skills.map((skill) => `<li><strong>${escapeHtml(skill.name)}</strong><span>${escapeHtml(skill.level)} · ${skill.score}/100</span></li>`).join("");
  const projectMarkup = projects.map((project) => `<article><h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.source)} · ${escapeHtml(project.occurredAt)}</p>${project.evidence[0]?.uri ? `<a href="${escapeHtml(project.evidence[0].uri)}" rel="noreferrer">View evidence</a>` : ""}</article>`).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CareerOS Portfolio</title><style>body{font-family:system-ui,sans-serif;max-width:960px;margin:0 auto;padding:56px 24px;color:#172033;background:#f7fafc}h1{font-size:48px;margin:0}h2{margin-top:48px}p{color:#53647a}ul{padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}li,article{background:#fff;padding:18px;border-radius:12px;border:1px solid #e2e8f0}li span{display:block;color:#64748b;font-size:14px;margin-top:6px}a{color:#087f5b;font-weight:700}footer{margin-top:52px;color:#64748b;font-size:13px}</style></head><body><header><p>CAREEROS PORTFOLIO</p><h1>Your Name</h1><p>Aspiring ${escapeHtml(displayGoal(profile.goal))} professional. This portfolio is generated from evidence recorded in CareerOS.</p></header><section><h2>Skills</h2><ul>${skillsMarkup || "<li>Add evidence to build your skill profile.</li>"}</ul></section><section><h2>Projects</h2>${projectMarkup || "<p>Add documented projects to your Career Graph.</p>"}</section><footer>Review and replace placeholders before publishing. CareerOS generated this file from your local Career Graph.</footer></body></html>`;
  return { filename: "careeros-portfolio.html", contentType: "text/html", content: html, reviewNotes: ["Replace 'Your Name' before publishing.", "Review public evidence links."] };
}
