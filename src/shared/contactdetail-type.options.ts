export const ContactDetailTypeOptions = ["email", "phone", "mobile", "fax", "linkedin", "other"] as const;

export type ContactDetailType = (typeof ContactDetailTypeOptions)[number];
