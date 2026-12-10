import type { RelationshipDef } from "@carlonicora/nestjs-neo4jsonapi";
import type { CrmEntityDescriptions, CrmEntityKey, CrmModuleConfig, CrmRelationshipConfig } from "../config/crm.config";

/**
 * Descriptor relationship entries for the configured links of one entity, in configuration order.
 * `descriptions.relationships[key]` overrides the entry's own description, as for the package's links.
 */
export function configuredRelationships(
  entries: CrmRelationshipConfig[] | undefined,
  texts?: CrmEntityDescriptions,
): Record<string, RelationshipDef> {
  const relationships: Record<string, RelationshipDef> = {};
  for (const entry of entries ?? []) {
    const description = texts?.relationships?.[entry.key] ?? entry.description;
    relationships[entry.key] = {
      model: entry.model,
      direction: entry.direction,
      relationship: entry.relationship,
      cardinality: entry.cardinality,
      required: entry.required ?? false,
      ...(entry.immutable ? { immutable: true } : {}),
      ...(entry.readOnly ? { readOnly: true } : {}),
      ...(entry.dtoKey ? { dtoKey: entry.dtoKey } : {}),
      ...(description ? { description } : {}),
      ...(entry.reverse ? { reverse: entry.reverse } : {}),
      ...(entry.fields ? { fields: entry.fields } : {}),
    };
  }
  return relationships;
}

/** `config.descriptions?.[entity]` applied over the package's neutral texts. */
export function describe(
  config: CrmModuleConfig,
  entity: CrmEntityKey,
): {
  entity: (neutral: string) => string;
  field: (name: string, neutral?: string) => string | undefined;
  relationship: (key: string, neutral?: string) => string | undefined;
} {
  const texts = config.descriptions?.[entity];
  return {
    entity: (neutral) => texts?.entity ?? neutral,
    field: (name, neutral) => texts?.fields?.[name] ?? neutral,
    relationship: (key, neutral) => texts?.relationships?.[key] ?? neutral,
  };
}
