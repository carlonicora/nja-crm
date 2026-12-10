import { Inject, Injectable, Optional } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  AuditService,
  JsonApiPaginator,
  JsonApiService,
  JsonApiSingleDocument,
  JsonApiListDocument,
  JsonApiDTOData,
  S3ClientKeyService,
} from "@carlonicora/nestjs-neo4jsonapi";
import {
  ACCOUNT_DESCRIPTOR,
  CRM_BEFORE_DELETE_ACCOUNT,
  CRM_CONFIG,
  type CrmBeforeDeleteGuard,
  type CrmModuleConfig,
} from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { CrmService } from "../../common/to-one.service";
import { Account } from "../entities/account";
import { legacyOrderByToSort } from "../../common/sort";
import { AccountRepository } from "../repositories/account.repository";

@Injectable()
export class AccountService extends CrmService<Account> {
  constructor(
    jsonApiService: JsonApiService,
    private readonly accountRepository: AccountRepository,
    clsService: ClsService,
    auditService: AuditService,
    @Inject(ACCOUNT_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Account>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
    private readonly s3ClientKeys: S3ClientKeyService,
    @Optional() @Inject(CRM_BEFORE_DELETE_ACCOUNT) private readonly beforeDeleteGuard?: CrmBeforeDeleteGuard,
  ) {
    super(jsonApiService, accountRepository, clsService, descriptor.model, auditService);
  }

  // The client names the uploaded image: a key outside the caller's own accounts folder is refused before it is stored and signed for every reader.
  override async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    await this.s3ClientKeys.assertClientKey({ key: params.data.attributes?.image, folder: "accounts" });
    return super.createFromDTO(params);
  }

  override async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    await this.s3ClientKeys.assertClientKey({ key: params.data.attributes?.image, folder: "accounts" });
    return super.putFromDTO(params);
  }

  override async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    await this.s3ClientKeys.assertClientKey({ key: params.data.attributes?.image, folder: "accounts" });
    return super.patchFromDTO(params);
  }

  /** The app's guard, when configured, may refuse the delete by throwing before anything is written. */
  override async delete(params: { id: string }): Promise<void> {
    if (this.beforeDeleteGuard) await this.beforeDeleteGuard.beforeDelete({ id: params.id });
    return super.delete(params);
  }

  async create(params: { id: string; [key: string]: any }): Promise<JsonApiSingleDocument> {
    const result = await super.create(params);
    await this.accountRepository.setNameEmbedding({
      id: params.id,
      sourceText: this.composeSource(params),
    });
    return result;
  }

  async put(params: { id: string; [key: string]: any }): Promise<JsonApiSingleDocument> {
    const result = await super.put(params);
    await this.accountRepository.setNameEmbedding({
      id: params.id,
      sourceText: this.composeSource(params),
    });
    return result;
  }

  async patch(params: { id: string; [key: string]: any }): Promise<JsonApiSingleDocument> {
    const result = await super.patch(params);
    await this.accountRepository.setNameEmbedding({
      id: params.id,
      sourceText: this.composeSource(params),
    });
    return result;
  }

  private composeSource(params: Record<string, unknown>): string {
    return typeof params.name === "string" ? params.name : "";
  }

  async findByRole(params: {
    role: string;
    fetchAll?: boolean;
    term?: string;
    query?: any;
    /** JSON:API `sort`, validated against the descriptor's sortable fields; 400 otherwise. */
    sort?: string;
    /** Legacy single-field order, used only when `sort` is absent. */
    orderBy?: string;
  }): Promise<JsonApiListDocument> {
    const orderByFields = this.parseSort(params.sort ?? legacyOrderByToSort(params.orderBy));
    const paginator = new JsonApiPaginator(params.query);
    const data = await this.accountRepository.findByRole({
      role: params.role,
      fetchAll: params.fetchAll,
      term: params.term,
      orderByFields,
      cursor: paginator.generateCursor(),
    });
    return this.jsonApiService.buildList(this.descriptor.model, data, paginator);
  }

  /**
   * The account record for code that needs its fields (payment terms, default tax rate). Unlike
   * the inherited `findRecordById`, which answers every failure with null, a missing or
   * forbidden account throws, so callers never fall back to defaults for an account the user
   * cannot read.
   */
  async findAccountRecord(params: { id: string }): Promise<Account> {
    return this.accountRepository.findById({ id: params.id });
  }
}
