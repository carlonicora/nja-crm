import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { configuredRelationships, describe } from "../../common/descriptor.helpers";
import { configuredChat } from "../../config/crm.texts";
import type { CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { contactDetailMeta } from "./contact-detail.meta";

/**
 * ContactDetail Entity Type
 */
export type ContactDetail = Entity & {
  value: string;
  contactDetailType: string[];
  label?: string;
  isPrimary?: boolean;
  company: Company;
  /** Configured relationships, by key. */
  [relationshipKey: string]: unknown;
};

/**
 * ContactDetail Entity Descriptor
 *
 * Single source of truth for the ContactDetail entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 * Built from the app's configuration: the fields, then the configured links.
 */
export function buildContactDetailDescriptor(config: CrmModuleConfig): CrmDescriptor<ContactDetail> {
  const text = describe(config, "contactDetail");

  return defineEntity<ContactDetail>()({
    ...contactDetailMeta,

    description: text.entity("A contact channel (phone, email, or other) attached to an account or person."),

    chat: configuredChat(config, "contactDetail", {
      summary: (data) => data.label ?? data.value ?? data.id,
      textSearchFields: ["value", "label"],
    }),

    fields: {
      value: {
        type: "string",
        required: true,
        description: text.field("value", "The contact value, such as a phone number or email address."),
      },
      contactDetailType: {
        type: "string[]",
        required: true,
        description: text.field("contactDetailType", "Type(s) of contact channel (e.g., phone, email, mobile, fax)."),
      },
      label: {
        type: "string",
        description: text.field(
          "label",
          "Optional human-readable label for this contact detail (e.g., 'Work', 'Home').",
        ),
      },
      isPrimary: {
        type: "boolean",
        description: text.field(
          "isPrimary",
          "Indicates whether this is the primary contact detail for the parent account or person.",
        ),
      },
    },

    relationships: {
      ...configuredRelationships(config.relationships?.contactDetail, config.descriptions?.contactDetail),
    },
  });
}
