import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { configuredRelationships, describe } from "../../common/descriptor.helpers";
import { configuredChat } from "../../config/crm.texts";
import type { CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { Account } from "../../account/entities/account";
import { Person } from "../../person/entities/person";
import { accountMeta } from "../../account/entities/account.meta";
import { personMeta } from "../../person/entities/person.meta";
import { locationMeta } from "./location.meta";

/**
 * Location Entity Type
 */
export type Location = Entity & {
  address: string;
  description?: string;
  geolocation?: string;
  is_primary?: boolean;
  street_number?: string;
  street?: string;
  city?: string;
  province?: string;
  region?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
  company: Company;
  account?: Account;
  person?: Person;
  /** Configured relationships, by key. */
  [relationshipKey: string]: unknown;
};

/**
 * Location Entity Descriptor
 *
 * Single source of truth for the Location entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 * Built from the app's configuration: the fixed links, then the configured ones.
 */
export function buildLocationDescriptor(config: CrmModuleConfig): CrmDescriptor<Location> {
  const text = describe(config, "location");

  return defineEntity<Location>()({
    ...locationMeta,

    description: text.entity(
      "A physical location (address with optional geocoordinates) attached to an account or person.",
    ),

    chat: configuredChat(config, "location", {
      summary: (data) => data.address ?? data.city ?? data.id,
      textSearchFields: ["address", "city", "street", "country"],
    }),

    fields: {
      address: {
        type: "string",
        required: true,
        description: text.field("address", "Full formatted address string for this location."),
      },
      description: {
        type: "string",
        description: text.field("description", "Free-form notes describing the location or its purpose."),
      },
      geolocation: {
        type: "string",
        description: text.field("geolocation", "GPS coordinates of the location (latitude,longitude)."),
      },
      is_primary: {
        type: "boolean",
        description: text.field(
          "is_primary",
          "Indicates whether this is the primary location for the parent account or person.",
        ),
      },
      street_number: {
        type: "string",
        description: text.field("street_number", "Street number component of the address."),
      },
      street: { type: "string", description: text.field("street", "Street name component of the address.") },
      city: { type: "string", description: text.field("city", "City of the location.") },
      province: { type: "string", description: text.field("province", "Province or state of the location.") },
      region: { type: "string", description: text.field("region", "Region of the location.") },
      postcode: { type: "string", description: text.field("postcode", "Postal code of the location.") },
      country: { type: "string", description: text.field("country", "Country of the location.") },
      country_code: {
        type: "string",
        description: text.field("country_code", "ISO country code of the location (e.g., IT, US, GB)."),
      },
    },

    relationships: {
      account: {
        description: text.relationship("account", "The account this location belongs to."),
        model: accountMeta,
        direction: "out",
        relationship: "MANAGED_BY",
        cardinality: "one",
        required: false,
        dtoKey: "account",
      },
      person: {
        description: text.relationship("person", "The person associated with this location."),
        model: personMeta,
        direction: "in",
        relationship: "CONTACT_AT_LOCATION",
        cardinality: "one",
        required: false,
        dtoKey: "person",
      },
      ...configuredRelationships(config.relationships?.location, config.descriptions?.location),
    },
  });
}
