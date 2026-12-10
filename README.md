# @carlonicora/nja-crm

A CRM for apps built on `@carlonicora/nestjs-neo4jsonapi` and `@carlonicora/nextjs-jsonapi`: accounts, persons, locations, contact details, pipelines with their stages, and opportunities, with their API routes, pages, editors, a pipeline board and the texts of both halves. The app declares which of its own entities a CRM record links to, once on the API and once on the web, and adds its own tabs, form sections and detail fields to the CRM screens through configuration.

## 1. What the package is

### Requirements

| Requirement | Version or note |
|---|---|
| `@carlonicora/nestjs-neo4jsonapi` | 8.48.0 or later |
| `@carlonicora/nextjs-jsonapi` | 6.55.0 or later |
| Neo4j | the library already needs it. Accounts and persons store a name embedding, so the library's embedder must be configured |
| S3 | account and person images are read through the library's S3 module |

### Peer packages

The package has no `dependencies`. Every peer is optional: an app installs the peers of the half it uses, so the API image gets no React and the web image gets no NestJS.

<!-- options: peers -->

| Package | Range | Half |
|---|---|---|
| `@carlonicora/nestjs-neo4jsonapi` | `^8.48.0` | API |
| `@carlonicora/nextjs-jsonapi` | `^6.55.0` | Web |
| `@dnd-kit/core` | `^6.3.1` | Web |
| `@hookform/resolvers` | `^7.0.6` | Web |
| `@nestjs/common` | `^12.0.1` | API |
| `@nestjs/core` | `^12.0.1` | API |
| `@tanstack/react-table` | `>=8.0.0` | Web |
| `class-transformer` | `^0.5.1` | API |
| `class-validator` | `^0.15.1` | API |
| `date-fns` | `^4.4.0` | Web |
| `fastify` | `^5.12.8` | API |
| `lucide-react` | `^1.73.0` | Web |
| `nestjs-cls` | `^7.0.2` | API |
| `next` | `>=16.4.0` | Web |
| `next-intl` | `>=4.0.0` | Web |
| `react` | `>=19.3.0` | Web |
| `react-dom` | `>=19.3.0` | Web |
| `react-dropzone` | `^20.2.0` | Web |
| `react-hook-form` | `>=7.0.0` | Web |
| `reflect-metadata` | `^0.2.2` | API |
| `rxjs` | `^7.8.2` | API |
| `uuid` | `^14.0.3` | Web |
| `zod` | `^4.4.3` | Web |

### Entry points

| Import | Holds | Safe in server code |
|---|---|---|
| `@carlonicora/nja-crm/api` | `CrmModule`, the configuration types and tokens, `buildCrmDescriptors`, the seven metas, entity types, descriptor builders, repositories and services, the static DTO classes, the seed helper | API only |
| `@carlonicora/nja-crm/web/core` | `configureCrm`, the module factories, models, interfaces, inputs, field enums and services, `PipelineStageColors`, `sortPipelineStages`, the form helpers of configured links, the shared constants | Yes, also in the bootstrapper |
| `@carlonicora/nja-crm/web` | client components, contexts, hooks, `CrmModules`, `configureCrmUi` | No, it is a `"use client"` bundle |
| `@carlonicora/nja-crm/seed` | `crmModuleSeedQueries`, `CRM_MODULE_SEED_QUERY`, `CRM_MODULE_IDS`. It imports nothing from the libraries, so a migration file can load it | API side |
| `@carlonicora/nja-crm/messages/*` | the web message files `en.json` and `it.json` | Raw JSON |

The shared constants (`CRM_MODULE_IDS`, the seven endpoint names such as `ACCOUNT_ENDPOINT`, `AccountRoleOptions`, `AccountRole`, `AccountStatusOptions`, `AccountStatus`, `isAccountStatus`, `ContactDetailTypeOptions`, `ContactDetailType`, `OpportunitySourceOptions`, `OpportunitySource`) are exported from both `/api` and `/web/core`.

## 2. Adding it to the repository

### The submodule

```sh
git submodule add -b master https://github.com/carlonicora/nja-crm packages/nja-crm
```

The workspace already globs `packages/*`.

