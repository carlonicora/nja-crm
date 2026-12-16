/**
 * Relationship-key guard for the package: every link travels under the name its descriptor gives it
 * (`dtoKey ?? key`), in the POST / PUT / PATCH DTOs and in the web models, and no full update (PUT)
 * deletes a link it does not carry. Same rules as the app's guard (`apps/api/src/__tests__/relationship-keys.*`),
 * inlined because the package cannot import app files. R6 (web and API CRM configs agree) is app-only.
 *
 * - Descriptors and DTOs are read at runtime, for the default configuration (`{}`).
 * - Web models and editors are read statically with the TypeScript compiler API.
 */
import "reflect-metadata";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { RequestMethod } from "@nestjs/common";
import { METHOD_METADATA, PATH_METADATA, ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import { RouteParamtypes } from "@nestjs/common/enums/route-paramtypes.enum";
import { defaultMetadataStorage } from "class-transformer/cjs/storage";
import { getMetadataStorage } from "class-validator";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { buildCrmDescriptors } from "../src/api/config/crm.descriptors";
import { CrmModule } from "../src/api/crm.module";
import {
  ACCOUNT_ENDPOINT,
  CONTACT_DETAIL_ENDPOINT,
  LOCATION_ENDPOINT,
  OPPORTUNITY_ENDPOINT,
  PERSON_ENDPOINT,
  PIPELINE_ENDPOINT,
  PIPELINE_STAGE_ENDPOINT,
} from "../src/shared/crm.endpoints";
import { RELATIONSHIP_KEY_EXCEPTIONS, type RelationshipKeyException } from "./relationship-keys.exceptions";

type Rule = RelationshipKeyException["rule"];
type Finding = { endpoint: string; key: string; rule: Rule; detail: string };
type Method = "POST" | "PUT" | "PATCH";
type DescriptorRelationship = { name: string; immutable: boolean; readOnly: boolean; type: string; label?: string };
type DescriptorInfo = { endpoint: string; relationships: DescriptorRelationship[] };
type RouteDto = { endpoint: string; method: Method; keys: string[] };
type WebModel = { endpoint: string; modelFile: string; writes: string[]; reads: string[] };
type EditorUse = { endpoint: string; method: "PUT" | "PATCH"; file: string };

const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "src/web");
const CONFIG = {};

/** The package's web models, by endpoint. Checked below against every `src/web/*\/data/*.ts` that defines `createJsonApi`. */
const WEB_MODELS: { endpoint: string; modelFile: string }[] = [
  { endpoint: ACCOUNT_ENDPOINT, modelFile: "src/web/account/data/Account.ts" },
  { endpoint: PERSON_ENDPOINT, modelFile: "src/web/person/data/Person.ts" },
  { endpoint: LOCATION_ENDPOINT, modelFile: "src/web/location/data/Location.ts" },
  { endpoint: CONTACT_DETAIL_ENDPOINT, modelFile: "src/web/contact-detail/data/ContactDetail.ts" },
  { endpoint: PIPELINE_ENDPOINT, modelFile: "src/web/pipeline/data/Pipeline.ts" },
  { endpoint: PIPELINE_STAGE_ENDPOINT, modelFile: "src/web/pipeline-stage/data/PipelineStage.ts" },
  { endpoint: OPPORTUNITY_ENDPOINT, modelFile: "src/web/opportunity/data/Opportunity.ts" },
];

// ---------------------------------------------------------------------------------------------
// Runtime half: descriptors and the standard routes' DTO keys
// ---------------------------------------------------------------------------------------------

function loadDescriptors(): DescriptorInfo[] {
  return Object.values(buildCrmDescriptors(CONFIG) as Record<string, any>)
    .filter((descriptor) => !descriptor.isProjection)
    .map((descriptor) => ({
      endpoint: descriptor.model.endpoint,
      relationships: Object.entries<any>(descriptor.relationships ?? {}).map(([key, rel]) => ({
        name: rel.dtoKey ?? key,
        immutable: !!rel.immutable,
        readOnly: !!rel.readOnly,
        type: rel.relationship,
        label: rel.model?.labelName,
      })),
    }));
}

