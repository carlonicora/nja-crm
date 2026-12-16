/**
 * Findings of the relationship-key guard (`relationship-keys.spec.ts`) that are accepted on purpose.
 * Each entry matches one finding on (endpoint, key, rule); `key: "*"` matches any key. An entry that
 * matches no finding is stale and fails the guard, as does a duplicate or a reason under 15 characters.
 */
export type RelationshipKeyException = {
  endpoint: string;
  key: string;
  rule: "R1" | "R2" | "R2r" | "R2p" | "R3" | "R5" | "R7";
  reason: string;
};

export const RELATIONSHIP_KEY_EXCEPTIONS: RelationshipKeyException[] = [];