The package declares its development copies of the two libraries as version ranges, so it also builds on its own in its repository. Inside the monorepo those ranges link to the library submodules only when `pnpm-workspace.yaml` sets `linkWorkspacePackages: true` (pnpm 11 and later ignore `link-workspace-packages` in `.npmrc`). Without it pnpm installs a second copy of each library from npm, and the model registry and the module registry stop working.

### The dependency in each app

Add the package to `dependencies` of the API app and of the web app:

```json
{
  "dependencies": {
    "@carlonicora/nja-crm": "workspace:*"
  }
}
```

Then add every peer of that half from the table above that the app does not already declare, and run `pnpm install`. With `workspace:*` the app and the package resolve the same copy of each library.

### Files that list the libraries by name

| File | What to add |
|---|---|
| `.gitmodules` | written by `git submodule add` |
| `pnpm-workspace.yaml` | `linkWorkspacePackages: true` (see The submodule), and the package in the comment that names the published submodules |
| `turbo.json` | `@carlonicora/nja-crm#build` in the web app's build task, and an API build task that depends on it and on the API library's build: the RBAC generator reads the descriptors the package builds |
| The dependency drift check script | read the package's manifest, check the API app and the web app against its peers, and add the package to the production pin check |
| `Dockerfile` | copy and build `packages/nja-crm` wherever the stages copy and build the two libraries. The production stage removes it from the workspace and installs it from npm, like them |
| CI workflows that remove the submodules from the workspace so published versions install | add the package to the same `sed` edit |
| The library update check workflow and the dependency update scripts | a third entry, the same shape as the two libraries' |
| The API app's dev scripts | the restart watch on `../../packages/nja-crm/dist/api`, next to the API library's `dist` |
| The API app's `generate:rbac-paths` script | nothing, when the descriptors are exported from a file under the app's compiled features (see Permissions and the RBAC map) |
| The web app's stylesheet | the two `@source` lines in Styles (section 4) |
| The web app's translation check | the package's `messages` folder as a fallback messages folder, and its `src/web` as a scanned source folder |
| The web app's `i18n/request.ts` | the package's messages between the library's and the app's (see Texts) |

### The production version pin

Run `pnpm sync:versions`. It writes every publishable workspace package an app depends on, at its `package.json` version, into `versions.production.json`. That version must be on npm before a production image is built.

## 3. Wiring the API

### Import CrmModule.forRoot

Declare the configuration once, in a file under the app's features folder, and pass it to `CrmModule.forRoot`:

<!-- example: examples/api/crm.config.ts -->
```ts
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
```

`forRoot` validates the configuration, builds the seven descriptors, the request DTO classes and the seven controllers from it when it is called. Nothing is built at import time. The module is global: it exports the seven services, and only them, to the whole app. App code reads and writes CRM records through a service (`AccountService.findRecordById({ id })` returns the typed record, or `null`), never through a repository. On module init it registers each descriptor in the model registry and, with its service, in the graph registry.

### Configuration options

<!-- options: apiModule -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `relationships` | `Partial<Record<CrmEntityKey, CrmRelationshipConfig[]>>` | none | by entity (`account`, `person`, `location`, `contactDetail`, `pipeline`, `pipelineStage`, `opportunity`), the app entities a CRM record links to, one entry per link (next table) |
| `guards` | `{ account?: { beforeDelete?: Type<CrmBeforeDeleteGuard> } }` | none | a provider class whose `beforeDelete({ id })` runs before an account is deleted. It refuses the delete by throwing any `HttpException`, and never writes. Its own dependencies come from `imports` |
| `opportunity` | `{ effectiveValue?: (aliases) => CrmCypherFragment; deleteWith?: (aliases) => CrmCypherFragment }` | none | Cypher the package splices into its opportunity queries (see Opportunity fragments) |
| `descriptions` | `Partial<Record<CrmEntityKey, CrmEntityDescriptions>>` | the package's neutral texts | the descriptions the graph catalogue shows: `entity`; by name `fields` and `relationships`; by relationship key `reverses`, the text of a package link's reverse (Person `account`, "persons" seen from the account); and `chat.summary`, the one-line summary of a record in the assistant's results, replacing the package's |
| `decorators` | `Partial<Record<CrmEntityKey, CrmControllerDecorators>>` | none | guards and decorators the app attaches to each controller (see Guards and decorators) |
| `imports` | `Array<Type<unknown> \| DynamicModule \| ForwardReference>` | `[]` | modules the delete guard and the attached guards need |

