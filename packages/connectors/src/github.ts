import type { Achievement } from "../../core/src";
import type { CareerConnector } from "../../plugin-sdk/src";

const githubOAuthBase = "https://github.com/login";
const githubApiBase = "https://api.github.com";

export interface GitHubDeviceCode {
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  expiresIn: number;
  interval: number;
}

export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  fork: boolean;
  archived: boolean;
  created_at: string;
  pushed_at: string | null;
  visibility: "public" | "private" | "internal";
}

type Fetcher = typeof fetch;

function toDeviceCode(payload: Record<string, unknown>): GitHubDeviceCode {
  return { deviceCode: String(payload.device_code), userCode: String(payload.user_code), verificationUri: String(payload.verification_uri), expiresIn: Number(payload.expires_in), interval: Number(payload.interval ?? 5) };
}

async function jsonRequest(fetcher: Fetcher, url: string, init: RequestInit): Promise<Record<string, unknown>> {
  const response = await fetcher(url, init);
  const payload = await response.json() as Record<string, unknown>;
  if (!response.ok) throw new Error(String(payload.error_description ?? payload.message ?? `GitHub request failed (${response.status})`));
  return payload;
}

export async function startGitHubDeviceFlow(clientId: string, fetcher: Fetcher = fetch): Promise<GitHubDeviceCode> {
  if (!clientId.trim()) throw new Error("A GitHub OAuth App client ID is required.");
  const body = new URLSearchParams({ client_id: clientId.trim(), scope: "read:user" });
  const payload = await jsonRequest(fetcher, `${githubOAuthBase}/device/code`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body });
  return toDeviceCode(payload);
}

export async function pollGitHubAccessToken(clientId: string, device: GitHubDeviceCode, fetcher: Fetcher = fetch, sleep: (milliseconds: number) => Promise<void> = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))): Promise<string> {
  const deadline = Date.now() + device.expiresIn * 1000;
  let interval = device.interval;
  while (Date.now() < deadline) {
    await sleep(interval * 1000);
    const body = new URLSearchParams({ client_id: clientId.trim(), device_code: device.deviceCode, grant_type: "urn:ietf:params:oauth:grant-type:device_code" });
    const response = await fetcher(`${githubOAuthBase}/oauth/access_token`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body });
    const payload = await response.json() as Record<string, unknown>;
    if (payload.access_token) return String(payload.access_token);
    if (payload.error === "authorization_pending") continue;
    if (payload.error === "slow_down") { interval += 5; continue; }
    throw new Error(String(payload.error_description ?? payload.error ?? "GitHub authorization failed."));
  }
  throw new Error("The GitHub device authorization code expired. Start again to receive a new code.");
}

export async function listGitHubRepositories(accessToken: string, fetcher: Fetcher = fetch): Promise<GitHubRepository[]> {
  const repositories: GitHubRepository[] = [];
  for (let page = 1; page <= 100; page += 1) {
    const response = await fetcher(`${githubApiBase}/user/repos?visibility=public&affiliation=owner&sort=updated&direction=desc&per_page=100&page=${page}`, { headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${accessToken}`, "X-GitHub-Api-Version": "2022-11-28" } });
    if (!response.ok) throw new Error(`GitHub repository sync failed (${response.status}).`);
    const batch = await response.json() as GitHubRepository[];
    repositories.push(...batch);
    if (batch.length < 100) break;
  }
  return repositories;
}

function skillForLanguage(language: string | null): string[] {
  const map: Record<string, string[]> = { TypeScript: ["typescript"], JavaScript: ["javascript"], Python: ["python"], Java: ["java"], Kotlin: ["kotlin"], Go: ["go"], Rust: ["rust"], "C#": ["csharp"], HTML: ["web-development"], CSS: ["web-development"] };
  return language ? map[language] ?? [] : [];
}

export function normalizeGitHubRepository(repository: GitHubRepository): Achievement | undefined {
  if (repository.fork || repository.archived) return undefined;
  const skillIds = skillForLanguage(repository.language);
  return {
    id: `github-repository-${repository.id}`,
    source: "GitHub",
    externalId: String(repository.id),
    title: `Published project: ${repository.name}`,
    category: "project",
    occurredAt: repository.pushed_at ?? repository.created_at,
    verification: "verified",
    evidence: [{ id: `github-repository-url-${repository.id}`, kind: "url", label: repository.full_name, uri: repository.html_url, capturedAt: new Date().toISOString() }],
    skills: skillIds.map((skillId) => ({ skillId, confidence: 0.85, contribution: 32 })),
    metadata: { fullName: repository.full_name, language: repository.language ?? "unknown", visibility: repository.visibility, description: repository.description ?? "" },
    createdAt: new Date().toISOString()
  };
}

export async function syncGitHubProjectEvidence(accessToken: string, fetcher: Fetcher = fetch): Promise<Achievement[]> {
  const repositories = await listGitHubRepositories(accessToken, fetcher);
  return repositories.map(normalizeGitHubRepository).filter((achievement): achievement is Achievement => Boolean(achievement));
}

export const githubConnector: CareerConnector = {
  manifest: { id: "github", name: "GitHub", version: "0.1.0", capabilities: ["oauth", "sync"], permissions: ["read:user", "public repositories only"] },
  async sync() { throw new Error("GitHub sync requires a user-authorized access token from the desktop connector flow."); }
};
