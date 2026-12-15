import { vi, describe, it, expect } from "vitest";
import type { ClsService } from "nestjs-cls";
import type {
  AuditService,
  DataModelInterface,
  EmbedderService,
  JsonApiService,
  Neo4jService,
  SecurityService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { HttpException, HttpStatus, NotFoundException } from "@nestjs/common";
import type { CrmModuleConfig } from "../config/crm.config";
import { buildCrmDescriptors } from "../config/crm.descriptors";
import { ContactDetailRepository } from "../contact-detail/repositories/contact-detail.repository";
import { LocationRepository } from "../location/repositories/location.repository";
import { PersonRepository } from "../person/repositories/person.repository";
import { PipelineRepository } from "../pipeline/repositories/pipeline.repository";
import { PipelineStageRepository } from "../pipeline-stage/repositories/pipeline-stage.repository";
import { OpportunityRepository } from "../opportunity/repositories/opportunity.repository";
import { AccountRepository } from "../account/repositories/account.repository";
import { AccountService } from "../account/services/account.service";
import { ContactDetailService } from "../contact-detail/services/contact-detail.service";
import { LocationService } from "../location/services/location.service";
import { OpportunityService } from "../opportunity/services/opportunity.service";
import { PersonService } from "../person/services/person.service";
import { PipelineService } from "../pipeline/services/pipeline.service";
import { PipelineStageService } from "../pipeline-stage/services/pipeline-stage.service";
import { CrmRepository } from "./to-one.repository";
import { CrmService } from "./to-one.service";

const link = {
  key: "owner",
  model: { type: "widgets", endpoint: "widgets", nodeName: "widget", labelName: "Widget" },
  relationship: "OWNED_BY",
  direction: "out" as const,
  cardinality: "one" as const,
  dtoKey: "widget",
};

const config: CrmModuleConfig = {
  relationships: {
    account: [link],
    contactDetail: [link],
    location: [link],
    person: [link],
    pipeline: [link],
    pipelineStage: [link],
    opportunity: [link],
  },
};

function neo4j() {
  return {
    initQuery: vi.fn().mockReturnValue({ query: "", queryParams: {} }),
    writeOne: vi.fn(),
  } as unknown as Neo4jService & { writeOne: ReturnType<typeof vi.fn> };
}

const security = {
  recordAccess: ({ label }: { label: string }) => `/*rbac:${label}*/ true`,
  recordAccessApplies: () => false,
} as unknown as SecurityService;
const cls = { get: vi.fn() } as unknown as ClsService;
const embedder = {} as EmbedderService;

describe("removeToOneRelationship deletes only the edge to the linked id in the URL", () => {
  const descriptors = buildCrmDescriptors(config);
  const cases = [
    ["account", (n: Neo4jService) => new AccountRepository(n, security, cls, descriptors.account, config, embedder)],
    [
      "contact detail",
      (n: Neo4jService) => new ContactDetailRepository(n, security, cls, descriptors.contactDetail, config),
    ],
    ["location", (n: Neo4jService) => new LocationRepository(n, security, cls, descriptors.location, config)],
    ["person", (n: Neo4jService) => new PersonRepository(n, security, cls, descriptors.person, config, embedder)],
    ["pipeline", (n: Neo4jService) => new PipelineRepository(n, security, cls, descriptors.pipeline, config)],
    ["opportunity", (n: Neo4jService) => new OpportunityRepository(n, security, cls, descriptors.opportunity, config)],
    [
      "pipeline stage",
      (n: Neo4jService) => new PipelineStageRepository(n, security, cls, descriptors.pipelineStage, config),
    ],
  ] as const;

  it.each(cases)("%s binds $linkedId and matches the linked node by it", async (_name, build) => {
    const n = neo4j();
    await build(n).removeToOneRelationship({ id: "src-1", key: "owner", linkedId: "w-1" });

    expect(n.writeOne).toHaveBeenCalledTimes(1);
    const query = n.writeOne.mock.calls[0][0] as { query: string; queryParams: Record<string, unknown> };
    expect(query.query).toContain("-[r:OWNED_BY]->(:Widget {id: $linkedId})");
    expect(query.query).toContain("DELETE r");
    expect(query.queryParams.searchValue).toBe("src-1");
    expect(query.queryParams.linkedId).toBe("w-1");
  });

  it.each(cases)("%s scopes the source to the caller's company before the edge is deleted", async (_name, build) => {
    const n = neo4j();
    const repository = build(n);
    await repository.removeToOneRelationship({ id: "src-1", key: "owner", linkedId: "w-1" });

    const query = n.writeOne.mock.calls[0][0] as { query: string };
    const scoped = (
      repository as unknown as { buildDefaultMatch(p: { searchField: string }): string }
    ).buildDefaultMatch({ searchField: "id" });
    expect(query.query).toContain(scoped);
    expect(query.query.indexOf(scoped)).toBeLessThan(query.query.indexOf("DELETE r"));
  });

  it.each(cases)(
    "%s refuses a key that is not one of its to-one relationships, and writes nothing",
    async (_name, build) => {
      const n = neo4j();
      await expect(build(n).removeToOneRelationship({ id: "src-1", key: "nope", linkedId: "w-1" })).rejects.toThrow(
        /"nope" is not a to-one relationship/,
      );
      expect(n.writeOne).not.toHaveBeenCalled();
    },
  );

  it.each(cases)("%s uses the one shared implementation", (_name, build) => {
    const repository = build(neo4j());
    expect(repository).toBeInstanceOf(CrmRepository);
    expect(Object.prototype.hasOwnProperty.call(Object.getPrototypeOf(repository), "removeToOneRelationship")).toBe(
      false,
    );
  });
});

describe("every CRM service forwards removeToOneRelationship through the one shared implementation", () => {
  const services = [
    AccountService,
    ContactDetailService,
    LocationService,
    OpportunityService,
    PersonService,
    PipelineService,
    PipelineStageService,
  ];

  it.each(services)("%o extends CrmService and does not redefine the method", (service) => {
    expect(service.prototype).toBeInstanceOf(CrmService);
    expect(Object.prototype.hasOwnProperty.call(service.prototype, "removeToOneRelationship")).toBe(false);
  });
});

describe("CrmService.removeToOneRelationship answers like the library's delete for the source record", () => {
  class WidgetHolderService extends CrmService<{ id: string }> {
    protected readonly descriptor = buildCrmDescriptors(config).account as unknown as CrmService<{
      id: string;
    }>["descriptor"];
  }

  function build(findById: ReturnType<typeof vi.fn>) {
    const repository = {
      findById,
      removeToOneRelationship: vi.fn().mockResolvedValue(undefined),
    };
    const audit = { logDelete: vi.fn(), logUpdate: vi.fn(), logCreate: vi.fn() };
    const service = new WidgetHolderService(
      {} as JsonApiService,
      repository as unknown as CrmRepository<{ id: string }>,
      cls,
      buildCrmDescriptors(config).account.model as unknown as DataModelInterface<{ id: string }>,
      audit as unknown as AuditService,
    );
    return { service, repository, audit };
  }

  it("answers 404 and writes nothing when the source record is missing", async () => {
    const { service, repository } = build(vi.fn().mockResolvedValue(null));
    await expect(
      service.removeToOneRelationship({ id: "missing", key: "owner", linkedId: "w-1" }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.findById).toHaveBeenCalledWith({ id: "missing" });
    expect(repository.removeToOneRelationship).not.toHaveBeenCalled();
  });

  it("passes on the repository's 403 for another company's record and writes nothing", async () => {
    const { service, repository } = build(
      vi.fn().mockRejectedValue(new HttpException("Forbidden", HttpStatus.FORBIDDEN)),
    );
    await expect(service.removeToOneRelationship({ id: "other", key: "owner", linkedId: "w-1" })).rejects.toMatchObject(
      {
        status: HttpStatus.FORBIDDEN,
      },
    );
    expect(repository.removeToOneRelationship).not.toHaveBeenCalled();
  });

  it("removes the edge once the source is visible; a linked id that is not linked is a no-op, as in the library", async () => {
    const { service, repository, audit } = build(vi.fn().mockResolvedValue({ id: "src-1" }));
    await expect(
      service.removeToOneRelationship({ id: "src-1", key: "owner", linkedId: "w-9" }),
    ).resolves.toBeUndefined();
    expect(repository.findById.mock.invocationCallOrder[0]).toBeLessThan(
      repository.removeToOneRelationship.mock.invocationCallOrder[0],
    );
    expect(repository.removeToOneRelationship).toHaveBeenCalledWith({ id: "src-1", key: "owner", linkedId: "w-9" });
    // The library's relationship add/remove (addToRelationshipFromDTO, removeFromRelationshipFromDTO) audit nothing.
    expect(audit.logDelete).not.toHaveBeenCalled();
    expect(audit.logUpdate).not.toHaveBeenCalled();
  });
});
