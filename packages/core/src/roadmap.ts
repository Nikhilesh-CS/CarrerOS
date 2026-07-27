export type CareerGoal = "cybersecurity" | "ai-ml" | "cloud" | "web" | "mobile" | "data" | "design" | "devops" | "robotics";
export type Interest = "problem-solving" | "designing" | "security" | "mathematics" | "building" | "research" | "networking" | "hardware";
export type RoadmapStatus = "not-started" | "in-progress" | "complete";

export interface LearnerProfile {
  id: "primary";
  goal: CareerGoal;
  interests: Interest[];
  studyHours: 5 | 10 | 20;
  createdAt: string;
}

export interface RoadmapItem {
  id: string;
  semester: number;
  title: string;
  kind: "skill" | "project" | "practice" | "certificate" | "interview";
  description: string;
  skillIds: string[];
  prerequisiteIds: string[];
  status: RoadmapStatus;
}

const securityRoadmap: Omit<RoadmapItem, "status">[] = [
  { id: "linux-foundations", semester: 1, title: "Linux Foundations", kind: "skill", description: "Learn files, permissions, processes, the shell, and basic system administration.", skillIds: ["linux"], prerequisiteIds: [] },
  { id: "networking-basics", semester: 1, title: "Networking Basics", kind: "skill", description: "Understand TCP/IP, DNS, HTTP, ports, and packet flow.", skillIds: ["networking"], prerequisiteIds: [] },
  { id: "python-fundamentals", semester: 1, title: "Python Fundamentals", kind: "skill", description: "Build automation confidence with variables, functions, files, and HTTP requests.", skillIds: ["python"], prerequisiteIds: [] },
  { id: "git-github", semester: 1, title: "Git & GitHub", kind: "practice", description: "Create a public learning journal and version every project.", skillIds: ["git"], prerequisiteIds: [] },
  { id: "password-generator", semester: 1, title: "Build: Password Generator", kind: "project", description: "Create and document a CLI password generator in Python.", skillIds: ["python", "git"], prerequisiteIds: ["python-fundamentals", "git-github"] },
  { id: "web-security", semester: 2, title: "Web Security Fundamentals", kind: "skill", description: "Study HTTP, authentication, input validation, and the OWASP Top 10.", skillIds: ["cybersecurity", "networking"], prerequisiteIds: ["networking-basics"] },
  { id: "web-lab", semester: 2, title: "Practice: Web Security Lab", kind: "practice", description: "Complete guided web-security labs and capture verified evidence.", skillIds: ["cybersecurity"], prerequisiteIds: ["web-security"] },
  { id: "windows-foundations", semester: 3, title: "Windows Fundamentals", kind: "skill", description: "Learn Windows administration, users, services, PowerShell, and event logs.", skillIds: ["windows"], prerequisiteIds: ["linux-foundations"] },
  { id: "active-directory", semester: 3, title: "Active Directory Lab", kind: "project", description: "Build a documented lab covering domain services, users, groups, and attack paths.", skillIds: ["active-directory", "windows"], prerequisiteIds: ["windows-foundations", "networking-basics"] }
];

const generalRoadmaps: Record<Exclude<CareerGoal, "cybersecurity">, Omit<RoadmapItem, "status">[]> = {
  "ai-ml": [
    { id: "python-foundations", semester: 1, title: "Python Foundations", kind: "skill", description: "Build programming fundamentals for data work.", skillIds: ["python"], prerequisiteIds: [] },
    { id: "math-foundations", semester: 1, title: "Math for Machine Learning", kind: "skill", description: "Study algebra, probability, and statistics.", skillIds: ["mathematics"], prerequisiteIds: [] },
    { id: "ml-project", semester: 2, title: "Build: First ML Project", kind: "project", description: "Train, evaluate, and document a small model.", skillIds: ["machine-learning", "python"], prerequisiteIds: ["python-foundations", "math-foundations"] }
  ],
  cloud: [{ id: "cloud-foundations", semester: 1, title: "Cloud Foundations", kind: "skill", description: "Learn compute, networking, storage, and identity concepts.", skillIds: ["cloud"], prerequisiteIds: [] }],
  web: [{ id: "web-foundations", semester: 1, title: "Web Foundations", kind: "skill", description: "Learn HTML, CSS, JavaScript, and Git.", skillIds: ["web-development", "git"], prerequisiteIds: [] }],
  mobile: [{ id: "programming-foundations", semester: 1, title: "Programming Foundations", kind: "skill", description: "Learn core programming and version control.", skillIds: ["programming", "git"], prerequisiteIds: [] }],
  data: [{ id: "data-foundations", semester: 1, title: "Data Foundations", kind: "skill", description: "Learn Python, spreadsheets, SQL, and data visualization.", skillIds: ["python", "sql", "data-analysis"], prerequisiteIds: [] }],
  design: [{ id: "design-foundations", semester: 1, title: "Design Foundations", kind: "skill", description: "Learn visual hierarchy, typography, and interface patterns.", skillIds: ["ui-ux"], prerequisiteIds: [] }],
  devops: [{ id: "devops-foundations", semester: 1, title: "DevOps Foundations", kind: "skill", description: "Learn Linux, Git, networking, and CI/CD fundamentals.", skillIds: ["linux", "git", "networking"], prerequisiteIds: [] }],
  robotics: [{ id: "robotics-foundations", semester: 1, title: "Robotics Foundations", kind: "skill", description: "Learn programming, electronics, and control fundamentals.", skillIds: ["programming", "hardware"], prerequisiteIds: [] }]
};

export function generateRoadmap(profile: LearnerProfile): RoadmapItem[] {
  const template = profile.goal === "cybersecurity" ? securityRoadmap : generalRoadmaps[profile.goal];
  return template.map((item) => ({ ...item, status: "not-started" }));
}

export function nextBestAction(items: RoadmapItem[]): RoadmapItem | undefined {
  const completed = new Set(items.filter((item) => item.status === "complete").map((item) => item.id));
  return items.find((item) => item.status !== "complete" && item.prerequisiteIds.every((id) => completed.has(id)));
}