function relationshipKeys(bodyClass: abstract new (...args: any[]) => unknown): string[] {
  const data = defaultMetadataStorage.findTypeMetadata(bodyClass, "data")?.typeFunction();
  const relationships = data && defaultMetadataStorage.findTypeMetadata(data, "relationships")?.typeFunction();
  if (!relationships) return [];
  const metadatas = getMetadataStorage().getTargetValidationMetadatas(relationships, "", true, false);
  return [...new Set(metadatas.map((metadata) => metadata.propertyName))].sort();
}

function loadRouteDtos(endpoints: string[]): RouteDto[] {
  const methods: Partial<Record<RequestMethod, Method>> = {
    [RequestMethod.POST]: "POST",
    [RequestMethod.PUT]: "PUT",
    [RequestMethod.PATCH]: "PATCH",
  };
  const routes: RouteDto[] = [];
  for (const controller of CrmModule.forRoot(CONFIG).controllers ?? []) {
    const proto = (controller as any).prototype;
    for (const name of Object.getOwnPropertyNames(proto)) {
      if (name === "constructor") continue;
      const handler = proto[name];
      const method = methods[Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod];
      const routePath = Reflect.getMetadata(PATH_METADATA, handler) as string | undefined;
      if (!method || typeof routePath !== "string") continue;
      const endpoint = endpoints.find((candidate) =>
        method === "POST" ? routePath === candidate : new RegExp(`^${candidate}/:[^/]+$`).test(routePath),
      );
      if (!endpoint) continue;
      const args: Record<string, { index: number }> = Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, name) ?? {};
      const body = Object.entries(args).find(([key]) => key.startsWith(`${RouteParamtypes.BODY}:`));
      if (!body) continue;
      const bodyClass = (Reflect.getMetadata("design:paramtypes", proto, name) ?? [])[body[1].index];
      routes.push({ endpoint, method, keys: bodyClass ? relationshipKeys(bodyClass) : [] });
    }
  }
  return routes;
}

// ---------------------------------------------------------------------------------------------
// Web half: model writes and reads, and the editors' save methods
// ---------------------------------------------------------------------------------------------

function walk(dir: string, accept: (file: string) => boolean): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full, accept);
    return accept(full) ? [full] : [];
  });
}

function parse(file: string): ts.SourceFile {
  const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, kind);
}

function visit(node: ts.Node, fn: (node: ts.Node) => void): void {
  fn(node);
  node.forEachChild((child) => visit(child, fn));
}

function classMethod(source: ts.SourceFile, name: string): ts.MethodDeclaration | undefined {
  let found: ts.MethodDeclaration | undefined;
  visit(source, (node) => {
    if (ts.isMethodDeclaration(node) && node.name.getText() === name && ts.isClassDeclaration(node.parent))
      found ??= node;
  });
  return found;
}

function where(node: ts.Node): string {
  const source = node.getSourceFile();
  const { line } = source.getLineAndCharacterOfPosition(node.getStart());
  return `${path.relative(ROOT, source.fileName)}:${line + 1}`;
}

function literalName(node: ts.Node | undefined): string | undefined {
  if (!node) return undefined;
  if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) return node.text;
  if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) return node.text;
  return undefined;
}

/**
 * A key computed from the app's CRM configuration (`relationship.dtoKey ?? relationship.key` inside
 * `for (const relationship of getCrmConfig().relationships?.<entity> ?? [])`). It resolves to the default
 * configuration's relationships, which are empty for `{}`, so it adds no key and is not an R7 finding.
 */
function isConfigDriven(node: ts.Node): boolean {
  for (let current = node.parent; current; current = current.parent)
    if (
      ts.isForOfStatement(current) &&
      current.expression.getText().replace(/\s/g, "").includes("getCrmConfig().relationships")
    )
      return true;
  return false;
}

