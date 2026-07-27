import type { CareerGoal, SkillPack } from "../../core/src";
import { cybersecurityPack } from "./cybersecurity";

function starterPack(goal: Exclude<CareerGoal, "cybersecurity">): SkillPack {
  const name = goal === "ai-ml" ? "AI / ML" : goal.replace("-", " ");
  return { id: `careeros.${goal}-starter`, version: "0.1.0", goal, name: `${name} Starter Pack`, description: "An extensible starter pack. Detailed resources will be delivered as independently versioned content.", resources: [], interviewFocus: ["Document your first project clearly.", "Practice explaining technical decisions and tradeoffs."], certificationMilestones: ["Build foundations before pursuing a credential."] };
}

export function getSkillPack(goal: CareerGoal): SkillPack {
  return goal === "cybersecurity" ? cybersecurityPack : starterPack(goal);
}

export { cybersecurityPack };
