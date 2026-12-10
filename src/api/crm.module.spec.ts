import "reflect-metadata";
import {
  AuditModule,
  EmbedderService,
  entityDescriptorRegistry,
  entityTenancyRegistry,
  GraphDescriptorRegistry,
  GraphModule,
  JsonApiService,
  JwtAuthGuard,
  Neo4jService,
  S3ClientKeyService,
  S3Module,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Global, Module, RequestMethod, Type } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CRM_MODULE_IDS } from "../shared/crm.module.ids";
import {
  ACCOUNT_DESCRIPTOR,
  CONTACT_DETAIL_DESCRIPTOR,
  CRM_CONFIG,
  type CrmEntityKey,
  type CrmModuleConfig,
  LOCATION_DESCRIPTOR,
  OPPORTUNITY_DESCRIPTOR,
  PERSON_DESCRIPTOR,
  PIPELINE_DESCRIPTOR,
  PIPELINE_STAGE_DESCRIPTOR,
} from "./config/crm.config";
import { CrmModule } from "./crm.module";
import { AccountRepository } from "./account/repositories/account.repository";
import { AccountService } from "./account/services/account.service";
import { ContactDetailRepository } from "./contact-detail/repositories/contact-detail.repository";
import { ContactDetailService } from "./contact-detail/services/contact-detail.service";
import { LocationRepository } from "./location/repositories/location.repository";
import { LocationService } from "./location/services/location.service";
import { OpportunityRepository } from "./opportunity/repositories/opportunity.repository";
import { OpportunityService } from "./opportunity/services/opportunity.service";
import { PersonRepository } from "./person/repositories/person.repository";
import { PersonService } from "./person/services/person.service";
import { PipelineRepository } from "./pipeline/repositories/pipeline.repository";
import { PipelineService } from "./pipeline/services/pipeline.service";
import { PipelineStageRepository } from "./pipeline-stage/repositories/pipeline-stage.repository";
import { PipelineStageService } from "./pipeline-stage/services/pipeline-stage.service";
import { CRM_ROUTES } from "./__tests__/crm-routes.spec.fixture";

const TYPES = ["accounts", "persons", "locations", "contact-details", "pipelines", "pipeline-stages", "opportunities"];
const LABELS = ["Account", "Person", "Location", "ContactDetail", "Pipeline", "PipelineStage", "Opportunity"];

const taxRateMeta = { type: "tax-rates", endpoint: "tax-rates", nodeName: "taxRate", labelName: "TaxRate" };
const taxExemptionMeta = {
  type: "tax-exemptions",
  endpoint: "tax-exemptions",
  nodeName: "taxExemption",
  labelName: "TaxExemption",
};
const pricedMeta = { type: "priced", endpoint: "priced", nodeName: "priced", labelName: "Priced" };

/** neural-erp's shape of configuration: the two tax links and the readOnly many link. */
const NEURAL: CrmModuleConfig = {
  relationships: {
    account: [
      {
        key: "taxRate",
        model: taxRateMeta,
        relationship: "DEFAULT_TAX",
        direction: "out",
        cardinality: "one",
        dtoKey: "taxrate",
      },
      {
        key: "taxExemption",
        model: taxExemptionMeta,
        relationship: "DEFAULT_EXEMPTION",
        direction: "out",
        cardinality: "one",
        dtoKey: "taxexemption",
      },
      {
        key: "supplierPricing",
        model: pricedMeta,
        relationship: "SUPPLIES",
        direction: "out",
        cardinality: "many",
        readOnly: true,
        fields: [{ name: "price", type: "number" }],
      },
    ],
  },
};
const EMPTY: CrmModuleConfig = {};

type Route = { path: string; method: RequestMethod; status?: number };

/** Handler name → route, read from the Nest metadata of one built controller. */
function routesOf(controller: Type<unknown>): Record<string, Route> {
  const routes: Record<string, Route> = {};
  for (const name of Object.getOwnPropertyNames(controller.prototype)) {
    if (name === "constructor") continue;
    const handler = (controller.prototype as Record<string, unknown>)[name];
    if (typeof handler !== "function" || !Reflect.hasMetadata("path", handler)) continue;
    const status = Reflect.getMetadata("__httpCode__", handler) as number | undefined;
    routes[name] = {
      path: Reflect.getMetadata("path", handler),
      method: Reflect.getMetadata("method", handler),
      ...(status !== undefined ? { status } : {}),
    };
  }
  return routes;
}

/** The fixture entity whose list route the controller declares. */
function entityOf(routes: Record<string, Route>): CrmEntityKey {
  const key = (Object.keys(CRM_ROUTES) as CrmEntityKey[]).find(
    (entity) => routes.findAll?.path === CRM_ROUTES[entity].findAll.path,
  );
  if (!key) throw new Error(`no fixture for ${JSON.stringify(routes.findAll)}`);
  return key;
}

const REPOSITORIES = [
  AccountRepository,
  PersonRepository,
  LocationRepository,
  ContactDetailRepository,
  PipelineRepository,
  PipelineStageRepository,
  OpportunityRepository,
];
const SERVICES = [
  AccountService,
  PersonService,
  LocationService,
  ContactDetailService,
  PipelineService,
  PipelineStageService,
  OpportunityService,
];
const DESCRIPTOR_TOKENS = [
  ACCOUNT_DESCRIPTOR,
  PERSON_DESCRIPTOR,
  LOCATION_DESCRIPTOR,
  CONTACT_DETAIL_DESCRIPTOR,
  PIPELINE_DESCRIPTOR,
  PIPELINE_STAGE_DESCRIPTOR,
  OPPORTUNITY_DESCRIPTOR,
];

