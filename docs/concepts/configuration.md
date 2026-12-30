<!--
kb_concepts
kb_pwa
kb_everyone
kb_sync_latest_only
-->

# Configuration

- [Ways of Configuring Angular Applications](#ways-of-configuring-angular-applications)
  - [Angular CLI Environments](#angular-cli-environments)
  - [Node.js Environment Variables](#nodejs-environment-variables)
  - [NgRx Configuration State](#ngrx-configuration-state)
  - [URL Parameters](#url-parameters)
- [Different Levels of Configuration Settings](#different-levels-of-configuration-settings)
  - [Build Settings](#build-settings)
  - [Deployment Settings](#deployment-settings)
  - [Runtime Settings](#runtime-settings)
  - [Configurations REST Resource](#configurations-rest-resource)
- [ICM Endpoint Configuration](#icm-endpoint-configuration)
  - [Setting the Base URL](#setting-the-base-url)
  - [Settings for Channels and Applications](#settings-for-channels-and-applications)
- [Feature Toggles](#feature-toggles)
  - [Available Feature Toggles](#available-feature-toggles)
  - [Configuring Features](#configuring-features)
  - [Programmatically Switching Features](#programmatically-switching-features)
  - [Unit Testing with Feature Toggles](#unit-testing-with-feature-toggles)
- [Locale Configuration](#locale-configuration)
  - [Setting Default Locale](#setting-default-locale)
  - [Extend Locales](#extend-locales)
  - [Language Cookie](#language-cookie)
- [Further References](#further-references)

In a complex application like the Intershop Progressive Web App, there are multiple ways and kinds of configuration.
The complexity increases if you consider that the communication with Intershop Commerce Management has to be coordinated as well.
In addition, the PWA, when run with Angular SSR, consists of a server-side and a client-side application.

## Ways of Configuring Angular Applications

> [!WARNING]
> If available, always prefer configuration via system environment variables and running the PWA with server-side rendering.

### Angular CLI Environments

The standard way of configuring an Angular Application is managing multiple environment files that are part of the project's source tree, usually located in _src/environments_.
To choose one configuration, you have to supply the parameter when building the Angular Application.
See [Guide - Building and Running Server-Side Rendering](../guides/ssr-startup.md) and [Configuring Application Environments](https://angular.dev/tools/cli/environments#configure-environment-specific-defaults) for further information.

Do not access properties supplied with environment files directly in artifacts.
Instead, provide them via `InjectionTokens` to be used in components, pipes, or services.
Standard `InjectionTokens` are defined in [`injection-keys.ts`](../../src/app/core/configurations/injection-keys.ts).
Use this file to create new keys for the standard PWA; project customizations should create their own file next to it.

First, extend the [`environment.model`](../../src/environments/environment.model.ts) to support your new property.
Then, define an `InjectionToken` that can be used to access a certain property later on:

```typescript
export const PROPERTY = createEnvironmentInjectionToken('property');
```

The new token is automatically initialized with the default value from the Angular CLI environment files.
To override it in tests, you can provide it in the `TestBed` configuration.

To inject the property with dependency injection, use the helper [`InjectSingle`](../../src/app/core/utils/injection.ts) to properly inherit type information:

```typescript
import { Inject } from '@angular/core'

import { PROPERTY } from 'ish-core/configurations/injection-keys'
import { InjectSingle } from 'ish-core/utils/injection';

...

constructor(@Inject(PROPERTY) private property: InjectSingle<typeof PROPERTY>)
```

As can be seen here, only build-time and deploy-time configuration parameters can be supplied this way.

### Node.js Environment Variables

When running the application in Angular SSR mode within a _Node.js_ environment, you can additionally access the process environment variables via _process.env_.
This method provides a way to configure the application at deploy time, e.g., when using Docker images.
Configuration can then be consumed and passed to the client side via state transfer using Angular's [TransferState](https://angular.dev/api/core/TransferState).

To introduce a new `TransferState` key, add it to the [`state-keys.ts`](../../src/app/core/configurations/state-keys.ts).

```typescript
export const NEW_KEY = makeStateKey<string>('newKey');
```

The actual transfer is handled by the [`app.server.module.ts`](../../src/app/app.server.module.ts) where the mapping of the environment variable is done.

Accessing the transferred state in a service or a component is done as follows:

```typescript
import { NEW_KEY } from 'ish-core/configurations/state-keys';

newKey string;

constructor(private transferState: TransferState) {}

if (!SSR) {
  this.newKey = this.transferState.get<string>(NEW_KEY, 'default value');
}
```

### NgRx Configuration State

The previous ways were mainly handling deployment- or build-time-related means to configure an Angular application.
All further configuration that has some kind of runtime flexibility, especially configuration that is retrieved via REST calls from the ICM, has to be handled in the NgRx store and to be used throughout the application with selectors.
Effects and actions should be used to manipulate those settings.

### URL Parameters

A configuration effect (NgRx) for listening to route parameters when initially visiting the page has been composed.
This provides the most flexible way of configuring the application at runtime.

## Different Levels of Configuration Settings

### Build Settings

Build-time configuration properties are managed in the _angular.json_ configurations.

In general, properties available at build time can only be supplied by Angular CLI environments (see above).

### Deployment Settings

Deployment settings do not influence the build process and, therefore, can be set in more flexible manners.
The main criteria of this category is the fact that deployment settings do not change during runtime.
The most common way of supplying them can be implemented by using Angular CLI environment files and `InjectionTokens` for distribution throughout the application's code.

An example for this kind of settings are breakpoint settings for the different device classes of the application touch points.

Deployment settings can also be set by using `TransferState` to use environment variables of the deployment for the configuration of the application.

### Runtime Settings

The most flexible kind of settings, which can also change when the application runs, are runtime settings.
Angular CLI environment files cannot provide a way to handle those.
Only the NgRx store can do that.
Thus, only NgRx means should be used to supply them.
Nevertheless, default values can be provided by environment files and can later be overridden by system environment variables.

Everything managed in the NgRx state is accumulated on the server side and sent to the client side with the initial HTML response.

To access these properties, use the [`StatePropertiesService`](../../src/app/core/utils/state-transfer/state-properties.service.ts), which takes care of retrieving the configuration either from the configuration state, an environment variable, or the _environment.ts_ (in that order).

### Configurations REST Resource

ICM provides a Configurations REST resource - `/configurations` - that is supposed to provide all relevant runtime configurations that can be defined in the ICM back office and are required to configure a REST client as well.
This includes service configurations, locales, basket preferences, etc.

The ICM configurations information can be accessed through the [`getServerConfigParameter`](../../src/app/core/store/core/server-config/server-config.selectors.ts) selector.

## ICM Endpoint Configuration

### Setting the Base URL

At first, the PWA has to be connected with the corresponding ICM.
This can be done by modifying environment files or by setting the environment variable `ICM_BASE_URL` for the process running the _Node.js_ server.
The latter is the preferred way.
See also [Guide - Building and Running Server-Side Rendering](../guides/ssr-startup.md).

Independent of where and how you deploy the Angular SSR application, be it in a Docker container or plain, running on Azure, with or without service orchestrator, setting the base URL provides the most flexible way of configuring the PWA.
Refer to the documentation for mechanisms of your environment on how to set and pass environment variables.

### Settings for Channels and Applications

Use the properties `icmChannel` and `icmApplication` in the Angular CLI environment or the environment variables `ICM_CHANNEL` and `ICM_APPLICATION` to statically direct one deployment to a specific REST endpoint of the ICM.

## Feature Toggles

To activate additional functionality, the concept of feature toggles is used throughout the application.
For instance, there is no general distinction between B2B and B2C applications.
Each setup can define specific features at any time.
Of course, the ICM server must supply appropriate REST resources to leverage functionality.

### Available Feature Toggles

| Feature Toggle               | Description of Enabled Feature                                                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| compare                      | Product compare feature (additional configuration via `dataRetention` configuration options)                                                    |
| contactUs                    | Allow the user to contact the website provider via a contact web form                                                                           |
| extraConfiguration           | Fetch extra configuration information from _Configuration_ CMS component for [configurable themes](../guides/themes.md#configurable-theme) etc. |
| geo                          | Generative Engine Optimization (GEO) integration                                                                                                |
| onePageCheckout              | Display all checkout steps (addresses, shipping, payment, review) on a single page                                                              |
| productNotifications         | Product notifications feature for price and in stock notifications                                                                              |
| rating                       | Display product ratings                                                                                                                         |
| recently                     | Display recently viewed products (additional configuration via `dataRetention` configuration options)                                           |
| saveLanguageSelection        | Save the user's language selection and restore it after PWA load                                                                                |
| stickyHeader                 | Display sticky header                                                                                                                           |
| storeLocator                 | Display physical stores and their addresses                                                                                                     |
| **B2B Features**             |                                                                                                                                                 |
| businessCustomerRegistration | Create business customers on registration                                                                                                       |
| costCenters                  | Cost center feature                                                                                                                             |
| orderTemplates               | Order template feature                                                                                                                          |
| punchout                     | Punchout feature                                                                                                                                |
| quickorder                   | Quick order page and direct add to cart input                                                                                                   |
| quoting                      | Quoting feature                                                                                                                                 |
| **B2C Features**             |                                                                                                                                                 |
| guestCheckout                | Allow unregistered guest checkout                                                                                                               |
| wishlists                    | Wishlist product list feature                                                                                                                   |
| **Third-party Integrations** |                                                                                                                                                 |
| copilot                      | Intershop Copilot integration for embedded chatbot (requires an additional `copilot` configuration)                                             |
| copilotEmbedded              | Copilot Embedded integration with a PWA-owned chat page (requires a `copilotEmbedded` configuration, chat retention via `dataRetention`)        |
| maps                         | Google Maps integration for locating stores (used with the `storeLocator` feature, additional configuration via `gmaKey`)                       |
| tracking                     | Google Tag Manager tracking (additional configuration via `gtmToken`)                                                                           |
| **ICM compatibility**        |                                                                                                                                                 |
| legacyEncoding               | Use URL resource encoding for ICM 7.10 and ICM 11                                                                                               |

### Configuring Features

The configuration of features can be done statically by the Angular CLI environment property `features` (string array) or the environment parameter `FEATURES` (comma-separated string list).
To configure it dynamically, use the PWA URL parameter `features` (comma-separated string list) during URL rewriting in the reverse proxy (see [Concept - Multi-Site Handling][concept-multi-site]).

### Programmatically Switching Features

Various means to activate and deactivate functionality based on feature toggles are supplied.

**Guard**

Add the Guard as `canActivate` to the routing definition.
Additionally, you have to supply a `data` field called `feature`, containing a string that determines for which feature the route should be active.
If the feature is deactivated, the user is sent to the error page on accessing.

```typescript
const routes: Routes = [
  {
    path: 'quote',
    loadChildren: ...,
    canActivate: [featureToggleGuard],
    data: { feature: 'quoting' },
  },
...
```

**Directive**

```html
<ish-product-add-to-compare *ishFeature="'compare'"> ...</ish-product-add-to-compare>
```

**Pipe**

```html
@if ('compare' | ishFeature) {
<ish-product-add-to-compare> ...</ish-product-add-to-compare>
}
```

**Service**

```typescript
@Injectable({ providedIn: 'root' })
export class SomeService {
  constructor(private featureToggleService: FeatureToggleService) {}
...
    if (this.featureToggleService.enabled('quoting')) {
...
}
```

### Unit Testing with Feature Toggles

With Version 0.21, [`FeatureToggleModule.forTesting`][feature-toggle-module] was introduced, which provides a shallow implementation for testing with feature toggles not depending on the state management.
Use it in the `imports` of the `TestBed` declaration of the unit test.
Switching features in tests can be triggered by calling [`FeatureToggleModule.switchTestingFeatures`][feature-toggle-module] with a new set of activated feature toggles.

[feature-toggle-module]: ../../src/app/core/feature-toggle.module.ts

## Locale Configuration

### Setting Default Locale

The default locale is set by providing `LOCALE_ID` in the [`InternationalizationModule`](../../src/app/core/internationalization.module.ts) using BCP 47 format, e.g., `'de-DE'`:

```typescript
{ provide: LOCALE_ID, useValue: 'de-DE' },
```

At runtime, the `SSR_LOCALE` transfer state key can override the default locale when running with server-side rendering.
To set the default locale dynamically, use the URL parameter `lang` when rewriting the URL in the reverse proxy (see [Concept - Multi-Site Handling][concept-multi-site]).

The `fallbackLocales` property in the Angular CLI environment files defines the available translations when there is no connection to the server.
These locales correspond to the local translation files shipped with the application (e.g., `src/assets/i18n/en_US.json`) and ensure the translation functionality works even if the ICM REST API is unavailable.

### Extend Locales

To add languages other than English, German, or French:

1. Add the locale to the ICM channel configuration.

2. Create a new JSON mapping file with all translations, e.g., `src/assets/i18n/nl_NL.json`.

<!-- spell-checker: words Niederländisch -->

3. (optional) Add the new language switch translation keys to the existing locale files, for example to `de_DE.json`:

   ```json
   "locale.nl_NL.long": "Niederländisch",
   "locale.nl_NL.short": "nl",
   ```

4. (optional) Add the locale-specific currency override to the environment files under `src/environments`, e.g.,

   ```typescript
   localeCurrencyOverride: {
     ...
     nl_NL: 'EUR',
   },
   ```

5. Import the Angular locale data in the [`InternationalizationModule`](../../src/app/core/internationalization.module.ts):

   ```typescript
   import localeNl from '@angular/common/locales/nl';
   ```

6. Register the locale data in the module constructor using `registerLocaleData`:

   ```typescript
   registerLocaleData(localeNl);
   ```

7. Add the new locale to the `LOCAL_TRANSLATIONS` provider in the [`InternationalizationModule`](../../src/app/core/internationalization.module.ts):

   ```typescript
   providers: [
     {
       provide: LOCAL_TRANSLATIONS,
       useValue: {
         useFactory: (lang: string) => {
           switch (lang) {
             // other locale JSON imports
             case 'nl_NL':
               return import('../../assets/i18n/nl_NL.json');
           }
         },
       },
     },
   ];
   ```

### Language Cookie

If the feature toggle `saveLanguageSelection` is enabled, the selected language is saved as a browser cookie and restored after the PWA has loaded.

> [!NOTE]
> If SSR is disabled in nginx (resulting in client-side rendering (CSR) mode) and the language is not part of the URL configured in the multi-site configuration, the `saveLanguageSelection` feature toggle is not supported.

## Further References

- [Concept - Multi-Site Handling][concept-multi-site]
- [Guide - Building and Running Server-Side Rendering](../guides/ssr-startup.md)
- [Guide - Building and Running nginx Docker Image](../guides/nginx-startup.md)

[concept-multi-site]: ./multi-site-handling.md
