import { Company, defineEntity, Entity, S3Service } from "@carlonicora/nestjs-neo4jsonapi";
import { configuredRelationships, describe } from "../../common/descriptor.helpers";
import { configuredChat, configuredReverse } from "../../config/crm.texts";
import type { CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { Account } from "../../account/entities/account";
import { accountMeta } from "../../account/entities/account.meta";
import { ContactDetail } from "../../contact-detail/entities/contact-detail";
import { contactDetailMeta } from "../../contact-detail/entities/contact-detail.meta";
import { Location } from "../../location/entities/location";
import { locationMeta } from "../../location/entities/location.meta";
import { personMeta } from "./person.meta";

/**
 * Person Entity Type
 */
export type Person = Entity & {
  title?: string;
  first_name?: string;
  last_name?: string;
  image?: string;
  department?: string;
  company: Company;
  account: Account;
  contactDetail?: ContactDetail[];
  location?: Location[];
  /** Configured relationships, by key. */
  [relationshipKey: string]: unknown;
};

/**
 * Person Entity Descriptor
 *
 * Single source of truth for the Person entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 * Built from the app's configuration: the fixed links, then the configured ones.
 */
export function buildPersonDescriptor(config: CrmModuleConfig): CrmDescriptor<Person> {
  const text = describe(config, "person");

  return defineEntity<Person>()({
    ...personMeta,

    injectServices: [S3Service],

    description: text.entity("An individual contact who works for or represents an account."),

    chat: configuredChat(config, "person", {
      summary: (data) => {
        const full = [data.first_name, data.last_name].filter(Boolean).join(" ").trim();
        return full.length ? full : (data.id ?? "Person");
      },
      textSearchFields: ["first_name", "last_name"],
    }),

    fields: {
      title: {
        type: "string",
        description: text.field("title", "Honorific or job title (e.g., Mr, Dr, CEO, Purchasing Manager)."),
      },
      first_name: {
        type: "string",
        description: text.field("first_name", "Given name of the person."),
      },
      last_name: {
        type: "string",
        description: text.field("last_name", "Family name (surname) of the person."),
      },
      image: {
        type: "string",
        description: text.field("image"),
        // The image route (PATCH persons/:personId/image) owns this field: it is written on create and by
        // patchImage. The person editor never sends it on update, and a full update (PUT) sets a missing
        // field to null, so without `immutable` every person edit deleted the photo.
        immutable: true,
        transform: async (data, services) => {
          if (!data.image) return undefined;
          if (data.image.startsWith("~")) return data.image.substring(1);
          return await services.S3Service.generateSignedUrl({ key: data.image, isPublic: true });
        },
      },
      department: {
        type: "string",
        description: text.field(
          "department",
          "Department within the account's organisation where this person works (e.g., Purchasing, Operations).",
        ),
      },
    },

    relationships: {
      account: {
        model: accountMeta,
        direction: "out",
        relationship: "WORKS_FOR",
        cardinality: "one",
        dtoKey: "account",
        fields: [{ name: "role", type: "string", required: false }],
        description: text.relationship(
          "account",
          "The account (company or organisation) this person works for or represents.",
        ),
        reverse: {
          name: "persons",
          description: configuredReverse(
            config,
            "person",
            "account",
            "Individuals (contacts) associated with this account.",
          ),
        },
      },
      contactDetail: {
        model: contactDetailMeta,
        direction: "out",
        relationship: "HAS_CONTACT_DETAIL",
        cardinality: "many",
        required: false,
        dtoKey: "contactdetails",
        description: text.relationship("contactDetail"),
        // The add/remove contact-detail routes own this link. The person editor never sends
        // `contactdetails`, and a full update (PUT) treats a missing relationship as empty, so without
        // `immutable` every person edit detached its contact details.
        immutable: true,
      },
      location: {
        model: locationMeta,
        direction: "out",
        relationship: "CONTACT_AT_LOCATION",
        cardinality: "many",
        required: false,
        dtoKey: "locations",
        description: text.relationship("location"),
        // Set by the person create (the wizard passes the locations it creates) and by the location's own
        // `person` link (`location.ts:104-112`), which the location editor sends back. No person PUT or PATCH
        // DTO carries `locations`, and a full update (PUT) treats a missing relationship as empty, so without
        // `immutable` every person edit detached its locations.
        immutable: true,
      },
      ...configuredRelationships(config.relationships?.person, config.descriptions?.person),
    },
  });
}