describe("CrmModule.forRoot", () => {
  beforeEach(() => {
    for (const type of TYPES) entityDescriptorRegistry.unregister(type);
    for (const label of LABELS) entityTenancyRegistry.unregister(label);
  });

  it("declares the seven controllers", () => {
    expect(CrmModule.forRoot(NEURAL).controllers).toHaveLength(7);
  });

  it("keeps every route", () => {
    const controllers = CrmModule.forRoot(NEURAL).controllers as Type<unknown>[];
    const seen = new Set<CrmEntityKey>();
    for (const controller of controllers) {
      const routes = routesOf(controller);
      const entity = entityOf(routes);
      seen.add(entity);
      expect(routes, entity).toEqual(CRM_ROUTES[entity]);
    }
    expect(seen.size).toBe(7);
    expect(controllers.reduce((total, controller) => total + Object.keys(routesOf(controller)).length, 0)).toBe(66);
  });

  it("generates no to-one routes without configuration", () => {
    const controllers = CrmModule.forRoot(EMPTY).controllers as Type<unknown>[];
    const account = controllers.map(routesOf).find((routes) => entityOf(routes) === "account")!;
    expect(Object.keys(account)).toHaveLength(11);
    expect(Object.keys(account).filter((name) => name.includes("_"))).toEqual([]);
  });

  it("exports the seven services and nothing else", () => {
    const exports = CrmModule.forRoot(NEURAL).exports as unknown[];
    expect(exports).toHaveLength(SERVICES.length);
    for (const service of SERVICES) expect(exports).toContain(service);
    for (const hidden of [...REPOSITORIES, CRM_CONFIG, ...DESCRIPTOR_TOKENS]) expect(exports).not.toContain(hidden);
  });

  it("is global and takes the app's imports", () => {
    @Module({})
    class X {}
    const module = CrmModule.forRoot({ ...NEURAL, imports: [X] });
    expect(module.global).toBe(true);
    expect(module.imports).toContain(X);
  });

  it("refuses an unknown decorator route kind", () => {
    expect(() => CrmModule.forRoot({ decorators: { account: { routes: { nope: [] } } } } as any)).toThrow(
      'nja-crm: controller "account" has no "nope" route',
    );
  });

  it("refuses an unknown decorator entity", () => {
    expect(() => CrmModule.forRoot({ decorators: { nope: {} } } as any)).toThrow("nja-crm: ");
  });

  it("applies route decorators by kind", () => {
    const decorator = vi.fn(
      (_target: object, _key: string | symbol, _descriptor: TypedPropertyDescriptor<unknown>): void => undefined,
    );
    CrmModule.forRoot({ ...NEURAL, decorators: { account: { routes: { delete: [decorator] } } } });
    expect(decorator.mock.calls.map((call) => call[1])).toEqual(["delete"]);
  });

  it("boots", async () => {
    const graphRegistry = { register: vi.fn() };
    const dynamic = CrmModule.forRoot(NEURAL);

    const named = new Map<unknown, unknown>([
      // The repositories create their constraints and indexes on init.
      [
        Neo4jService,
        { read: vi.fn().mockResolvedValue({ records: [] }), writeOne: vi.fn().mockResolvedValue(undefined) },
      ],
      [JsonApiService, {}],
      [EmbedderService, {}],
      [S3ClientKeyService, {}],
      [GraphDescriptorRegistry, graphRegistry],
    ]);
    // Every other class a controller, repository, service or serialiser of the module injects.
    const provided = new Set<unknown>((dynamic.providers ?? []).filter((p) => typeof p === "function"));
    const classes = [...(dynamic.controllers ?? []), ...provided] as Type<unknown>[];
    for (const cls of classes)
      for (const dependency of (Reflect.getMetadata("design:paramtypes", cls) ?? []) as unknown[])
        if (
          typeof dependency === "function" &&
          ![Object, String, Number, Boolean, Array, Function].includes(dependency as any) &&
          !provided.has(dependency) &&
          !named.has(dependency)
        )
          // The serialisers read the api config in their constructor; @nestjs/config is not a dependency here.
          named.set(dependency, (dependency as Type<unknown>).name === "ConfigService" ? { get: () => ({}) } : {});

    const fakes = [...named].map(([provide, useValue]) => ({ provide: provide as Type<unknown>, useValue }));
    @Global()
    @Module({ providers: fakes, exports: fakes.map((fake) => fake.provide) })
    class FakesModule {}
    @Module({})
    class NoAudit {}
    @Module({})
    class NoGraph {}
    @Module({})
    class NoS3 {}

    const moduleRef = await Test.createTestingModule({ imports: [FakesModule, dynamic] })
      .overrideModule(AuditModule)
      .useModule(NoAudit)
      .overrideModule(GraphModule)
      .useModule(NoGraph)
      .overrideModule(S3Module)
      .useModule(NoS3)
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    await moduleRef.init();

    expect(moduleRef.get(AccountService, { strict: false })).toBeDefined();
    expect(graphRegistry.register).toHaveBeenCalledTimes(7);
    expect(graphRegistry.register.mock.calls.map(([entry]) => entry.moduleId).sort()).toEqual(
      Object.values(CRM_MODULE_IDS).sort(),
    );
    for (const [entry] of graphRegistry.register.mock.calls) expect(entry.service).toBeDefined();
    await moduleRef.close();
  });
});
