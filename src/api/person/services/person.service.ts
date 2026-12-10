import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  AuditService,
  JsonApiService,
  JsonApiSingleDocument,
  JsonApiDTOData,
  S3ClientKeyService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { PERSON_DESCRIPTOR, CRM_CONFIG, type CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { CrmService } from "../../common/to-one.service";
import { Person } from "../entities/person";
import { PersonPatchImageDataDTO } from "../dtos/person.patch.image.dto";
import { PersonRepository } from "../repositories/person.repository";

@Injectable()
export class PersonService extends CrmService<Person> {
  constructor(
    jsonApiService: JsonApiService,
    private readonly personRepository: PersonRepository,
    clsService: ClsService,
    auditService: AuditService,
    @Inject(PERSON_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Person>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
    private readonly s3ClientKeys: S3ClientKeyService,
  ) {
    super(jsonApiService, personRepository, clsService, descriptor.model, auditService);
  }

  // The client names the uploaded image: a key outside the caller's own persons folder is refused before it is stored and signed for every reader.
  override async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    await this.s3ClientKeys.assertClientKey({ key: params.data.attributes?.image, folder: "persons" });
    return super.createFromDTO(params);
  }

  override async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    await this.s3ClientKeys.assertClientKey({ key: params.data.attributes?.image, folder: "persons" });
    return super.putFromDTO(params);
  }

  override async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    await this.s3ClientKeys.assertClientKey({ key: params.data.attributes?.image, folder: "persons" });
    return super.patchFromDTO(params);
  }

  async patchImage(params: { data: PersonPatchImageDataDTO }): Promise<JsonApiSingleDocument> {
    // The stored key is signed for every reader of the person: refuse a key the caller may not read.
    await this.s3ClientKeys.assertClientKey({ key: params.data.attributes.image, folder: "persons" });

    await this.personRepository.patchImage({
      id: params.data.id,
      image: params.data.attributes.image,
    });

    return this.findById({ id: params.data.id });
  }

  async create(params: { id: string; [key: string]: any }): Promise<JsonApiSingleDocument> {
    const result = await super.create(params);
    await this.personRepository.setNameEmbedding({
      id: params.id,
      sourceText: this.composeSource(params),
    });
    return result;
  }

  async put(params: { id: string; [key: string]: any }): Promise<JsonApiSingleDocument> {
    const result = await super.put(params);
    await this.personRepository.setNameEmbedding({
      id: params.id,
      sourceText: this.composeSource(params),
    });
    return result;
  }

  async patch(params: { id: string; [key: string]: any }): Promise<JsonApiSingleDocument> {
    const result = await super.patch(params);
    await this.personRepository.setNameEmbedding({
      id: params.id,
      sourceText: this.composeSource(params),
    });
    return result;
  }

  private composeSource(params: Record<string, unknown>): string {
    const first = typeof params.first_name === "string" ? params.first_name : "";
    const last = typeof params.last_name === "string" ? params.last_name : "";
    return [first, last].filter((v) => v.length > 0).join(" ");
  }
}
