import { configureCrm } from "@carlonicora/nja-crm/web/core";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";

configureCrm({
  feature: "0c6d2b4e-5a1f-4f3e-9c8b-7d6e5f4a3b2c",
  pageUrls: { account: "/accounts", person: "/persons", opportunity: "/opportunities", pipeline: "/pipelines" },
  currencies: {
    options: ["EUR", "GBP", "USD"],
    labels: { EUR: "Euro (€)", GBP: "British pound (£)", USD: "US dollar ($)" },
  },
  relationships: {
    account: [
      { key: "mainProject", module: () => Modules.Project, cardinality: "one", dtoKey: "mainproject" },
      {
        key: "sponsoredProjects",
        module: () => Modules.Project,
        cardinality: "many",
        readOnly: true,
        fields: ["share"],
      },
    ],
    opportunity: [
      {
        key: "project",
        module: () => Modules.Project,
        cardinality: "one",
        required: true,
        immutable: true,
      },
    ],
  },
});
