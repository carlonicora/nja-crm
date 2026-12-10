export const AccountRoleOptions = ["client", "supplier"] as const;
export type AccountRole = (typeof AccountRoleOptions)[number];
