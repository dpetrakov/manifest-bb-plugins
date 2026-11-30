import type { PluginAgentConfigurationContext } from "@get-bb/plugin-sdk";

/** Only trusted configure context may select tools; thread content is not a selector. */
export function agentExposure(projects: string, hosts: string) {
  const entries = (value: string) => new Set(value.split(/[,;\r\n]/).map((entry) => entry.trim()).filter(Boolean));
  const projectIds = entries(projects);
  const hostIdsOrNames = entries(hosts);
  const unrestricted = projectIds.size === 0 && hostIdsOrNames.size === 0;
  return (ctx: Pick<PluginAgentConfigurationContext, "project" | "host">): boolean =>
    unrestricted || projectIds.has(ctx.project.id) || hostIdsOrNames.has(ctx.host.id) || hostIdsOrNames.has(ctx.host.name);
}
