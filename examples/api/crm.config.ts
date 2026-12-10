import { ModuleACL } from "@carlonicora/nestjs-neo4jsonapi";
import {
  buildCrmDescriptors,
  CRM_MODULE_IDS,
  CrmModule,
  type CrmBeforeDeleteGuard,
  type CrmModuleConfig,
} from "@carlonicora/nja-crm/api";
import { ConflictException, Injectable, Module, UseGuards } from "@nestjs/common";
import { projectMeta } from "src/features/project/entities/project.meta";
import { ProjectMemberGuard } from "src/features/project/guards/project-member.guard";
import { ProjectModule } from "src/features/project/project.module";
import { ProjectService } from "src/features/project/services/project.service";

/** Refuses to delete an account that still sponsors a project. */
@Injectable()
export class AccountProjectsDeleteGuard implements CrmBeforeDeleteGuard {
  constructor(private readonly projectService: ProjectService) {}

  async beforeDelete(params: { id: string }): Promise<void> {
    const count = await this.projectService.countByAccount({ accountId: params.id });
    if (count > 0) throw new ConflictException({ code: "ACCOUNT_HAS_PROJECTS", count });
  }
}

export const crmConfig: CrmModuleConfig = {
  relationships: {
    account: [
      {
        key: "mainProject",
        model: projectMeta,
        relationship: "MAIN_PROJECT",
        direction: "out",
        cardinality: "one",
        dtoKey: "mainproject",
        description: "The project this account is mostly involved in.",
        reverse: { name: "mainAccounts", description: "The accounts whose main project this is.", cardinality: "many" },
      },
      {
        key: "sponsoredProjects",
        model: projectMeta,
        relationship: "SPONSORS",
        direction: "out",
        cardinality: "many",
        readOnly: true,
        description: "The projects this account sponsors, with its share.",
        fields: [{ name: "share", type: "number", required: true }],
      },
    ],
    opportunity: [
      {
        key: "project",
        model: projectMeta,
        relationship: "FOR_PROJECT",
        direction: "out",
        cardinality: "one",
        required: true,
        immutable: true,
        description: "The project this opportunity would fund.",
      },
    ],
  },
  guards: { account: { beforeDelete: AccountProjectsDeleteGuard } },
  opportunity: {
    effectiveValue: ({ opportunity }) => ({
      cypher: `OPTIONAL MATCH (crm_project:Project)-[:FUNDED_BY]->(${opportunity})
               WHERE crm_project.status IN $crm_projectStatuses
               WITH ${opportunity}, sum(crm_project.budget) AS crm_budget
               WITH ${opportunity}, CASE WHEN crm_budget > 0 THEN crm_budget ELSE ${opportunity}.value END AS effective_value`,
      params: { crm_projectStatuses: ["approved", "running"] },
    }),
    deleteWith: ({ opportunity }) => ({
      cypher: `OPTIONAL MATCH (:Project)-[crm_funded:FUNDED_BY]->(${opportunity})
               DELETE crm_funded
               WITH DISTINCT ${opportunity}`,
    }),
  },
  descriptions: {
    account: {
      entity: "A company the organisation works with: a client, a supplier, or a sponsor of its projects.",
      fields: { name: "The account's trading name." },
      relationships: { contactDetail: "Email addresses, phone numbers and profiles of the account." },
    },
  },
  decorators: {
    account: {
      controller: [ModuleACL({ module: CRM_MODULE_IDS.Account })],
      routes: { delete: [UseGuards(ProjectMemberGuard)] },
    },
    opportunity: { controller: [ModuleACL({ module: CRM_MODULE_IDS.Opportunity })] },
  },
  imports: [ProjectModule],
};

// The RBAC map generator reads descriptors from the app's compiled features folder. The
// descriptors are memoised per configuration object, so these are the ones forRoot uses.
export const {
  account: accountDescriptor,
  person: personDescriptor,
  location: locationDescriptor,
  contactDetail: contactDetailDescriptor,
  pipeline: pipelineDescriptor,
  pipelineStage: pipelineStageDescriptor,
  opportunity: opportunityDescriptor,
} = buildCrmDescriptors(crmConfig);

@Module({ imports: [CrmModule.forRoot(crmConfig)] })
export class FeaturesModule {}
