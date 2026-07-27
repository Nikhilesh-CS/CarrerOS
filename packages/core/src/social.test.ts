import { describe, expect, it } from "vitest";
import { generateLinkedInDraft, type Achievement } from ".";
describe("LinkedIn drafts", () => it("always requires explicit approval", () => { const a: Achievement = { id:"1",source:"GitHub",title:"Published a project",category:"project",occurredAt:"2026-07-27",verification:"verified",evidence:[],skills:[{skillId:"typescript",confidence:1,contribution:30}],metadata:{},createdAt:"2026-07-27" }; const draft = generateLinkedInDraft(a); expect(draft).toMatchObject({ status:"draft", approvalRequired:true }); }));