function scanWrites(method: ts.MethodDeclaration, endpoint: string, unresolved: Finding[]): string[] {
  const writes = new Set<string>();
  const aliases = new Set<string>();
  const r7 = (node: ts.Node, detail: string) =>
    unresolved.push({ endpoint, key: node.getText(), rule: "R7", detail: `${detail} (${where(node)})` });

  const isRelationshipsExpr = (node: ts.Node): boolean => {
    while (ts.isNonNullExpression(node) || ts.isParenthesizedExpression(node)) node = node.expression;
    if (ts.isIdentifier(node)) return aliases.has(node.text);
    if (ts.isPropertyAccessExpression(node)) return node.name.text === "relationships";
    if (ts.isElementAccessExpression(node)) return literalName(node.argumentExpression) === "relationships";
    return false;
  };

  const readLiteral = (literal: ts.ObjectLiteralExpression) => {
    for (const property of literal.properties) {
      if (ts.isSpreadAssignment(property)) {
        if (!isConfigDriven(property)) r7(property, "spread into a relationships object");
        continue;
      }
      const name =
        ts.isPropertyAssignment(property) ||
        ts.isShorthandPropertyAssignment(property) ||
        ts.isMethodDeclaration(property)
          ? literalName(ts.isComputedPropertyName(property.name) ? property.name.expression : property.name)
          : undefined;
      if (name === undefined) r7(property, "computed key in a relationships object");
      else writes.add(name);
    }
  };

  visit(method, (node) => {
    // const rels = response.data.relationships;
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      isRelationshipsExpr(node.initializer)
    )
      aliases.add(node.name.text);

    // { relationships: { … } }
    if (
      ts.isPropertyAssignment(node) &&
      literalName(node.name) === "relationships" &&
      ts.isObjectLiteralExpression(node.initializer)
    )
      readLiteral(node.initializer);

    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const left = node.left;
      // x.relationships = { … }
      if (isRelationshipsExpr(left) && ts.isObjectLiteralExpression(node.right)) readLiteral(node.right);
      // x.relationships.key = … / x.relationships["key"] = …
      if (ts.isPropertyAccessExpression(left) && isRelationshipsExpr(left.expression)) writes.add(left.name.text);
      if (ts.isElementAccessExpression(left) && isRelationshipsExpr(left.expression)) {
        const name = literalName(left.argumentExpression);
        if (name !== undefined) writes.add(name);
        else if (!isConfigDriven(left)) r7(left, "computed relationships key");
      }
    }

    // helper(response.data.relationships, "key", …)
    if (ts.isCallExpression(node)) {
      const index = node.arguments.findIndex((argument) => isRelationshipsExpr(argument));
      if (index >= 0) {
        const name = literalName(node.arguments[index + 1]);
        if (name !== undefined) writes.add(name);
        else r7(node, "relationships object passed to a call without a literal key");
      }
    }

    // { ...response.data.relationships }
    if ((ts.isSpreadElement(node) || ts.isSpreadAssignment(node)) && isRelationshipsExpr(node.expression))
      r7(node, "relationships object spread");
  });
  return [...writes].sort();
}

function scanReads(method: ts.MethodDeclaration | undefined, endpoint: string, unresolved: Finding[]): string[] {
  const reads = new Set<string>();
  if (!method) return [];
  visit(method, (node) => {
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;
    if (node.expression.expression.kind !== ts.SyntaxKind.ThisKeyword) return;
    if (!["_readIncluded", "_readIncludedWithMeta"].includes(node.expression.name.text)) return;
    const name = literalName(node.arguments[1]);
    if (name !== undefined && ts.isStringLiteralLike(node.arguments[1])) reads.add(name);
    else if (!isConfigDriven(node))
      unresolved.push({
        endpoint,
        key: node.arguments[1]?.getText() ?? "?",
        rule: "R7",
        detail: `non-literal read (${where(node)})`,
      });
  });
  return [...reads].sort();
}

