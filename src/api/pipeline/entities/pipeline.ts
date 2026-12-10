import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { configuredRelationships, describe } from "../../common/descriptor.helpers";
import { configuredChat } from "../../config/crm.texts";
import type { CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import type { PipelineStage } from "../../pipeline-stage/entities/pipeline-stage";
import { pipelineStageMeta } from "../../pipeline-stage/entities/pipeline-stage.meta";
import { pipelineMeta } from "./pipeline.meta";

/**
 * Pipeline Entity Type
 */
export type Pipeline = Entity & {
  name: string;
  currency?: string;
  company: Company;
  pipelineStage?: PipelineStage[];
  /** Configured relationships, by key. */
  [relationshipKey: string]: unknown;
};

/**
 * Pipeline Entity Descriptor
 *
 * Single source of truth for the Pipeline entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 * Built from the app's configuration: the fixed stages, then the configured links.
 */
export function buildPipelineDescriptor(config: CrmModuleConfig): CrmDescriptor<Pipeline> {
  const text = describe(config, "pipeline");

  return defineEntity<Pipeline>()({
    ...pipelineMeta,

    description: text.entity("A sales pipeline (funnel) that groups stages through which opportunities progress."),

    chat: configuredChat(config, "pipeline", {
      summary: (data) => data.name ?? data.id,
      textSearchFields: ["name"],
    }),

    fields: {
      name: {
        type: "string",
        required: true,
        description: text.field("name", "Name of the pipeline (e.g., 'New Business', 'Renewals')."),
      },
      currency: {
        type: "string",
        description: text.field("currency", "ISO currency code used by default for opportunities in this pipeline."),
      },
    },

    relationships: {
      pipelineStage: {
        description: text.relationship("pipelineStage", "Stages that belong to this pipeline (many)."),
        model: pipelineStageMeta,
        direction: "in",
        relationship: "IN_PIPELINE",
        cardinality: "many",
        required: false,
        dtoKey: "pipelinestages",
        // The stage owns this link: it is written when a PipelineStage is created or updated. The web
        // pipeline model never sends `pipelinestages`, and a full update (PUT) treats a missing
        // relationship as empty, so without `immutable` every pipeline edit detached its stages.
        immutable: true,
      },
      ...configuredRelationships(config.relationships?.pipeline, config.descriptions?.pipeline),
    },
  }) as CrmDescriptor<Pipeline>;
}
