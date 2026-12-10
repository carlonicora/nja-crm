import { AbstractRepository, type RelationshipDef } from "@carlonicora/nestjs-neo4jsonapi";
import type { CrmDescriptor } from "../config/crm.descriptors";

/**
 * `MATCH (<node>)-[r:<TYPE>]->(:<Label> {id: $linkedId}) DELETE r` for the relationship `key`
 * (arrow reversed for direction "in"): only the edge to the record named in the URL goes, so a
 * DELETE naming another record removes nothing. It follows `buildDefaultMatch({ searchField: "id" })`,
 * which binds `<node>` to the caller's company's record; the caller binds `$linkedId` in the query
 * params. Edge type and label come from the descriptor, never from the request. Throws when `key`
 * is not a to-one relationship of the descriptor. Pure: no I/O.
 */
export function removeToOneCypher(params: { descriptor: CrmDescriptor<any>; key: string }): string {
  const relationship = params.descriptor.relationships[params.key];
  if (!relationship || relationship.cardinality !== "one")
    throw new Error(`nja-crm: "${params.key}" is not a to-one relationship of ${params.descriptor.model.type}`);

  const { nodeName } = params.descriptor.model;
  const edge =
    relationship.direction === "out" ? `-[r:${relationship.relationship}]->` : `<-[r:${relationship.relationship}]-`;

  return `
      MATCH (${nodeName})${edge}(:${relationship.model.labelName} {id: $linkedId})
      DELETE r
    `;
}

/**
 * Base of every CRM repository: the generic remove route's write, once. Removes the to-one edge
 * `key` from the record `id` to the record `linkedId`. `buildDefaultMatch({ searchField: "id" })`
 * binds the source to the caller's company first, so another company's record matches nothing.
 */
export abstract class CrmRepository<T> extends AbstractRepository<T, Record<string, RelationshipDef>> {
  protected abstract readonly descriptor: CrmDescriptor<T>;

  async removeToOneRelationship(params: { id: string; key: string; linkedId: string }): Promise<void> {
    // Throws on an unknown key before any query is sent.
    const cypher = removeToOneCypher({ descriptor: this.descriptor, key: params.key });
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.queryParams = { ...query.queryParams, searchValue: params.id, linkedId: params.linkedId };
    // `+=`: initQuery() seeds the `company` alias that buildDefaultMatch() filters on.
    query.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      ${cypher}
    `;
    await this.neo4j.writeOne(query);
  }
}
