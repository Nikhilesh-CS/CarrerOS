import type { Achievement } from "../../core/src/domain";

export interface ConnectorManifest {
  id: string;
  name: string;
  version: string;
  capabilities: Array<"import" | "sync" | "oauth">;
  permissions: string[];
}

export interface ConnectorContext {
  userId: string;
  saveAchievements(achievements: Achievement[]): Promise<void>;
}

export interface CareerConnector {
  manifest: ConnectorManifest;
  connect?(context: ConnectorContext): Promise<void>;
  sync(context: ConnectorContext): Promise<Achievement[]>;
}