Each entry of `relationships`:

<!-- options: apiRelationship -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `key` | `string` | required | relationship key on the entity: the JSON:API relationship name and the property name |
| `model` | `DataMeta` | required | the linked entity's meta |
| `relationship` | `string` | required | Neo4j edge type |
| `direction` | `"in" \| "out"` | required | `out` is `(crm record)-[:EDGE]->(linked entity)` |
| `cardinality` | `"one" \| "many"` | required | one linked entity, or a list |
| `required` | `boolean` | `false` | must be present in POST and PUT bodies. PATCH never requires it |
| `immutable` | `boolean` | `false` | set on create, never changed afterwards |
| `readOnly` | `boolean` | `false` | in the descriptor and readable, with no DTO property and no route. App code writes the edge |
| `dtoKey` | `string` | `key` | name of the relationship in request bodies and responses, when it differs from `key` |
| `description` | `string` | none | the link's description in the graph catalogue |
| `reverse` | `{ name: string; description: string; cardinality?: "one" \| "many" }` | none | the same link seen from the linked entity, for the graph catalogue |
| `fields` | `RelationshipFieldDef[]` | none | properties stored on the edge, the library's list; returned in the linked record's meta |

`forRoot` throws an `Error` that starts with `nja-crm:` when an entity key is unknown; when a relationship key repeats inside one entity, or equals `company` or one of the entity's own relationships (Account `contactDetail`, `location`; Person `account`, `contactDetail`, `location`; Location `account`, `person`; Pipeline `pipelineStage`; PipelineStage `pipeline`; Opportunity `account`, `person`, `pipelineStage`); when an entry is both `readOnly` and `immutable`; and when a fragment parameter name does not start with `crm_`.

### Routes

Every CRM route of the package carries `JwtAuthGuard`. On top of the fixed routes of each entity, each configured link with cardinality `one` that is not `readOnly` gets two routes on its entity's controller:

| Route | Kind | What it does |
|---|---|---|
| `POST <entity endpoint>/:<entity>Id/<linked endpoint>/:<linked nodeName>Id` | `update` | links the record to the linked entity. The body is `{ data: { type: <linked endpoint>, id } }` |
| `DELETE <entity endpoint>/:<entity>Id/<linked endpoint>/:<linked nodeName>Id` | `update` | removes the link, answers 204 |

A many link is written through the POST, PUT and PATCH bodies of the entity, under its `dtoKey`.

### Guards and decorators

<!-- options: apiDecorators -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `controller` | `ClassDecorator[]` | `[]` | applied to the controller class, so to all its routes |
| `routes` | `Partial<Record<CrmRouteKind, MethodDecorator[]>>` | `{}` | applied to every route of that kind: `list` (`findAll` and every `findBy…`), `readOne`, `create`, `update` (PUT, PATCH and every relationship add and remove route), `delete` |

A guard that needs providers from an app module goes in `imports`.

**Warning.** An app that starts the library with the permission gate on (`permissions: { enforce: true }`) must pass `ModuleACL({ module: CRM_MODULE_IDS.<Entity> })` in `decorators.<entity>.controller` for each of the seven entities. The boot audit refuses to start when a session-guarded write route has no section.

### Opportunity fragments

Both functions receive `{ opportunity }`, the Cypher variable the opportunity is bound to, and return `{ cypher, params? }`. Every parameter name must start with `crm_`.

| Function | Runs | Must end |
|---|---|---|
| `effectiveValue` | in the pipeline board's read (`GET pipelines/:id/opportunities`), with the opportunity bound | binding `effective_value`, one value per opportunity, while still carrying the opportunity variable. Without it nothing is projected and the board's opportunities carry no `effective_value`. It is a read-only attribute, never stored on the opportunity, and the assistant does not see it |
| `deleteWith` | inside the opportunity's delete query, before the opportunity is deleted | still carrying the opportunity variable. Use it to delete or detach app records that hang off the opportunity |

