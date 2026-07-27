import type { SkillPack } from "../../core/src";

export const cybersecurityPack: SkillPack = {
  id: "careeros.cybersecurity-foundations",
  version: "1.0.0",
  goal: "cybersecurity",
  name: "Cybersecurity Foundations",
  description: "A practical, evidence-first path from computing foundations to hands-on security work.",
  resources: [
    { id: "linux-command-line", roadmapItemId: "linux-foundations", title: "Linux command line and system basics", provider: "Curated learning path", type: "course", estimatedHours: 12, description: "Files, permissions, processes, package management, and shell confidence.", verificationHint: "Import a completion record or add a documented terminal project." },
    { id: "linux-practice", roadmapItemId: "linux-foundations", title: "Practice: Linux daily tasks", provider: "Hands-on practice", type: "practice", estimatedHours: 6, description: "Create users, inspect logs, manage permissions, and automate a small task.", verificationHint: "Attach a repository, notes, or a verified platform completion." },
    { id: "networking-core", roadmapItemId: "networking-basics", title: "Networking essentials", provider: "Curated learning path", type: "course", estimatedHours: 10, description: "TCP/IP, DNS, HTTP, ports, routing, and packet flow.", verificationHint: "Save a course completion or a network-notes project." },
    { id: "python-security", roadmapItemId: "python-fundamentals", title: "Python for automation", provider: "Curated learning path", type: "course", estimatedHours: 14, description: "Build small scripts that read files, call APIs, and automate repetitive tasks.", verificationHint: "Connect GitHub or attach a public repository." },
    { id: "password-generator-guide", roadmapItemId: "password-generator", title: "Project brief: Password Generator", provider: "CareerOS project guide", type: "project-guide", estimatedHours: 5, description: "Build a CLI tool with configurable length, character rules, and a clear README.", verificationHint: "Publish the repository with setup instructions and screenshots." },
    { id: "owasp-study", roadmapItemId: "web-security", title: "OWASP and web-security foundations", provider: "Curated learning path", type: "reading", estimatedHours: 12, description: "Study authentication, authorization, input validation, sessions, and common web risks.", verificationHint: "Add learning notes or a verified course certificate." },
    { id: "web-labs", roadmapItemId: "web-lab", title: "Guided web-security labs", provider: "Hands-on practice", type: "practice", estimatedHours: 15, description: "Practice safely in intentionally vulnerable training environments.", verificationHint: "Sync supported platform evidence or manually confirm completions." },
    { id: "windows-core", roadmapItemId: "windows-foundations", title: "Windows administration and PowerShell", provider: "Curated learning path", type: "course", estimatedHours: 12, description: "Users, services, event logs, PowerShell, and system fundamentals.", verificationHint: "Attach lab notes or completion evidence." },
    { id: "ad-lab-guide", roadmapItemId: "active-directory", title: "Project brief: Active Directory Lab", provider: "CareerOS project guide", type: "project-guide", estimatedHours: 20, description: "Document a safe, isolated lab with domain services, users, groups, policies, and observations.", verificationHint: "Attach architecture notes and a sanitized project write-up." }
  ],
  interviewFocus: ["Explain the TCP/IP and HTTP request lifecycle.", "Describe Linux permissions and common troubleshooting steps.", "Walk through a security project using evidence, tradeoffs, and lessons learned."],
  certificationMilestones: ["Foundation: verify Linux, networking, and Python evidence first.", "Security fundamentals: select a certification only after completing web-security practice.", "Specialization: use the Active Directory lab to choose blue-team or red-team depth."]
};