function scanWebModels(unresolved: Finding[]): WebModel[] {
  return WEB_MODELS.map(({ endpoint, modelFile }) => {
    const source = parse(path.join(ROOT, modelFile));
    const create = classMethod(source, "createJsonApi");
    if (!create) unresolved.push({ endpoint, key: "*", rule: "R7", detail: `${modelFile} has no createJsonApi` });
    return {
      endpoint,
      modelFile,
      writes: create ? scanWrites(create, endpoint, unresolved) : [],
      reads: scanReads(classMethod(source, "rehydrate"), endpoint, unresolved),
    };
  });
}

/** Every `src/web/*\/data/*.ts` (not a spec) whose class defines `createJsonApi`. */
function modelFilesOnDisk(): string[] {
  return readdirSync(WEB)
    .filter((entry) => statSync(path.join(WEB, entry)).isDirectory())
    .flatMap((entry) => {
      const data = path.join(WEB, entry, "data");
      try {
        return readdirSync(data).map((file) => path.join(data, file));
      } catch {
        return [];
      }
    })
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".spec.ts") && statSync(file).isFile())
    .filter((file) => !!classMethod(parse(file), "createJsonApi"))
    .map((file) => path.relative(ROOT, file))
    .sort();
}

function resolveImport(fromFile: string, specifier: string): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")])
    if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return candidate;
  return undefined;
}

/** `<Name>Service.update(` (PUT) and `<Name>Service.patch(` (PATCH) in `src/web/**\/components/**`. */
function scanEditorMethods(unresolved: Finding[]): EditorUse[] {
  const byDirectory = new Map(
    WEB_MODELS.map((model) => [path.dirname(path.join(ROOT, model.modelFile)), model.endpoint]),
  );
  const files = walk(WEB, (file) => file.endsWith(".tsx") && !/\.spec\.tsx$/.test(file)).filter((file) =>
    path.relative(WEB, file).split(path.sep).includes("components"),
  );
  const uses: EditorUse[] = [];
  for (const file of files) {
    const source = parse(file);
    const imports = new Map<string, string | undefined>();
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const resolved = resolveImport(file, statement.moduleSpecifier.text);
      const bindings = statement.importClause?.namedBindings;
      if (statement.importClause?.name) imports.set(statement.importClause.name.text, resolved);
      if (bindings && ts.isNamedImports(bindings))
        for (const element of bindings.elements) imports.set(element.name.text, resolved);
    }
    visit(source, (node) => {
      if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;
      const method = node.expression.name.text;
      const target = node.expression.expression;
      if ((method !== "update" && method !== "patch") || !ts.isIdentifier(target) || !target.text.endsWith("Service"))
        return;
      const resolved = imports.get(target.text);
      const endpoint = resolved ? byDirectory.get(path.dirname(resolved)) : undefined;
      if (!endpoint) {
        unresolved.push({
          endpoint: "?",
          key: target.text,
          rule: "R7",
          detail: `unresolved ${target.text}.${method} (${where(node)})`,
        });
        return;
      }
      uses.push({ endpoint, method: method === "update" ? "PUT" : "PATCH", file: where(node) });
    });
  }
  return uses;
}

// ---------------------------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------------------------