### Permissions and the RBAC map

`buildCrmDescriptors(config)` returns the seven descriptors and is memoised per configuration object: a second call with the same object returns the same descriptors, the ones `forRoot` uses. The library's `generate:rbac-paths` reads descriptors from the app's compiled features folder, so export the seven descriptors from a file under it, as the example above does, and the RBAC map covers the CRM routes with no second `--dir`.

### Module ids, seed migration and permissions

| Module | Id | Constant |
|---|---|---|
| Account | `75824d77-bc92-4eb5-990a-9e69bf9e7fee` | `CRM_MODULE_IDS.Account` |
| Contact detail | `45a3e4ec-c297-409b-a550-3b3c32a3361a` | `CRM_MODULE_IDS.ContactDetail` |
| Location | `da06ac3d-a93b-444b-9009-2cca7b7447be` | `CRM_MODULE_IDS.Location` |
| Opportunity | `bc2a7c15-d8dc-4647-b11d-dd2f36ad9ff9` | `CRM_MODULE_IDS.Opportunity` |
| Person | `206539fa-ed85-4e51-a3f0-1e9d2517a84e` | `CRM_MODULE_IDS.Person` |
| Pipeline | `7cab5f67-a624-4334-92f8-f131672b8a98` | `CRM_MODULE_IDS.Pipeline` |
| Pipeline stage | `fa38680e-6fb9-4013-9d92-0545d87a9760` | `CRM_MODULE_IDS.PipelineStage` |

Record the ids in the app's own module-id list, the enum or constant its permission file uses. An app that already has CRM module nodes with these ids needs no migration.

A new app saves this as a new file in its `neo4j.migrations` folder (`<yyyymmdd>_<nnn>.ts`). It creates the seven Module nodes with full create, read, update and delete permissions, under the Feature id passed (`IN_FEATURE`):

<!-- example: examples/api/crm.migration.ts -->
```ts
import type { MigrationInterface } from "@carlonicora/nestjs-neo4jsonapi";
import { crmModuleSeedQueries } from "@carlonicora/nja-crm/seed";
import { CRM_FEATURE_ID } from "src/config/feature.ids";

export const migration: MigrationInterface[] = crmModuleSeedQueries({ featureId: CRM_FEATURE_ID });
```

Grants stay in the app's permission file.

## 4. Wiring the web app

### Register the modules

<!-- example: examples/web/crm.modules.ts -->
```ts
import {
  AccountModule,
  ContactDetailModule,
  LocationModule,
  OpportunityModule,
  PersonModule,
  PipelineModule,
  PipelineStageModule,
} from "@carlonicora/nja-crm/web/core";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { HandCoinsIcon } from "lucide-react";
import { moduleFactory } from "@/config/moduleFactory";

const CRM_FEATURE_ID = "0c6d2b4e-5a1f-4f3e-9c8b-7d6e5f4a3b2c";

// Spread into the object your bootstrapper registers, under exactly these seven keys.
export const crmModules = {
  Account: AccountModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/accounts" }),
  ContactDetail: ContactDetailModule(moduleFactory, { feature: CRM_FEATURE_ID }),
  Location: LocationModule(moduleFactory, { feature: CRM_FEATURE_ID }),
  Opportunity: OpportunityModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/opportunities" }),
  Person: PersonModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/persons" }),
  Pipeline: PipelineModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/pipelines" }),
  PipelineStage: PipelineStageModule(moduleFactory, { feature: CRM_FEATURE_ID }),
};

// A second section on the account model, with its own name, page and icon, that also reads
// the linked projects in its lists.
export const appModules = {
  Sponsor: AccountModule(moduleFactory, {
    feature: CRM_FEATURE_ID,
    name: "sponsors",
    pageUrl: "/sponsors",
    icon: HandCoinsIcon,
    inclusions: {
      lists: {
        fields: [
          createJsonApiInclusion("accounts", [`name`, `image`, `status`]),
          createJsonApiInclusion("projects", [`name`]),
        ],
      },
    },
  }),
};
```

