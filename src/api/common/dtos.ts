import type { DataMeta, JsonApiDTOData } from "@carlonicora/nestjs-neo4jsonapi";
import type { Type } from "@nestjs/common";
import { Type as TransformType } from "class-transformer";
import {
  ArrayNotEmpty,
  Equals,
  IsArray,
  IsBoolean,
  IsDateString,
  IsDefined,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  ValidateNested,
} from "class-validator";
import type { CrmRelationshipConfig } from "../config/crm.config";

export interface CrmWriteDtoParts {
  meta: DataMeta;
  /** "Account" → AccountPostDTO, AccountPutDTO, AccountPatchDTO. */
  name: string;
  post: { attributes: Type<unknown>; relationships: Type<unknown> };
  put: { attributes: Type<unknown>; relationships: Type<unknown> };
  patch?: { attributes: Type<unknown>; relationships: Type<unknown> };
}

export interface CrmWriteDtos {
  Post: Type<unknown>;
  Put: Type<unknown>;
  Patch?: Type<unknown>;
}

/**
 * Compile-time shape of a create / PUT / PATCH body. The runtime type the ValidationPipe checks is
 * the class `buildWriteDtos` builds, set on the parameter by `setParamType`.
 */
export interface CrmWriteBody {
  data: JsonApiDTOData;
  included?: unknown[];
}

type Decorator = (target: object, propertyKey: string) => void;

/** Applies property decorators in code: the property names come from the app's configuration. */
function decorate(cls: Type<unknown>, property: string, decorators: Decorator[]): void {
  for (const decorator of decorators) decorator(cls.prototype, property);
}

function named<C extends Type<unknown>>(cls: C, name: string): C {
  Object.defineProperty(cls, "name", { value: name });
  return cls;
}

type EdgeField = NonNullable<CrmRelationshipConfig["fields"]>[number];

/** The validators of one edge field, from its Cypher type (an array type validates each item). */
function edgeFieldValidators(field: EdgeField): Decorator[] {
  const isArray = field.type.endsWith("[]");
  const base = isArray ? field.type.slice(0, -2) : field.type;
  const each = isArray ? { each: true } : undefined;
  const byType: Record<string, Decorator[]> = {
    string: [IsString(each)],
    number: [IsNumber({}, each)],
    boolean: [IsBoolean(each)],
    date: [IsDateString({}, each)],
    datetime: [IsDateString({}, each)],
    time: [Matches(/^([01]\d|2[0-3]):[0-5]\d$/, each)],
    json: [],
  };
  return [field.required ? IsDefined() : IsOptional(), ...(isArray ? [IsArray()] : []), ...(byType[base] ?? [])];
}

/**
 * The `meta` of a reference that carries edge fields: one validated property per field, so the
 * global ValidationPipe (`whitelist: true`) keeps the values instead of stripping them.
 */
function buildEdgeMetaDto(fields: EdgeField[]): Type<unknown> {
  class EdgeMetaDTO {}
  for (const field of fields) decorate(EdgeMetaDTO, field.name, edgeFieldValidators(field));
  return EdgeMetaDTO;
}

/**
 * Reference DTO of one linked record (`{ type, id }`), as references/backend/02-dtos.md § "Reference DTO",
 * plus a validated `meta` when the link declares edge fields.
 */
function buildRefDto(endpoint: string, fields?: EdgeField[]): Type<unknown> {
  class RefDTO {
    @Equals(endpoint)
    type: string;

    @IsUUID()
    id: string;
  }
  if (fields?.length) {
    const Meta = buildEdgeMetaDto(fields);
    decorate(RefDTO, "meta", [
      fields.some((field) => field.required) ? IsDefined() : IsOptional(),
      ValidateNested(),
      TransformType(() => Meta) as Decorator,
    ]);
  }
  return RefDTO;
}

/** `{ data: { type, id } }`, as the `XDataDTO` reference classes. */
function buildOneDto(Ref: Type<unknown>): Type<unknown> {
  class OneDataDTO {
    @ValidateNested()
    @IsNotEmpty()
    @TransformType(() => Ref)
    data: unknown;
  }
  return OneDataDTO;
}

