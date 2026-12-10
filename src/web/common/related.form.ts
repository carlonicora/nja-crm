import { z } from "zod";
import { getCrmConfig, type CrmWebEntityKey } from "../config/crm.config";

/** The form value of the configured links of an entity, at `related.<key>`. */
export const relatedFormSchema: z.ZodTypeAny = z.record(z.string(), z.any()).optional();

type RelatedFormItem = { id: string; name: string };

const toFormItem = (record: any): RelatedFormItem => ({ id: record.id, name: record.name ?? "" });

const writableLinks = (entity: CrmWebEntityKey) =>
  (getCrmConfig().relationships?.[entity] ?? []).filter((relationship) => !relationship.readOnly);

/** One entry per configured, not readOnly link of the entity: the record's linked `{ id, name }` (name = the
 *  linked record's `name` getter, "" when it has none), null or [] when there is none. */
export function relatedFormDefaults(
  entity: CrmWebEntityKey,
  record?: { related: (key: string) => any; relatedMany: (key: string) => any[] },
): Record<string, unknown> {
  const defaults: Record<string, unknown> = {};
  for (const relationship of writableLinks(entity)) {
    if (relationship.cardinality === "many") {
      defaults[relationship.key] = (record?.relatedMany(relationship.key) ?? []).map(toFormItem);
    } else {
      const linked = record?.related(relationship.key);
      defaults[relationship.key] = linked ? toFormItem(linked) : null;
    }
  }
  return defaults;
}

/** Form value → model input: ids only; null for an emptied to-one link. */
export function relatedFormToInput(
  entity: CrmWebEntityKey,
  values: Record<string, unknown> | undefined,
): Record<string, string | string[] | null> {
  const input: Record<string, string | string[] | null> = {};
  for (const relationship of writableLinks(entity)) {
    const value = values?.[relationship.key];
    if (relationship.cardinality === "many") {
      input[relationship.key] = Array.isArray(value) ? (value as RelatedFormItem[]).map((item) => item.id) : [];
    } else {
      const id = (value as RelatedFormItem | null | undefined)?.id;
      input[relationship.key] = id ? id : null;
    }
  }
  return input;
}
