import type { DataMeta, EntityDescriptor, RelationshipDef } from "@carlonicora/nestjs-neo4jsonapi";
import type { DynamicModule, ForwardReference, Type } from "@nestjs/common";

export type CrmEntityKey =
  "account" | "person" | "location" | "contactDetail" | "pipeline" | "pipelineStage" | "opportunity";

/** The seven entity keys, in the order `buildCrmDescriptors` builds them. */
export const CRM_ENTITY_KEYS: readonly CrmEntityKey[] = [
  "contactDetail",
  "location",
  "account",
  "person",
  "pipeline",
  "pipelineStage",
  "opportunity",
];

/** One link from a CRM entity to an entity of the app. */
export interface CrmRelationshipConfig {
  /** Relationship key on the entity, e.g. "segment". */
  key: string;
  /** The linked entity's meta. */
  model: DataMeta;
  /** Neo4j edge type. */
  relationship: string;
  direction: "in" | "out";
  cardinality: "one" | "many";
  /** Default false. */
  required?: boolean;
  /** Set on create, never changed after. */
  immutable?: boolean;
  /** In the descriptor and readable; no DTO property, no route. */
  readOnly?: boolean;
  /** Wire key of the link in requests and responses, when it differs from `key`. */
  dtoKey?: string;
  description?: string;
  reverse?: { name: string; description: string; cardinality?: "one" | "many" };
  /** Edge fields, the library's list. */
  fields?: RelationshipDef["fields"];
}

export type CrmRouteKind = "create" | "readOne" | "list" | "update" | "delete";

export interface CrmControllerDecorators {
  controller?: ClassDecorator[];
  routes?: Partial<Record<CrmRouteKind, MethodDecorator[]>>;
}

/** Throws (any HttpException) to refuse the delete. It never writes. */
export interface CrmBeforeDeleteGuard {
  beforeDelete(params: { id: string }): Promise<void>;
}

/** Cypher the package splices into one of its own queries. `params` names must start with `crm_`. */
export interface CrmCypherFragment {
  cypher: string;
  params?: Record<string, unknown>;
}

/** The `chat` block of a CRM descriptor, as the library types it. */
export type CrmChatBlock = NonNullable<EntityDescriptor<unknown, Record<string, RelationshipDef>>["chat"]>;

export interface CrmEntityDescriptions {
  entity?: string;
  fields?: Record<string, string>;
  relationships?: Record<string, string>;
  /** By relationship key: the description of the package link's `reverse` (the link seen from the
   *  linked entity). Only Person `account` has one. */
  reverses?: Record<string, string>;
  /** Replaces the package's one-line chat summary of a record of this entity. */
  chat?: Pick<CrmChatBlock, "summary">;
}

export interface CrmModuleConfig {
  relationships?: Partial<Record<CrmEntityKey, CrmRelationshipConfig[]>>;
  guards?: { account?: { beforeDelete?: Type<CrmBeforeDeleteGuard> } };
  opportunity?: {
    /** Clauses that run with `aliases.opportunity` bound and must end by binding the variable
     *  `effective_value` (one value per opportunity) while still carrying `aliases.opportunity`. */
    effectiveValue?: (aliases: { opportunity: string }) => CrmCypherFragment;
    /** Clauses that run with `aliases.opportunity` bound, inside the opportunity's delete query,
     *  before the opportunity is deleted. They must still carry `aliases.opportunity` at the end. */
    deleteWith?: (aliases: { opportunity: string }) => CrmCypherFragment;
  };
  descriptions?: Partial<Record<CrmEntityKey, CrmEntityDescriptions>>;
  decorators?: Partial<Record<CrmEntityKey, CrmControllerDecorators>>;
  imports?: Array<Type<unknown> | DynamicModule | ForwardReference>;
}

export const CRM_CONFIG = Symbol("CRM_CONFIG");
export const CRM_BEFORE_DELETE_ACCOUNT = Symbol("CRM_BEFORE_DELETE_ACCOUNT");
export const ACCOUNT_DESCRIPTOR = Symbol("ACCOUNT_DESCRIPTOR");
export const PERSON_DESCRIPTOR = Symbol("PERSON_DESCRIPTOR");
export const LOCATION_DESCRIPTOR = Symbol("LOCATION_DESCRIPTOR");
export const CONTACT_DETAIL_DESCRIPTOR = Symbol("CONTACT_DETAIL_DESCRIPTOR");
export const PIPELINE_DESCRIPTOR = Symbol("PIPELINE_DESCRIPTOR");
export const PIPELINE_STAGE_DESCRIPTOR = Symbol("PIPELINE_STAGE_DESCRIPTOR");
export const OPPORTUNITY_DESCRIPTOR = Symbol("OPPORTUNITY_DESCRIPTOR");
