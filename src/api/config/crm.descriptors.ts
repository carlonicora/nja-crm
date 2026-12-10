import type { EntityDescriptor, RelationshipDef } from "@carlonicora/nestjs-neo4jsonapi";
import { type Account, buildAccountDescriptor } from "../account/entities/account";
import { buildContactDetailDescriptor, type ContactDetail } from "../contact-detail/entities/contact-detail";
import { buildLocationDescriptor, type Location } from "../location/entities/location";
import { buildOpportunityDescriptor, type Opportunity } from "../opportunity/entities/opportunity";
import { buildPersonDescriptor, type Person } from "../person/entities/person";
import { buildPipelineStageDescriptor, type PipelineStage } from "../pipeline-stage/entities/pipeline-stage";
import { buildPipelineDescriptor, type Pipeline } from "../pipeline/entities/pipeline";
import { CRM_ENTITY_KEYS, type CrmEntityKey, type CrmModuleConfig } from "./crm.config";

export type CrmDescriptor<T> = EntityDescriptor<T, Record<string, RelationshipDef>>;

export interface CrmDescriptors {
  account: CrmDescriptor<Account>;
  person: CrmDescriptor<Person>;
  location: CrmDescriptor<Location>;
  contactDetail: CrmDescriptor<ContactDetail>;
  pipeline: CrmDescriptor<Pipeline>;
  pipelineStage: CrmDescriptor<PipelineStage>;
  opportunity: CrmDescriptor<Opportunity>;
}

/** Each entity's own relationship keys: a configured link may not take one, nor `company`. */
const OWN_KEYS: Record<CrmEntityKey, string[]> = {
  account: ["contactDetail", "location"],
  person: ["account", "contactDetail", "location"],
  location: ["account", "person"],
  contactDetail: [],
  pipeline: ["pipelineStage"],
  pipelineStage: ["pipeline"],
  opportunity: ["account", "person", "pipelineStage"],
};

const FRAGMENT_PREFIX = "crm_";

function assertEntityKeys(section: string, value: object | undefined): void {
  for (const key of Object.keys(value ?? {}))
    if (!(CRM_ENTITY_KEYS as readonly string[]).includes(key))
      throw new Error(`nja-crm: unknown entity "${key}" in ${section}`);
}

function assertFragment(name: string, build: ((aliases: { opportunity: string }) => { params?: object }) | undefined) {
  if (!build) return;
  for (const param of Object.keys(build({ opportunity: "opportunity" }).params ?? {}))
    if (!param.startsWith(FRAGMENT_PREFIX))
      throw new Error(`nja-crm: opportunity.${name} parameter "${param}" must start with "${FRAGMENT_PREFIX}"`);
}

/** Throws `Error("nja-crm: …")` on the first configuration mistake. Builds nothing. */
function validateConfig(config: CrmModuleConfig): void {
  assertEntityKeys("relationships", config.relationships);
  assertEntityKeys("descriptions", config.descriptions);
  assertEntityKeys("decorators", config.decorators);

  for (const [entity, entries] of Object.entries(config.relationships ?? {}) as Array<
    [CrmEntityKey, NonNullable<CrmModuleConfig["relationships"]>[CrmEntityKey]]
  >) {
    const reserved = new Set([...OWN_KEYS[entity], "company"]);
    const seen = new Set<string>();
    for (const entry of entries ?? []) {
      if (reserved.has(entry.key)) throw new Error(`nja-crm: ${entity} relationship key "${entry.key}" is reserved`);
      if (seen.has(entry.key)) throw new Error(`nja-crm: ${entity} relationship key "${entry.key}" is duplicated`);
      seen.add(entry.key);
      if (entry.readOnly && entry.immutable)
        throw new Error(`nja-crm: ${entity} relationship "${entry.key}" cannot be both readOnly and immutable`);
    }
  }

  assertFragment("effectiveValue", config.opportunity?.effectiveValue);
  assertFragment("deleteWith", config.opportunity?.deleteWith);
}

const built = new WeakMap<CrmModuleConfig, CrmDescriptors>();

/** Validates the configuration, then builds the seven descriptors. Memoised per config object
 *  (a WeakMap): a second call with the same object returns the same descriptors. */
export function buildCrmDescriptors(config: CrmModuleConfig): CrmDescriptors {
  const cached = built.get(config);
  if (cached) return cached;

  validateConfig(config);

  const contactDetail = buildContactDetailDescriptor(config);
  const location = buildLocationDescriptor(config);
  const account = buildAccountDescriptor(config);
  const person = buildPersonDescriptor(config);
  const pipeline = buildPipelineDescriptor(config);
  const pipelineStage = buildPipelineStageDescriptor(config);
  const opportunity = buildOpportunityDescriptor(config);

  const descriptors: CrmDescriptors = {
    account,
    person,
    location,
    contactDetail,
    pipeline,
    pipelineStage,
    opportunity,
  };
  built.set(config, descriptors);
  return descriptors;
}