Spread `crmModules` (or write the seven entries) into the object the app registers with `ModuleRegistry` and `DataClassRegistry`. The keys must be `Account`, `ContactDetail`, `Location`, `Opportunity`, `Person`, `Pipeline` and `PipelineStage`: the package reads its modules by these names through `CrmModules`, which throws when one is missing. The module names are the endpoints: `accounts`, `contact-details`, `locations`, `opportunities`, `persons`, `pipelines`, `pipeline-stages`.

An app can mount a second section on the account model, as `Sponsor` above: call `AccountModule` again under another key with its own `name`, `pageUrl` and `icon`. It keeps the account module id, so the same grants apply.

Options of every module factory:

<!-- options: webModule -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `feature` | `string` | none | feature id the module belongs to |
| `pageUrl` | `string` | none | the module's page; set it only when the app has one |
| `name` | `string` | the endpoint | replaces the module's `name`, for a second module on the same model |
| `icon` | `ModuleWithPermissions["icon"]` | the package's icon | replaces the module's icon |
| `inclusions` | `Record<string, unknown>` | none | merged over the module's own inclusions; this is where the app adds the fields of its linked entities |

### Styles

The components style themselves with Tailwind classes, and Tailwind only generates the classes it finds in the files it scans. Add the package to the app's stylesheet next to the library's `@source` lines. The package publishes `dist` only, so production scans the compiled files:

```css
/* workspace submodule, in development */
@source "../../../../packages/nja-crm/src/web/**/*.{ts,tsx}";
/* npm package, in production */
@source "../../node_modules/@carlonicora/nja-crm/dist/web/**/*.{js,mjs}";
```

The paths are relative to the stylesheet; these two fit `apps/web/src/app/globals.css`.

### Configure the package

`configureCrm` is safe on the server. Call it where the app's other `configure…` calls live, in the file loaded both on the server and in the browser. The configuration is kept on `globalThis`, so the two builds of the package share it.

<!-- example: examples/web/crm.config.ts -->
```ts
import { configureCrm } from "@carlonicora/nja-crm/web/core";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";

configureCrm({
  feature: "0c6d2b4e-5a1f-4f3e-9c8b-7d6e5f4a3b2c",
  pageUrls: { account: "/accounts", person: "/persons", opportunity: "/opportunities", pipeline: "/pipelines" },
  currencies: {
    options: ["EUR", "GBP", "USD"],
    labels: { EUR: "Euro (€)", GBP: "British pound (£)", USD: "US dollar ($)" },
  },
  relationships: {
    account: [
      { key: "mainProject", module: () => Modules.Project, cardinality: "one", dtoKey: "mainproject" },
      {
        key: "sponsoredProjects",
        module: () => Modules.Project,
        cardinality: "many",
        readOnly: true,
        fields: ["share"],
      },
    ],
    opportunity: [
      {
        key: "project",
        module: () => Modules.Project,
        cardinality: "one",
        required: true,
        immutable: true,
      },
    ],
  },
});
```

<!-- options: webConfig -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `feature` | `string` | none | the CRM feature id, kept with the configuration; the screens check the feature each module factory was given (`feature` in the module options above) |
| `pageUrls` | `{ account?: string; person?: string; opportunity?: string; pipeline?: string }` | none | the CRM pages, kept with the configuration; links and the return after a delete use each module's `pageUrl` (module options above) |
| `currencies` | `{ options: readonly string[]; labels: Record<string, string> }` | required | the currencies the account, pipeline and opportunity forms offer, and their labels |
| `relationships` | `Partial<Record<CrmWebEntityKey, CrmWebRelationshipConfig[]>>` | none | the same links as on the API, by entity and by the same keys |

Each entry of `relationships`:

| Option | Type | Default | What it does |
|---|---|---|---|
| `key` | `string` | required | the relationship key, as on the API |
| `module` | `() => ModuleWithPermissions` | required | the linked module. A function, because `Modules.X` cannot be read before bootstrap |
| `cardinality` | `"one" \| "many"` | required | as on the API |
| `required` | `boolean` | `false` | as on the API |
| `immutable` | `boolean` | `false` | as on the API |
| `readOnly` | `boolean` | `false` | read, never sent |
| `dtoKey` | `string` | `key` | relationship name in request bodies and responses, as on the API |
| `fields` | `string[]` | none | edge field names read into the linked record's meta |

