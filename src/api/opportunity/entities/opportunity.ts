import { Company, defineEntity, Entity } from "@carlonicora/nestjs-neo4jsonapi";
import type { Account } from "../../account/entities/account";
import { accountMeta } from "../../account/entities/account.meta";
import { configuredRelationships, describe } from "../../common/descriptor.helpers";
import { configuredChat } from "../../config/crm.texts";
import type { CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import type { Person } from "../../person/entities/person";
import { personMeta } from "../../person/entities/person.meta";
import type { PipelineStage } from "../../pipeline-stage/entities/pipeline-stage";
import { pipelineStageMeta } from "../../pipeline-stage/entities/pipeline-stage.meta";
import { opportunityMeta } from "./opportunity.meta";

/**
 * Opportunity Entity Type
 */
export type Opportunity = Entity & {
  name: string;
  value?: number;
  /** Pipeline reads only: the app's value for the board (a virtual field). */
  effective_value?: number | null;
  expected_close_date?: string;
  closed_date?: string;
  source?: string;
  notes?: string;
  company: Company;
  account: Account;
  person: Person[];
  pipelineStage: PipelineStage;
  /** Configured relationships, by key. */
  [relationshipKey: string]: unknown;
};

/**
 * Opportunity Entity Descriptor
 *
 * Single source of truth for the Opportunity entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 * Built from the app's configuration: the fixed account, persons and stage links, then the
 * configured links.
 */
export function buildOpportunityDescriptor(config: CrmModuleConfig): CrmDescriptor<Opportunity> {
  const text = describe(config, "opportunity");

  return defineEntity<Opportunity>()({
    ...opportunityMeta,

    description: text.entity("A sales opportunity for an account, tracked through a pipeline."),

    chat: configuredChat(config, "opportunity", {
      summary: (data) => data.name ?? data.id,
      textSearchFields: ["name"],
    }),

    fields: {
      name: { type: "string", required: true, description: text.field("name", "Name or title of the opportunity.") },
      value: {
        type: "number",
        description: text.field("value", "Estimated monetary value of the opportunity in the account's currency."),
      },
      expected_close_date: {
        type: "date",
        description: text.field(
          "expected_close_date",
          "Target date by which the opportunity is expected to be won or lost.",
        ),
      },
      closed_date: {
        type: "date",
        description: text.field("closed_date", "Actual date the opportunity was closed (won or lost)."),
      },
      source: {
        type: "string",
        description: text.field("source", "Lead source of the opportunity (e.g., website, referral, trade show)."),
      },
      notes: { type: "string", description: text.field("notes", "Free-form notes about the opportunity.") },
    },

    // A virtual field, not a stored field nor a computed one: it is never on the node (a stored
    // field would make it writable and filterable), and a computed entry reaches the payload only
    // as meta, while the board reads it as an attribute.
    virtualFields: {
      // Cypher-projected scalar set only by OpportunityRepository.findManyByPipeline, from the
      // app's `opportunity.effectiveValue` clauses.
      // Returns:
      //   undefined → projection absent (any non-pipeline endpoint) → attribute omitted
      //   null      → projection was NULL (the app has no value)    → attribute present as null
      //   number    → unwrapped scalar, as the app's clauses computed it
      effective_value: {
        description: text.field(
          "effective_value",
          "Pipeline-only: a value supplied by the app for the board. Absent on non-pipeline reads; null when the app has none.",
        ),
        compute: (p) => {
          if (!p.record?.has?.("effective_value")) return undefined;
          const v = p.record.get("effective_value");
          if (v === null || v === undefined) return null;
          return typeof v === "object" && v !== null && "toNumber" in v
            ? (v as { toNumber: () => number }).toNumber()
            : Number(v);
        },
      },
    },

    relationships: {
      account: {
        description: text.relationship("account", "The account this opportunity is associated with."),
        model: accountMeta,
        direction: "out",
        relationship: "FOR",
        cardinality: "one",
        dtoKey: "account",
      },
      person: {
        description: text.relationship(
          "person",
          "Contact persons linked to this opportunity (many), with an optional primary flag on the relationship.",
        ),
        model: personMeta,
        direction: "out",
        relationship: "HAS_CONTACT",
        cardinality: "many",
        dtoKey: "persons",
        fields: [{ name: "is_primary", type: "boolean", required: false }],
      },
      pipelineStage: {
        description: text.relationship("pipelineStage", "The current pipeline stage this opportunity is in."),
        model: pipelineStageMeta,
        direction: "out",
        relationship: "IN_STAGE",
        cardinality: "one",
        dtoKey: "pipelinestage",
        fields: [{ name: "position", type: "number", required: false }],
      },
      ...configuredRelationships(config.relationships?.opportunity, config.descriptions?.opportunity),
    },
  }) as CrmDescriptor<Opportunity>;
}
