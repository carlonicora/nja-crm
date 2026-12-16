import { Company, defineEntity, Entity, S3Service } from "@carlonicora/nestjs-neo4jsonapi";
import { configuredRelationships, describe } from "../../common/descriptor.helpers";
import { configuredChat } from "../../config/crm.texts";
import type { CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { ContactDetail } from "../../contact-detail/entities/contact-detail";
import { contactDetailMeta } from "../../contact-detail/entities/contact-detail.meta";
import { Location } from "../../location/entities/location";
import { locationMeta } from "../../location/entities/location.meta";
import { accountMeta } from "./account.meta";

/**
 * Account Entity Type
 */
export type Account = Entity & {
  name: string;
  description?: string;
  website?: string;
  legal_address?: string;
  street_number?: string;
  street?: string;
  city?: string;
  province?: string;
  region?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
  image?: string;
  account_types?: string[];
  status?: string;
  industry?: string;
  default_payment_terms?: number;
  base_currency?: string;
  company: Company;
  contactDetail?: ContactDetail[];
  location?: Location[];
  /** Configured relationships, by key. */
  [relationshipKey: string]: unknown;
};

/**
 * Account Entity Descriptor
 *
 * Single source of truth for the Account entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 * Built from the app's configuration: the fixed contact details and locations, then the
 * configured links.
 */
export function buildAccountDescriptor(config: CrmModuleConfig): CrmDescriptor<Account> {
  const text = describe(config, "account");

  return defineEntity<Account>()({
    ...accountMeta,

    injectServices: [S3Service],

    description: text.entity(
      "A company or organisation this business deals with: a client, a supplier or a partner. Accounts own contact people and physical locations.",
    ),

    chat: configuredChat(config, "account", {
      summary: (data) => data.name ?? data.id,
      textSearchFields: ["name"],
    }),

    fields: {
      name: {
        type: "string",
        required: true,
        description: text.field("name", "Display name of the account (company or organisation name)."),
      },
      description: {
        type: "string",
        description: text.field(
          "description",
          "Free-form notes describing the account or its relationship with the business.",
        ),
      },
      website: { type: "string", description: text.field("website", "Primary website URL for the account.") },
      legal_address: { type: "string", description: text.field("legal_address") },
      street_number: { type: "string", description: text.field("street_number") },
      street: { type: "string", description: text.field("street") },
      city: { type: "string", description: text.field("city", "City of the account's primary address.") },
      province: { type: "string", description: text.field("province") },
      region: { type: "string", description: text.field("region") },
      postcode: { type: "string", description: text.field("postcode") },
      country: { type: "string", description: text.field("country", "Country of the account's primary address.") },
      country_code: { type: "string", description: text.field("country_code") },
      image: {
        type: "string",
        description: text.field("image"),
        transform: async (data, services) => {
          if (!data.image) return undefined;
          if (data.image.startsWith("~")) return data.image.substring(1);
          return await services.S3Service.generateSignedUrl({ key: data.image, isPublic: true });
        },
      },
      account_types: {
        type: "string[]",
        description: text.field(
          "account_types",
          "Roles this account plays for the business (e.g., customer, supplier, partner, lead). An account can have multiple roles.",
        ),
      },
      status: {
        type: "string",
        description: text.field(
          "status",
          "Lifecycle status of the account: lead, qualified_lead, prospect, opportunity, negotiation, pending_contract, onboarding, client, inactive, at_risk, in_churn, lost, churned, disqualified or blacklisted.",
        ),
      },
      industry: {
        type: "string",
        description: text.field("industry", "Industry sector the account operates in."),
      },
      default_payment_terms: { type: "number", description: text.field("default_payment_terms") },
      base_currency: {
        type: "string",
        description: text.field("base_currency", "ISO currency code used by default for this account's transactions."),
      },
    },

    computed: {},

    /**
     * Links written by their own path, never by a full update (PUT): contactdetails by
     * `AccountService.addContactDetail` (POST accounts/:id/contact-details/:id); locations by the location's own
     * `account` link.
     * A PUT replaces every relationship it is allowed to write and treats one missing from the body as
     * empty, so without `immutable` a PUT carrying only attributes deleted them.
     * `immutable` still lets create, addToRelationship / removeFromRelationship and findByRelated work;
     * `readOnly` would not.
     */
    relationships: {
      contactDetail: {
        model: contactDetailMeta,
        direction: "out",
        relationship: "HAS_CONTACT_DETAIL",
        cardinality: "many",
        required: false,
        dtoKey: "contactdetails",
        description: text.relationship("contactDetail"),
        immutable: true,
      },
      location: {
        model: locationMeta,
        direction: "in",
        relationship: "MANAGED_BY",
        cardinality: "many",
        required: false,
        dtoKey: "locations",
        description: text.relationship("location"),
        immutable: true,
      },
      ...configuredRelationships(config.relationships?.account, config.descriptions?.account),
    },
  });
}
