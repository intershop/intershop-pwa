# API Rules

These rules apply to tasks that concern a backend API, its endpoints, data models, or its connection to this application.

| API            | Local specifications              | PWA integration                                                                                                           |
| -------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ICM REST API   | [`icm/`](./icm/README.md)         | `src/app/core/services/api/api.service.ts` and the services in `src/app/core/services/`                                   |
| SPARQUE.AI API | [`sparque/`](./sparque/README.md) | `src/app/core/services/sparque-*/`, `src/app/core/models/sparque-*/`, [SPARQUE.AI guide](../../docs/guides/sparque-ai.md) |

Treat the specification folder of an API as the authoritative local source.
Determine the files and formats actually present before relying on specific file names, specifications, or structures.
The folders are empty in the standard PWA: projects place the OpenAPI specifications of their backend version there.

## Before Every API Change

- Check the relevant specification files.
  Look in particular for endpoint descriptions, examples, schemas, authentication details, and version information.
- Examine the existing Angular patterns of the project for HTTP calls, services, types, interceptors, configuration, and tests.
  Follow the existing conventions.
- Clarify from the sources which API version, method, route, parameters, headers, request and response formats, and error cases are relevant for the task.
- When something is unclear, name the affected specification files and ask before turning unproven API assumptions into code.

## Binding Rules

- Use only endpoints, fields, parameters, headers, authentication methods, limits, error codes, and API versions that the specification or the existing implementation proves.
- Treat the local specification as the source of truth.
  When it contradicts the existing implementation, point out the conflict and let the user decide.
- When information is missing or documents contradict each other, describe the uncertainty and ask.
- Reuse existing types or generated API types; search for them before creating new type definitions.
- Use the existing project configuration and safe procedures for credentials.
- Ask before adding dependencies or changing authentication or architecture decisions.
- Call production APIs only when explicitly requested and safely configured.

## Implementation Procedure

Before the change, summarize briefly:

- which local API source you used
- which documented API contract applies to the task
- which existing project patterns you want to reuse
- which uncertainties or missing details remain

Implement only after the essential uncertainties are clarified.
Consider documented error cases, loading and empty states, and safe handling of sensitive data.
Add or update matching tests and run the relevant checks (see [working rules](../working-rules.md)).

## Transparency in the Answer

After the work, name the most important changed files and the tests actually run.
Back API statements with the concrete specification files.
Mark explicitly when a behavior could not be proven from the local documentation.

## SPARQUE: Wrapper or API

SPARQUE offers the SPARQUE API Wrapper and the SPARQUE API itself.
When it is unclear which one to use for an endpoint, follow the implementation in the standard PWA and ask when the contract stays open.
