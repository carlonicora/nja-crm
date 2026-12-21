## [1.2.2](https://github.com/carlonicora/nja-crm/compare/v1.2.1...v1.2.2) (2026-12-21)

### 📚 Documentation

* the README asks for @carlonicora/nestjs-neo4jsonapi 8.59.0 or later, as package.json does ([2b3c2c8](https://github.com/carlonicora/nja-crm/commit/2b3c2c82aacc2ba848b68bce34e4c5873db6fe7f))

## [1.2.1](https://github.com/carlonicora/nja-crm/compare/v1.2.0...v1.2.1) (2026-12-21)

### 🐛 Bug Fixes

* the account and opportunity repositories' custom reads append their return statement through appendReturnStatement, so its parameters are always bound with it, and the opportunity pipeline read keeps carrying effective_value; requires @carlonicora/nestjs-neo4jsonapi 8.59.0 or later ([118fb0a](https://github.com/carlonicora/nja-crm/commit/118fb0a34194650f2f7dc05b0a91dbedf5ed2b51))

## [1.2.0](https://github.com/carlonicora/nja-crm/compare/v1.1.1...v1.2.0) (2026-12-20)

### 🚀 Features

* an opportunity keeps its close date: every create, put and patch sets it to today when the opportunity enters a won or lost stage or moves between won and lost, keeps the stored one on any other write in the same closed stage (filling it from the last update date when empty), takes a date the request sends, and clears it in an open stage; a stage flagged both won and lost counts as won ([6e66312](https://github.com/carlonicora/nja-crm/commit/6e6631225733f2c1d0780e12a44a19cfa0369240))

## [1.1.1](https://github.com/carlonicora/nja-crm/compare/v1.1.0...v1.1.1) (2026-12-19)

### 🚨 Tests

* the controller specs' service mocks pass writes through restrictWrites, which the library's CRUD and relationship handlers now call before every write ([f2a964a](https://github.com/carlonicora/nja-crm/commit/f2a964abc96d24271bd7258e51d6433394132db0))

## [1.1.0](https://github.com/carlonicora/nja-crm/compare/v1.0.3...v1.1.0) (2026-12-17)

### 🚀 Features

* a user without the right permission no longer sees CRM write controls: delete and add buttons, stage menus, opportunity moves and the inline status and stage selects are hidden or read-only, and a CrmTab can name the modules and action it needs; an opportunity without a value shows no value instead of 0; the pipeline and stage pickers stay open when they pick a default, and a user's pick or clear in the pipeline, stage, account, contact detail and opportunity pickers marks the form changed ([4c8da9e](https://github.com/carlonicora/nja-crm/commit/4c8da9ec1dfc1a18aebf146457d6d593dcea4854))

## [1.0.3](https://github.com/carlonicora/nja-crm/compare/v1.0.2...v1.0.3) (2026-12-16)

### 🐛 Bug Fixes

* account and person saves keep their contact details and locations, a new person keeps the locations picked in the wizard, and an opportunity edit keeps its account and contacts; a check fails when a web key, a request format and a relationship name disagree ([e00a2b3](https://github.com/carlonicora/nja-crm/commit/e00a2b33054daf592c1696a695e104b84b5cbd73))

## [1.0.2](https://github.com/carlonicora/nja-crm/compare/v1.0.1...v1.0.2) (2026-12-15)

### 🚨 Tests

* the repository specs mock the two SecurityService methods the scoped-path enforcement adds and expect the parenthesised company predicate ([01a6ca7](https://github.com/carlonicora/nja-crm/commit/01a6ca7c622c07d7d07b19c00440763d5860547e))

## [1.0.1](https://github.com/carlonicora/nja-crm/compare/v1.0.0...v1.0.1) (2026-12-10)

### ♻️ Chores

* add the ESLint configuration the lint script uses ([8a22bdf](https://github.com/carlonicora/nja-crm/commit/8a22bdf03b3081f738feb01ff7bbc4335b5073ce))

## 1.0.0 (2026-12-10)

### 🚀 Features

* CRM for nestjs-neo4jsonapi + nextjs-jsonapi apps: accounts, suppliers, persons, locations, contact details, pipelines and opportunities, with their API (entities, routes, assistant descriptions) and web pages, editors and lists; an app adds its own links, tabs and texts through configuration ([e6da166](https://github.com/carlonicora/nja-crm/commit/e6da166f5b111f7ca3080a4d61aa46ef47132b1f))