function runRules(params: {
  descriptors: DescriptorInfo[];
  routes: RouteDto[];
  models: WebModel[];
  editors: EditorUse[];
  /** Collects the endpoints whose R2 DTO checks were skipped for having no standard POST or PUT route. */
  skipped?: string[];
}): Finding[] {
  const findings: Finding[] = [];
  const add = (endpoint: string, key: string, rule: Rule, detail: string) =>
    findings.push({ endpoint, key, rule, detail });

  for (const descriptor of params.descriptors) {
    const { endpoint } = descriptor;
    const byName = new Map(descriptor.relationships.map((rel) => [rel.name, rel]));
    const route = (method: Method) =>
      params.routes.find((entry) => entry.endpoint === endpoint && entry.method === method);
    const post = route("POST");
    const put = route("PUT");
    const patch = route("PATCH");
    const inPost = new Set(post?.keys ?? []);
    const inPut = new Set(put?.keys ?? []);
    const model = params.models.find((entry) => entry.endpoint === endpoint);

    // R1: a DTO key that is no descriptor name.
    for (const dto of [post, put, patch])
      for (const key of dto?.keys ?? [])
        if (!byName.has(key))
          add(endpoint, key, "R1", `${dto!.method} DTO declares "${key}", which no relationship is named`);

    // R3: a standard PUT whose DTO lacks a writable relationship, so the PUT deletes it.
    if (put)
      for (const rel of descriptor.relationships) {
        if (rel.immutable || rel.readOnly) continue;
        if (rel.type === "BELONGS_TO" && rel.label === "Company") continue;
        if (!inPut.has(rel.name))
          add(endpoint, rel.name, "R3", `PUT DTO lacks "${rel.name}" (${rel.type}): a PUT deletes it`);
      }

    if (!model) continue;

    // R2: a key the web writes that is no relationship, or that no DTO able to carry it declares. The DTO
    // checks apply only when there is a standard POST or PUT route; dedicated routes read their own keys.
    const hasStandardWrite = Boolean(post || put);
    if (!hasStandardWrite) params.skipped?.push(endpoint);
    for (const key of model.writes) {
      const rel = byName.get(key);
      if (!rel) add(endpoint, key, "R2", `${model.modelFile} writes "${key}", which no relationship is named`);
      else if (!hasStandardWrite) continue;
      else if (rel.immutable && !inPost.has(key))
        add(endpoint, key, "R2", `immutable "${key}" is written but the POST DTO lacks it`);
      else if (!rel.immutable && !inPost.has(key) && !inPut.has(key))
        add(endpoint, key, "R2", `"${key}" is written but neither the POST nor the PUT DTO declares it`);
    }

    // R2r: a name the web reads that is no relationship of this entity.
    for (const key of model.reads)
      if (!byName.has(key))
        add(endpoint, key, "R2r", `${model.modelFile} reads "${key}", which no relationship is named`);

    // R2p: an editor saves with PATCH, and the PATCH DTO drops a non-immutable key the model writes.
    if (params.editors.some((use) => use.endpoint === endpoint && use.method === "PATCH")) {
      if (!patch) add(endpoint, "*", "R2p", "an editor saves with PATCH but there is no standard PATCH route");
      else
        for (const key of model.writes) {
          const rel = byName.get(key);
          if (rel && !rel.immutable && !patch.keys.includes(key))
            add(endpoint, key, "R2p", `the model writes "${key}" but the PATCH DTO drops it`);
        }
    }

    // R5: the PUT DTO declares a non-immutable key the web model never writes, so a web PUT clears it.
    if (put)
      for (const key of put.keys) {
        const rel = byName.get(key);
        if (rel && !rel.immutable && !model.writes.includes(key))
          add(endpoint, key, "R5", `PUT DTO declares "${key}" but ${model.modelFile} never writes it`);
      }
  }
  return findings;
}

function applyExceptions(findings: Finding[], exceptions: RelationshipKeyException[]) {
  const matches = (exception: RelationshipKeyException, finding: Finding) =>
    exception.endpoint === finding.endpoint &&
    exception.rule === finding.rule &&
    (exception.key === "*" || exception.key === finding.key);
  return {
    failing: findings.filter((finding) => !exceptions.some((exception) => matches(exception, finding))),
    stale: exceptions.filter((exception) => !findings.some((finding) => matches(exception, finding))),
  };
}

const format = (findings: Finding[]) =>
  findings.map((finding) => `${finding.rule} ${finding.endpoint}.${finding.key}: ${finding.detail}`).join("\n");

