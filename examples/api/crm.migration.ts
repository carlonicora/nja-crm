import type { MigrationInterface } from "@carlonicora/nestjs-neo4jsonapi";
import { crmModuleSeedQueries } from "@carlonicora/nja-crm/seed";
import { CRM_FEATURE_ID } from "src/config/feature.ids";

export const migration: MigrationInterface[] = crmModuleSeedQueries({ featureId: CRM_FEATURE_ID });