Each model reads a configured link with `record.related(key)` (one) or `record.relatedMany(key)` (many). Each model input takes `related: { [key]: id | ids | null }`; a `null` writes nothing, because a to-one link is cleared with `XService.removeRelated({ id, key, relatedId })`. `XService.addRelated` sets one.

In a form, the value of a configured link lives at `related.<key>`: `{ id, name }` or `null` for a `one` link, an array of those for a `many` link. `relatedFormSchema`, `relatedFormDefaults(entity, record)` and `relatedFormToInput(entity, values)` from `/web/core` give the schema entry, the default values and the model input.

Tabs, header actions, form sections, detail fields and the opportunity editor section are client code, so they are set apart with `configureCrmUi`, from a client file the app's layout renders once. Render `<CrmUiSetup />` once inside the app's client providers:

<!-- example: examples/web/CrmUiSetup.tsx -->
```tsx
"use client";

import {
  configureCrmUi,
  type CrmDetailSectionProps,
  type CrmFormSectionProps,
  type CrmOpportunityEditorSection,
} from "@carlonicora/nja-crm/web";
import type { AccountInterface, OpportunityInterface } from "@carlonicora/nja-crm/web/core";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { Button, FormInput, Link } from "@carlonicora/nextjs-jsonapi/components";
import { Modules, type ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { StarIcon } from "lucide-react";
import { useTranslations } from "next-intl";

type Project = ApiDataInterface & { name: string; budget?: number };

const formatCurrency = (cents: number, currency = "EUR", locale = "en"): string =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);

function FavouriteToggle({ moduleName }: { moduleName: string }) {
  return <StarIcon aria-label={moduleName} className="h-4 w-4" />;
}

function AccountReferenceSection({ form, fieldPrefix }: CrmFormSectionProps) {
  return <FormInput form={form} id={`${fieldPrefix ?? ""}reference`} name="Reference" />;
}

// Links to the account's main project through the app's Project module, never a literal path.
function MainProjectLink({ account }: { account: AccountInterface }) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const project = account.related<Project>("mainProject");
  if (!project) return null;

  return (
    <Link href={generateUrl({ page: Modules.Project, id: project.id })}>{t("entities.projects", { count: 1 })}</Link>
  );
}

function OpportunityProjectCell({ record }: CrmDetailSectionProps<OpportunityInterface>) {
  return <div>{record.related<Project>("project")?.name ?? "-"}</div>;
}

function OpportunityProjectBudget({ record }: CrmDetailSectionProps<OpportunityInterface>) {
  const budget = record.related<Project>("project")?.budget;
  return budget === undefined ? null : <section>{formatCurrency(budget)}</section>;
}

// Shows the linked project's budget under the notes, with a button that copies it into the deal value.
const projectBudgetSection: CrmOpportunityEditorSection = {
  useSection: ({ opportunity, setValue }) => {
    const budget = opportunity?.related<Project>("project")?.budget;
    return {
      afterSource: null,
      afterNotes:
        budget === undefined ? null : (
          <Button type="button" variant="outline" onClick={() => setValue(String(budget))}>
            {formatCurrency(budget)}
          </Button>
        ),
      isDirty: false,
      validate: async () => true,
      save: async () => {},
      reset: () => {},
    };
  },
};

const hasCode = (error: unknown, code: string): boolean =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === code;

configureCrmUi({
  helpers: {
    revalidatePaths: async () => {},
    FavouriteToggle,
    formatCurrency,
    parseCurrencyInput: (input) => Math.round(Number(input.replace(",", ".")) * 100),
    centsToInputValue: (cents) => (cents / 100).toFixed(2),
  },
  account: {
    tabs: [
      {
        key: "projects",
        label: (t) => t("entities.projects"),
        content: (account) => (
          <ul>
            {account.relatedMany<Project>("sponsoredProjects").map((project) => (
              <li key={project.id}>{project.name}</li>
            ))}
          </ul>
        ),
        visible: (account) => account.relatedMany("sponsoredProjects").length > 0,
      },
    ],
    headerActions: [
      {
        key: "open-main-project",
        render: (account) => <MainProjectLink account={account} />,
        visible: (account) => account.related("mainProject") !== undefined,
      },
    ],
    formSections: [AccountReferenceSection],
    detailFields: (account, t) => [
      { key: "mainProject", label: t("entities.projects"), value: account.related<Project>("mainProject")?.name },
    ],
    errorTranslator: (error, t) =>
      hasCode(error, "ACCOUNT_HAS_PROJECTS") ? new Error(t("features.project.errors.account_has_projects")) : error,
  },
  person: {
    tabs: [{ key: "projects", label: (t) => t("entities.projects"), content: (person) => <div>{person.id}</div> }],
  },
  opportunity: {
    tabs: [
      {
        key: "project",
        label: (t) => t("entities.projects"),
        content: (opportunity) => <OpportunityProjectBudget record={opportunity} />,
      },
    ],
    editorSection: projectBudgetSection,
    detailFields: OpportunityProjectCell,
    detailSections: [OpportunityProjectBudget],
  },
});

export function CrmUiSetup(): null {
  return null;
}
```

