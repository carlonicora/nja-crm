import type { CrmChatBlock, CrmEntityKey, CrmModuleConfig } from "./crm.config";

/**
 * The entity's `chat` block: the package's, with the parts `descriptions[entity].chat` names
 * replaced by the app's.
 */
export function configuredChat(config: CrmModuleConfig, entity: CrmEntityKey, neutral: CrmChatBlock): CrmChatBlock {
  const override = config.descriptions?.[entity]?.chat;
  return override?.summary ? { ...neutral, summary: override.summary } : neutral;
}

/**
 * The description of the reverse of the package link `key` on `entity`:
 * `descriptions[entity].reverses[key]`, or the package's neutral text.
 */
export function configuredReverse(config: CrmModuleConfig, entity: CrmEntityKey, key: string, neutral: string): string {
  return config.descriptions?.[entity]?.reverses?.[key] ?? neutral;
}
