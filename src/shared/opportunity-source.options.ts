export const OpportunitySourceOptions = [
  "Referral",
  "Website",
  "Cold Call",
  "Partner",
  "Trade Show",
  "Social Media",
  "Email Campaign",
  "Other",
] as const;

export type OpportunitySource = (typeof OpportunitySourceOptions)[number];