/** `{ data: [{ type, id }] }`, as the `XDataListDTO` reference classes. */
function buildManyDto(Ref: Type<unknown>, nonEmpty: boolean): Type<unknown> {
  class ManyDataDTO {
    @IsArray()
    @ValidateNested({ each: true })
    @TransformType(() => Ref)
    data: unknown[];
  }
  if (nonEmpty) decorate(ManyDataDTO, "data", [ArrayNotEmpty()]);
  return ManyDataDTO;
}

function buildLinkWrapper(entry: CrmRelationshipConfig): Type<unknown> {
  const Ref = buildRefDto(entry.model.endpoint, entry.fields);
  return entry.cardinality === "many" ? buildManyDto(Ref, !!entry.required) : buildOneDto(Ref);
}

/**
 * Subclasses each static relationships class, adds one validated property per configured entry
 * that is not readOnly (under `dtoKey ?? key`; POST and PUT: IsDefined when required, else
 * IsOptional; PATCH: always IsOptional), then builds the Data and top-level wrapper classes
 * with today's decorators (PATCH: attributes and relationships both IsOptional).
 */
export function buildWriteDtos(parts: CrmWriteDtoParts, entries: CrmRelationshipConfig[] | undefined): CrmWriteDtos {
  const writable = (entries ?? []).filter((entry) => !entry.readOnly);
  const wrappers = new Map(writable.map((entry) => [entry.key, buildLinkWrapper(entry)]));

  const buildRelationships = (base: Type<unknown>, mode: "full" | "patch", suffix: string): Type<unknown> => {
    const Relationships = named(class extends (base as Type<object>) {}, `${parts.name}${suffix}RelationshipsDTO`);
    for (const entry of writable)
      decorate(Relationships, entry.dtoKey ?? entry.key, [
        mode === "full" && entry.required ? IsDefined() : IsOptional(),
        ValidateNested(),
        TransformType(() => wrappers.get(entry.key)!),
      ]);
    return Relationships;
  };

  const buildData = (
    suffix: string,
    attributes: Type<unknown>,
    relationships: Type<unknown>,
    optional: boolean,
  ): Type<unknown> => {
    class DataDTO {
      @Equals(parts.meta.endpoint)
      type: string;

      @IsUUID()
      id: string;
    }
    decorate(DataDTO, "attributes", [
      ValidateNested(),
      optional ? IsOptional() : IsNotEmpty(),
      TransformType(() => attributes),
    ]);
    decorate(DataDTO, "relationships", [
      ValidateNested(),
      optional ? IsOptional() : IsNotEmpty(),
      TransformType(() => relationships),
    ]);
    return named(DataDTO, `${parts.name}${suffix}DataDTO`);
  };

  const buildWrapper = (suffix: string, Data: Type<unknown>): Type<unknown> => {
    class WrapperDTO {
      @ValidateNested()
      @IsNotEmpty()
      @TransformType(() => Data)
      data: unknown;
    }
    return named(WrapperDTO, `${parts.name}${suffix}DTO`);
  };

  const Post = buildWrapper(
    "Post",
    buildData("Post", parts.post.attributes, buildRelationships(parts.post.relationships, "full", "Post"), false),
  );
  const Put = buildWrapper(
    "Put",
    buildData("Put", parts.put.attributes, buildRelationships(parts.put.relationships, "full", "Put"), false),
  );
  const Patch = parts.patch
    ? buildWrapper(
        "Patch",
        buildData(
          "Patch",
          parts.patch.attributes,
          buildRelationships(parts.patch.relationships, "patch", "Patch"),
          true,
        ),
      )
    : undefined;

  return { Post, Put, ...(Patch ? { Patch } : {}) };
}

/**
 * Body of a single add route (`POST <entity>/:id/<linked endpoint>/:linkedId`). The linked id comes
 * from the URL, so the body may be empty, as the single add routes allow today; when sent, it is
 * `{ data: { type: <endpoint>, id } }`.
 */
export function buildAddSingleDto(endpoint: string, name: string): Type<unknown> {
  const Ref = buildRefDto(endpoint);
  class AddSingleDTO {
    @ValidateNested()
    @IsOptional()
    @TransformType(() => Ref)
    data?: unknown;
  }
  return named(AddSingleDTO, `${name}DTO`);
}
