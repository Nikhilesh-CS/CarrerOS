import initSqlJs from "sql.js";
import type { Database } from "sql.js";
import sqlWasmUrl from "sql.js/dist/sql-wasm.wasm?url";
import { evaluateAchievementProgress, sampleAchievements, type Achievement, type LearnerProfile, type ProgressEvaluation, type RoadmapItem, type SemesterContext } from "../../../packages/core/src";

const databaseName = "careeros";
const storeName = "databases";
const recordKey = "career-graph-v1";
const legacyKey = "careeros:achievements:v1";

export interface ProgressAuditEvent {
  id: number;
  roadmapItemId: string;
  achievementId: string;
  outcome: "completed" | "review" | "ignored";
  confidence: number;
  reason: string;
  createdAt: string;
}

function openStorage(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function loadSnapshot(): Promise<Uint8Array | undefined> {
  const storage = await openStorage();
  return new Promise((resolve, reject) => {
    const request = storage.transaction(storeName, "readonly").objectStore(storeName).get(recordKey);
    request.onsuccess = () => { storage.close(); resolve(request.result as Uint8Array | undefined); };
    request.onerror = () => { storage.close(); reject(request.error); };
  });
}

async function saveSnapshot(data: Uint8Array): Promise<void> {
  const storage = await openStorage();
  return new Promise((resolve, reject) => {
    const request = storage.transaction(storeName, "readwrite").objectStore(storeName).put(data, recordKey);
    request.onsuccess = () => { storage.close(); resolve(); };
    request.onerror = () => { storage.close(); reject(request.error); };
  });
}

function rowToAchievement(row: Record<string, unknown>): Achievement {
  return {
    id: String(row.id),
    source: String(row.source),
    externalId: row.external_id ? String(row.external_id) : undefined,
    title: String(row.title),
    category: row.category as Achievement["category"],
    occurredAt: String(row.occurred_at),
    verification: row.verification as Achievement["verification"],
    evidence: JSON.parse(String(row.evidence_json)),
    skills: JSON.parse(String(row.skills_json)),
    metadata: JSON.parse(String(row.metadata_json)),
    createdAt: String(row.created_at)
  };
}

export class CareerDatabase {
  private constructor(private readonly db: Database) {}

  static async open(): Promise<CareerDatabase> {
    const SQL = await initSqlJs({ locateFile: () => sqlWasmUrl });
    const snapshot = await loadSnapshot();
    const db = new SQL.Database(snapshot);
    db.run(`CREATE TABLE IF NOT EXISTS achievements (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      external_id TEXT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      verification TEXT NOT NULL,
      evidence_json TEXT NOT NULL,
      skills_json TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_achievements_occurred_at ON achievements(occurred_at DESC);
    CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS learner_profile (id TEXT PRIMARY KEY, profile_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS semester_context (id TEXT PRIMARY KEY, context_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS roadmap_items (id TEXT PRIMARY KEY, item_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS roadmap_progress_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmap_item_id TEXT NOT NULL,
      achievement_id TEXT NOT NULL,
      outcome TEXT NOT NULL,
      confidence INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL
    );`);
    const database = new CareerDatabase(db);
    await database.migrateInitialEvidence();
    return database;
  }

  private async migrateInitialEvidence(): Promise<void> {
    const existing = this.db.exec("SELECT COUNT(*) AS count FROM achievements")[0]?.values[0]?.[0] as number ?? 0;
    if (existing > 0) return;
    const legacy = localStorage.getItem(legacyKey);
    const initial = legacy ? JSON.parse(legacy) as Achievement[] : sampleAchievements;
    for (const achievement of initial) this.insert(achievement, false);
    await this.persist();
  }

  listAchievements(): Achievement[] {
    const statement = this.db.prepare("SELECT * FROM achievements ORDER BY occurred_at DESC, created_at DESC");
    const achievements: Achievement[] = [];
    while (statement.step()) achievements.push(rowToAchievement(statement.getAsObject()));
    statement.free();
    return achievements;
  }

  async saveAchievement(achievement: Achievement): Promise<void> {
    this.insert(achievement, true);
    await this.persist();
  }

  async saveAchievementAndApplyProgress(achievement: Achievement): Promise<ProgressEvaluation> {
    this.insert(achievement, true);
    const evaluation = evaluateAchievementProgress(achievement, this.getRoadmap());
    for (const item of evaluation.roadmap) this.db.run("INSERT OR REPLACE INTO roadmap_items (id, item_json) VALUES (?, ?)", [item.id, JSON.stringify(item)]);
    const event = this.db.prepare("INSERT INTO roadmap_progress_events (roadmap_item_id, achievement_id, outcome, confidence, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)");
    for (const update of evaluation.updates) event.run([update.roadmapItemId, update.achievementId, update.outcome, update.confidence, update.reason, new Date().toISOString()]);
    event.free();
    await this.persist();
    return evaluation;
  }

  getProfile(): LearnerProfile | undefined {
    const result = this.db.exec("SELECT profile_json FROM learner_profile WHERE id = 'primary'");
    const json = result[0]?.values[0]?.[0];
    return json ? JSON.parse(String(json)) as LearnerProfile : undefined;
  }

  getSemesterContext(): SemesterContext | undefined {
    const result = this.db.exec("SELECT context_json FROM semester_context WHERE id = 'primary'");
    const json = result[0]?.values[0]?.[0];
    return json ? JSON.parse(String(json)) as SemesterContext : undefined;
  }

  async saveSemesterContext(context: SemesterContext): Promise<void> {
    this.db.run("INSERT OR REPLACE INTO semester_context (id, context_json) VALUES ('primary', ?)", [JSON.stringify(context)]);
    await this.persist();
  }

  getRoadmap(): RoadmapItem[] {
    const statement = this.db.prepare("SELECT item_json FROM roadmap_items ORDER BY json_extract(item_json, '$.semester'), id");
    const items: RoadmapItem[] = [];
    while (statement.step()) items.push(JSON.parse(String(statement.getAsObject().item_json)) as RoadmapItem);
    statement.free();
    return items;
  }

  listProgressEvents(): ProgressAuditEvent[] {
    const statement = this.db.prepare("SELECT * FROM roadmap_progress_events ORDER BY id DESC LIMIT 20");
    const events: ProgressAuditEvent[] = [];
    while (statement.step()) {
      const row = statement.getAsObject();
      events.push({ id: Number(row.id), roadmapItemId: String(row.roadmap_item_id), achievementId: String(row.achievement_id), outcome: row.outcome as ProgressAuditEvent["outcome"], confidence: Number(row.confidence), reason: String(row.reason), createdAt: String(row.created_at) });
    }
    statement.free();
    return events;
  }

  async saveProfileAndRoadmap(profile: LearnerProfile, roadmap: RoadmapItem[]): Promise<void> {
    this.db.run("INSERT OR REPLACE INTO learner_profile (id, profile_json) VALUES (?, ?)", [profile.id, JSON.stringify(profile)]);
    this.db.run("DELETE FROM roadmap_items");
    const statement = this.db.prepare("INSERT INTO roadmap_items (id, item_json) VALUES (?, ?)");
    for (const item of roadmap) statement.run([item.id, JSON.stringify(item)]);
    statement.free();
    await this.persist();
  }

  async saveRoadmapItem(item: RoadmapItem): Promise<void> {
    this.db.run("INSERT OR REPLACE INTO roadmap_items (id, item_json) VALUES (?, ?)", [item.id, JSON.stringify(item)]);
    await this.persist();
  }

  private insert(achievement: Achievement, replace: boolean): void {
    const statement = this.db.prepare(`${replace ? "INSERT OR REPLACE" : "INSERT OR IGNORE"} INTO achievements
      (id, source, external_id, title, category, occurred_at, verification, evidence_json, skills_json, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    statement.run([
      achievement.id, achievement.source, achievement.externalId ?? null, achievement.title, achievement.category, achievement.occurredAt,
      achievement.verification, JSON.stringify(achievement.evidence), JSON.stringify(achievement.skills), JSON.stringify(achievement.metadata), achievement.createdAt
    ]);
    statement.free();
  }

  private async persist(): Promise<void> {
    await saveSnapshot(this.db.export());
  }
}
