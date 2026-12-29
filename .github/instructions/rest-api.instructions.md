---
applyTo: '**/services/**/*.ts,**/*.interface.ts,**/*.mapper.ts'
description: REST API contract lookup and ICM OpenAPI specification usage
---

## ICM REST API Contract

Use only endpoints, fields, and parameters that the existing implementation or the OpenAPI specification proves.
Check the existing service and its `*.interface.ts` first; when they don't settle the question, read the specification of the ICM the PWA is configured against:

1. Determine `icmBaseURL`, `icmServer`, `icmChannel`, and `icmApplication`: the active `overrides` in `src/environments/environment.development.ts` win over the theme's environment file (`environment.b2b.ts`, `environment.b2c.ts`), which wins over `ENVIRONMENT_DEFAULTS` in `src/environments/environment.model.ts`.
   Ask which theme applies when it's unclear.
2. List the APIs and their versions: `{icmBaseURL}/{icmServer}/SMC/-/swagger/{icmChannel}/{icmApplication}/oapi.info`.
3. Download the specification of one API with `{icmBaseURL}/{icmServer}/SMC/-/swagger/{icmChannel}/{icmApplication}/oapi.yaml?apiID=<id>` and search it instead of reading it whole: a specification has several hundred KB.
4. If the configured ICM doesn't answer, use the same URLs with `https://develop.icm.intershop.de` and name the API version you used, since it can differ from the configured ICM.
5. For an API version that neither ICM provides, use the public knowledge base page `Reference - <API> REST API <version>`.
