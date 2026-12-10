import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { configuredRelationships, describe } from "../../common/descriptor.helpers";
import { configuredChat } from "../../config/crm.texts";
import type { CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import type { Pipeline } from "../../pipeline/entities/pipeline";
import { pipelineMeta } from "../../pipeline/entities/pipeline.meta";
import { pipelineStageMeta } from "./pipeline-stage.meta";

/**
 * PipelineStage Entity Type
 */
export type PipelineStage = Entity & {
  name: string;
  percentage: number;
  is_won?: boolean;
  is_lost?: boolean;
  is_quoted?: boolean;
  color?: string;
  company: Company;
  pipeline: Pipeline;
  /** Configured relationships, by key. */
  [relationshipKey: string]: unknown;
};

/**
 * PipelineStage Entity Descriptor
 *
 * Single source of truth for the PipelineStage entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 * Built from the app's configuration: the fixed pipeline link, then the configured links.
 */
export function buildPipelineStageDescriptor(config: CrmModuleConfig): CrmDescriptor<PipelineStage> {
  const text = describe(config, "pipelineStage");

  return defineEntity<PipelineStage>()({
    ...pipelineStageMeta,

    description: text.entity("A stage within a sales pipeline representing a step in the opportunity lifecycle."),

    chat: configuredChat(config, "pipelineStage", {
      summary: (data) => data.name ?? data.id,
      textSearchFields: ["name"],
    }),

    fields: {
      name: {
        type: "string",
        required: true,
        description: text.field("name", "Display name of the pipeline stage (e.g., 'Qualification', 'Proposal Sent')."),
      },
      percentage: {
        type: "number",
        required: true,
        description: text.field("percentage", "Win-probability percentage associated with this stage (0–100)."),
      },
      is_won: {
        type: "boolean",
        description: text.field("is_won", "Indicates that reaching this stage means the opportunity is won."),
      },
      is_lost: {
        type: "boolean",
        description: text.field("is_lost", "Indicates that reaching this stage means the opportunity is lost."),
      },
      is_quoted: {
        type: "boolean",
        description: text.field("is_quoted", "Indicates that a proposal has been sent at this stage."),
      },
      color: {
        type: "string",
        description: text.field("color", "Hex or named colour used to visually represent this stage in the UI."),
      },
    },

    relationships: {
      pipeline: {
        description: text.relationship("pipeline", "The pipeline this stage belongs to."),
        model: pipelineMeta,
        direction: "out",
        relationship: "IN_PIPELINE",
        cardinality: "one",
        dtoKey: "pipeline",
      },
      ...configuredRelationships(config.relationships?.pipelineStage, config.descriptions?.pipelineStage),
    },
  }) as CrmDescriptor<PipelineStage>;
}
