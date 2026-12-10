export const AccountStatusOptions = [
  "lead",
  "qualified_lead",
  "prospect",
  "opportunity",
  "negotiation",
  "pending_contract",
  "onboarding",
  "client",
  "inactive",
  "at_risk",
  "in_churn",
  "lost",
  "churned",
  "disqualified",
  "blacklisted",
] as const;

export type AccountStatus = (typeof AccountStatusOptions)[number];
export const isAccountStatus = (v: unknown): v is AccountStatus =>
  (AccountStatusOptions as readonly unknown[]).includes(v);
