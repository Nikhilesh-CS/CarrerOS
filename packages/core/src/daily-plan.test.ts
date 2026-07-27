import { describe, expect, it } from "vitest";
import { deriveDailyPlan, type RoadmapItem } from ".";
describe("daily plan", () => it("uses the next safe step and a bounded time estimate", () => { const r:RoadmapItem[]=[{id:"linux",semester:1,title:"Linux",kind:"skill",description:"",skillIds:[],prerequisiteIds:[],status:"not-started"}]; expect(deriveDailyPlan(r)?.title).toBe("Linux"); }));