<!-- options: webUi -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `helpers` | `{ revalidatePaths; FavouriteToggle; formatCurrency; parseCurrencyInput; centsToInputValue }` | required | the app's cache revalidation server action, its favourite toggle component (`{ moduleName }`), and its currency helpers in cents |
| `account` | `{ tabs?; headerActions?; formSections?; detailFields?; errorTranslator? }` | none | extra tabs of the account page, header actions (each with an optional `visible(account)`), form sections the account editor renders, cells of the account's details, and a function that turns an account delete error into the message the deleter shows |
| `person` | `{ tabs? }` | none | extra tabs of the person page |
| `opportunity` | `{ tabs?; editorSection?; detailFields?; detailSections? }` | none | extra tabs of the opportunity page, a section of the opportunity editor, a component rendering cells in the Details grid, and blocks rendered before Notes |

A tab is `{ key, label: (t) => string, content: (record) => ReactNode, visible?: (record) => boolean }`. The opportunity editor section is a hook, `useSection({ opportunity, form, account, setValue })`, called on every render of the editor. It returns `afterSource` and `afterNotes` (what the editor renders after the source field and after the notes), `isDirty`, `validate()`, `save(opportunityId)` and `reset()`. The editor saves the opportunity, then calls `save` with its id, then reads the opportunity again; the detail fields and sections are mounted again after that read.

### Texts

The package's components read the texts in `@carlonicora/nja-crm/messages/en.json` and `it.json`. Merge them between the library's messages and the app's in `src/i18n/request.ts`, with the library's `mergeMessages(libraryMessages, crmMessages, appMessages)`, so the app can override any of them.

The app provides the entity names the components read: `entities.accounts`, `entities.persons`, `entities.locations`, `entities.contactdetails`, `entities.pipelines`, `entities.pipelinestages`, `entities.opportunities`, `entities.suppliers`; and these interface texts, which neither the package nor the library ships: `ui.buttons.back`, `ui.buttons.next`, `ui.dialogs.delete_title`, `ui.dialogs.delete_description`.

### What the web entries export

`@carlonicora/nja-crm/web/core`: `configureCrm`, `getCrmConfig` and their types; `CrmModuleOptions`; the seven module factories; the seven models, interfaces, inputs, `*Fields` enums and services; `PipelineStageColors`, `sortPipelineStages`; `relatedFormSchema`, `relatedFormDefaults`, `relatedFormToInput`; the shared constants.

`@carlonicora/nja-crm/web`: every component, context and hook of the seven entities, by its name; `CrmModules`; `configureCrmUi`, `getCrmUiConfig` and the types `CrmUiConfig`, `CrmTranslate`, `CrmTab`, `CrmHeaderAction`, `CrmFormSectionProps`, `CrmDetailSectionProps`, `CrmOpportunityEditorSection`.

## 5. Releasing

1. Commit in `packages/nja-crm` with a conventional-commit message and push to `master` of `carlonicora/nja-crm`.
2. The release workflow builds and publishes the next version to npm with semantic-release, and pushes the version bump commit.
3. In the app, pull the submodule to that commit, run `pnpm install` and `pnpm sync:versions`, and commit.

A change that needs a new library release ships the library first, then the package (raising its peer floor), then the app.
