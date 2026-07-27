export {};

declare global {
  interface Window {
    careerosCredentials?: {
      has(id: "github-oauth"): Promise<boolean>;
      put(id: "github-oauth", value: string): Promise<void>;
      delete(id: "github-oauth"): Promise<void>;
    };
  }
  interface Window { careerosGitHub?: { sync(): Promise<unknown[]>; start(clientId: string): Promise<{ deviceCode: string; userCode: string; verificationUri: string; expiresIn: number; interval: number; }>; complete(clientId: string, device: unknown): Promise<unknown[]>; }; }
}