// ---------------------------------------------------------------------------------------------

describe("relationship keys", () => {
  const descriptors = loadDescriptors();
  const routes = loadRouteDtos(descriptors.map((descriptor) => descriptor.endpoint));
  const unresolved: Finding[] = [];
  const models = scanWebModels(unresolved);
  const editors = scanEditorMethods(unresolved);
  const findings = [...runRules({ descriptors, routes, models, editors }), ...unresolved];

  it("reads every descriptor, standard route and web model", () => {
    expect(descriptors.map((descriptor) => descriptor.endpoint).sort()).toEqual(
      WEB_MODELS.map((model) => model.endpoint).sort(),
    );
    for (const { endpoint } of descriptors)
      expect(
        routes.some((route) => route.endpoint === endpoint && route.method === "POST"),
        endpoint,
      ).toBe(true);
    expect(routes.some((route) => route.keys.length > 0)).toBe(true);
    expect(models.some((model) => model.writes.length > 0)).toBe(true);
    expect(editors.length).toBeGreaterThan(0);
  });

  it("lists every web model that defines createJsonApi", () => {
    expect(modelFilesOnDisk()).toEqual(WEB_MODELS.map((model) => model.modelFile).sort());
  });

  it("has no unexcused finding", () => {
    const { failing } = applyExceptions(findings, RELATIONSHIP_KEY_EXCEPTIONS);
    expect(failing, format(failing)).toEqual([]);
  });

  it("has no stale exception", () => {
    expect(applyExceptions(findings, RELATIONSHIP_KEY_EXCEPTIONS).stale).toEqual([]);
  });

  it("keeps the exceptions unique and explained", () => {
    const ids = RELATIONSHIP_KEY_EXCEPTIONS.map(
      (exception) => `${exception.endpoint}|${exception.key}|${exception.rule}`,
    );
    expect(new Set(ids).size).toBe(ids.length);
    for (const exception of RELATIONSHIP_KEY_EXCEPTIONS) expect(exception.reason.length).toBeGreaterThanOrEqual(15);
  });

  it("fails when a web model writes a key its DTOs drop", () => {
    const broken = models.map((model) =>
      model.endpoint === PERSON_ENDPOINT ? { ...model, writes: [...model.writes, "contactDetail"] } : model,
    );
    const failing = runRules({ descriptors, routes, models: broken, editors }).filter(
      (finding) => finding.endpoint === PERSON_ENDPOINT,
    );
    expect(failing).toEqual([expect.objectContaining({ key: "contactDetail", rule: "R2" })]);
  });

  it("checks R2 DTOs only for an entity with a standard POST or PUT route", () => {
    const descriptor = descriptors.find((entry) => entry.relationships.length > 0)!;
    const key = descriptor.relationships[0].name;
    const others = routes.filter((route) => route.endpoint !== descriptor.endpoint);
    const run = (writeKey: string, skipped: string[] = []) =>
      runRules({
        descriptors: [descriptor],
        routes: others,
        models: [{ endpoint: descriptor.endpoint, modelFile: "test.ts", writes: [writeKey], reads: [] }],
        editors: [],
        skipped,
      }).filter((finding) => finding.rule === "R2");
    const skipped: string[] = [];
    expect(run(key, skipped)).toEqual([]);
    expect(skipped).toEqual([descriptor.endpoint]);
    expect(run("notADescriptorKey")).toEqual([
      expect.objectContaining({ endpoint: descriptor.endpoint, key: "notADescriptorKey", rule: "R2" }),
    ]);
  });

  it("lists what it skipped", () => {
    const skipped: string[] = [];
    runRules({ descriptors, routes, models, editors, skipped });
    console.info(
      `relationship keys: endpoints with no standard POST or PUT route, R2 DTO checks skipped: ${skipped.sort().join(", ") || "none"}`,
    );
    expect(Array.isArray(skipped)).toBe(true);
  });
});
