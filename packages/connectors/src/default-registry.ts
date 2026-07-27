import { ConnectorRegistry } from "./registry";
import { githubConnector } from "./github";

export function createDefaultConnectorRegistry(): ConnectorRegistry {
  const registry = new ConnectorRegistry();
  registry.register(githubConnector);
  return registry;
}
