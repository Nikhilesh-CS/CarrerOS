import type { CareerConnector } from "../../plugin-sdk/src";
export { githubConnector } from "./github";

export class ConnectorRegistry {
  private readonly connectors = new Map<string, CareerConnector>();

  register(connector: CareerConnector): void {
    if (this.connectors.has(connector.manifest.id)) throw new Error(`Connector already registered: ${connector.manifest.id}`);
    this.connectors.set(connector.manifest.id, connector);
  }

  list(): CareerConnector[] {
    return [...this.connectors.values()];
  }
}
