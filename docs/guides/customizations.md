<!--
kb_guide
kb_pwa
kb_everyone
kb_sync_latest_only
-->

# Customizations

- [Set up an Intershop PWA-based Project](#set-up-an-intershop-pwa-based-project)
- [Start Customization](#start-customization)
- [Specific Concerns](#specific-concerns)
  - [Components](#components)
    - [Theme-Specific Overrides](#theme-specific-overrides)
  - [Existing Features](#existing-features)
  - [New Features](#new-features)
  - [Data](#data)
  - [NgRx](#ngrx)
  - [Testing](#testing)
  - [Styling](#styling)
  - [Static Assets](#static-assets)
  - [Dependencies](#dependencies)
  - [Cypress Tests](#cypress-tests)
- [Hints](#hints)
- [Further References](#further-references)

When customizing the PWA, always keep in mind that you may want to upgrade from time to time and will have to merge incoming changes into your codebase.
We therefore suggest not to edit existing files to a large extent and to keep them as intact as possible.
In this document we provide a couple of rules to follow.
Generally speaking:

> Keep modifications on existing files as minimal as possible!

It can be tempting to always modify existing templates, component and style files inline when doing customization.
However, when merging incoming upgrades the number of merge conflicts can possibly be large.
So, if you want to upgrade to new PWA versions later, stick to the recommendations in this guide.

If modifications to standard files seem absolutely inevitable, it is good practice to mark the customizations with some `// CUSTOMIZATION` or `<!-- CUSTOMIZATION -->` comments.
Either mark a changed line like this or use it as a beginning and end marker for added blocks.

## Set up an Intershop PWA-based Project

When initially setting up an Intershop PWA-based project, it is not advisable to clone the complete GitHub repository of the Intershop PWA.
All that is needed initially is the `master` branch, which includes the released versions of the PWA.
This can be achieved with the following Git command.

```
git clone --single-branch --branch master --origin intershop https://github.com/intershop/intershop-pwa.git project-pwa
```

This command clones only the `master` branch from the GitHub repository of the Intershop PWA with the remote name `intershop` (not `origin`, which will be needed later for the project's own remote Git repository) into a folder `project-pwa` (instead of `intershop-pwa`).

Based on this initial version of the Intershop PWA (the latest release), any project customizations can be started.

## Start Customization

The PWA uses themes which include theme-specific

- features and configurations
- overrides for certain file types (HTML, component styles and TypeScript)
- styles and static assets

To start customizing, **set a default theme** for your customization with the script

```bash
node schematics/customization/add --default <theme-prefix>
```

It will:

- add an Angular theme configuration in `angular.json` which is used to configure your individual theme. This **default** theme will be used instead of the existing B2B and B2C themes. It is possible to configure and run multiple themes next to each other, see [Guide - Themes](./themes.md).
- add the theme-prefix as the active theme in `package.json` and replace all active themes (if `--default` is used)
- add the theme-prefix-specific file `environment.<theme-prefix>.ts` which should be used for further theme configuration
- add initial style files for styling customization under `src/styles/themes/<theme-prefix>`
- add the theme-prefix to the override schematic `schematics/src/helpers/override/schema.json`
- change the project prefix for new Angular artifacts from `ish` to `custom`
- customize ESLint in `eslint.config.mjs` to support your new theme files (specifically, the `project-structure` rule)

> [!NOTE]
> If only one theme is active, PM2 will run the theme-specific SSR process in cluster mode on the default port (see [Building Multiple Themes](../guides/ssr-startup.md#building-multiple-themes)).

After that, we recommend additionally using the prefix `custom` in every component to further help identifying customized components.

```bash
$ ng g c shared/components/basket/custom-basket-display
CREATE src/app/shared/components/basket/custom-basket-display/custom-basket-display.component.ts (275 bytes)
...
```

> [!NOTE]
> The Intershop PWA project is configured to work against a publicly available Intershop Commerce Management server by default (see `environment.model.ts`).
>
> ```
> icmBaseURL: 'https://develop.icm.intershop.de',
> ```
>
> To configure your PWA project to use its own default ICM server, set the `icmBaseURL` in your projects `environment.model.ts` accordingly.
>
> Similarly, the default `icmChannel` configurations need to be adapted in your theme-specific `environment.<THEME>.ts` files.

## Specific Concerns

### Components

When **adding new functionality**, it is better to encapsulate it in **new components** that handle every aspect of the customization and just **use them in existing templates**.
That way the modifications on existing code are most often kept to a single line change only.

When **heavily customizing** existing components, it is better to **copy components** and change all references.
If 20% of the component has to be changed, it is already a good idea to duplicate it.
That way, incoming changes will not affect your customizations.
Typical hot-spots where copying is a good idea are header-related or product-detail-page-related customizations.

Copied components no longer receive the changes and bug fixes of new Intershop PWA releases.
Note the original component in a comment of the copy, and check the changes of the original when migrating, for example, with `git diff 1.0.0 1.1.0 -- src/app/shared/components/product/product-tile`.

#### Theme-Specific Overrides

The [customized webpack build](./optimizations.md) supports replacing any file with an environment suffix in front of the file extension.
If you, for example, want to customize the template `product-detail.component.html`, put your customized content in the parallel file `product-detail.component.theme.html` and run a build with `--configuration=theme`.
Then this overridden component template will be swapped in.

This also works for multiple configurations: `product-detail.component.foo.bar.baz.html` will be active for configurations `foo`, `bar` and `baz`, but not for `foobar`.

There is also a virtual theme `all` that can be used to always override a specific file.
However, the `all` theme cannot be used in combination with other themes.
If a theme-specific override is available next to an override for `all`, the specific override will be chosen.

As an example, imagine the following files/overrides exist:

```txt
  my.component.html
  my.component.all.html
  my.component.foo.html
  my.component.bar.baz.html
```

- In a build for theme `foo`, the file `my.component.foo.html` will be swapped in.
- In a build for theme `bar`, the file `my.component.bar.baz.html` will be swapped in.
- In a build for theme `foobar`, the file `my.component.all.html` will be swapped in.
- The file `my.component.html` will not be used for any builds.

Since an override replaces its original file completely, changes to the original file in new Intershop PWA releases do not reach the override.
Keep overrides as small as possible and check them when migrating, see [Check for Unintended Deviations](./migrations-how-to.md#check-for-unintended-deviations).

##### Schematic Support

You can use the `override` schematic to introduce custom theme overrides:

![override](./customizations-ng-g-override-schematic.gif)

> [!IMPORTANT]
> The different theme names must be distinct and must not be included within another theme name.
> Otherwise this can lead to problems with the replacement logic, resulting in unintended replacements being used within a theme.
> This means **intershop** and **intershop**B2B is a problematic theme name combination while `intershopB2C` and `intershopB2B` should work together without problems.

### Existing Features

When you want to **disable code** provided by Intershop, it is better to **comment it out instead of deleting** it.
This allows Git to merge changes more predictably since original and incoming passages are still similar to each other.
Commenting out should be done in the form of block comments starting a line above and ending in an additional line below the code.
Use `<!--` and `-->` for HTML and `/*` and `*/` for SCSS and TypeScript.

Some of the provided components supply **configuration parameters**, which can be used to handle customization in an easy way (i.e., disabling features or switching between them).

### New Features

When adding new independent features to the PWA, it might be a good idea to **add an extension** first.
Use the provided schematics `ng g extension <name>` to scaffold the extension.
Adding all related pages, components, models, and services there is less intrusive than adding them to the existing folder structure.
Add additional artifacts to extensions by supplying the `--extension` flag to schematics calls.

Put project-specific configuration and feature toggles of new features in the theme-specific environment file `environment.<theme-prefix>.ts` instead of the standard environment files.
Changes of the standard environment files in new Intershop PWA releases then do not conflict with your configuration, and a lost feature toggle, which only shows at runtime, is less likely.

### Data

When **adding new fields** to PWA data models, add them to interfaces and **map them as early as possible** in mapper classes to model classes.
That way, the data can be readily used on templates.
Improving and parsing improper data too late could lead to more modifications to components and templates which will be harder to upgrade later on.

### NgRx

Adding **new data** to the state should almost always exclusively be done by adding new stores in **store groups**.
Add one with `ng g store-group <group>`, and then add consecutive stores with `ng g store --feature <group> <store>`.
Keep modifications to the existing store to a minimum.
As NgRx is loosely coupled by nature, you can deactivate effects by commenting out the `@Effect` decorator.

### Testing

When modifying components, it is most likely that related test cases will fail.
If possible, use the Jest update feature **update snapshots** when adapting test cases.
When you upgrade the PWA to a new version, those snapshots will most likely have merge conflicts in them.
Here you can just accept either modification and update the test snapshots.

You can disable creating component tests by adding the following snippet to your `angular.json`:

```json
  "projects": {
    "intershop-pwa": {
      "schematics": {
        "intershop-schematics:component": {
          "skipTests": true
        }
      },
```

### Styling

Changing the styling by applying changes to SCSS files should be done in the custom theme folder `src/styles/themes/<theme-prefix>`.
This folder is created when adding a new theme, see [Start Customization](../guides/customizations.md#start-customization).
There are two approaches to apply a theme-specific styling:

- Copy only the `*.scss` files you need to change to your themes folder and adjust the file references. All files which are not overwritten in your theme will be taken from the standard, and all changes and bugfixes in these files when migrating the PWA will be applied and used in your project.
- Copy the complete set of standard `*.scss` files to your themes folder and adjust the file references. All standard changes and bugfixes to `*.scss` files will not be applied to your theme during a PWA migration.

Just putting a theme override file next to the original file in the `src/styles` folder will not lead to the expected results.
The lookup starts with the file `style.scss` in the theme-specific folder.

> [!NOTE]
> You should
>
> - not change global `*.scss` files in `src/styles` and only apply style changes in your theme folder by copying files into this folder and adjusting file references.
> - not delete the standard theme folders to prevent merge conflicts when migrating the PWA (changes in standard files but deleted in your project).

When styling is done on component level, all styling is encapsulated to exactly this component (default behavior).
On component level, theme-specific overrides for `.scss` files work as expected.

You can re-use variables from the global styling on component level by importing only the styling file that defines the theme variables, e.g.,

```
@import 'variables';
```

> [!NOTE]
> Be aware that Visual Studio Code will not resolve all import references correctly, but it still works in the build PWA version.

> [!NOTE]
> For bundled styles optimization, PurgeCSS is used. Please read [the additional documentation](./optimizations.md#purgecss) regarding the usage and configuration of PurgeCSS in the Intershop PWA.

### Static Assets

To add static assets (images, favicon, manifest file), create a theme-specific folder in `src/assets/themes/<theme-prefix>` and adjust the theme-specific references in the `*.scss` files accordingly.

The `index.html` does not support theme-specific overrides, see [Theme Specific Overrides](../guides/customizations.md#theme-specific-overrides).
For this file, any theme-specific differences are handled via [theme.service.ts](../../src/app/core/utils/theme/theme.service.ts).

### Dependencies

When updating dependencies and resolving conflicts in `package-lock.json`, always **accept Intershop's changes** first.
After that run `npm install` to regenerate the file.

### Cypress Tests

We currently do not support specific adaptions for customizing Cypress tests in projects.
In theory, the customized PWA project can re-use our Page Objects without much adaptions if the customized PWA also uses the same selectors for CSS classes and data-testing-ids.
Therefore, keep the `data-testing-id` attributes when customizing templates or copying components.
External tools that test a project before and after a migration rely on them as well.

Specs should be copied and adapted for the project to use correct demo data.
When executing tests, the test itself requires an appropriate demo server to be launched before the run.
We currently use patterns in the test name to determine the channel for which the test can be run.
For example, `login-user.b2b.b2c.e2e-spec.ts` can be run for the inSPIRED B2C and B2B channels.
The same system can be adopted for customization projects.

## Hints

- The Intershop PWA project is configured to follow consistent formatting rules.
  For a better overview of relevant changes and fewer merge efforts, it is advised to adhere to these rules during project development as well.
  For this, you need to configure your IDE accordingly.
  The appropriate Visual Studio Code configuration is part of the project.
- The Intershop PWA project configures and contains a set of linting rules that also aim to ensure a consistent code style and are intended to prevent any coding patterns that are considered problematic.
  It is advised to follow these rules in customer projects as well.
  If some rules are actually unwanted in a project, it is best to disable these configurations but keep all other checks intact and to address any violations.
- Keep the unit tests running and write new ones.
  This will also help ensure that existing functionality is not broken after a migration.
- `npm run check` should complete successfully on local development environments after a feature or bug fix or migration has finished.
  This check can be left to a CI pipeline as well, but the task should be configured in a way that meets the requirements of the project.

## Further References

- [How to do projects with Intershop PWA 1.0 and Themes](https://www.youtube.com/watch?v=qz-ONgd9qdY)
- [Performing a Migration](./migrations-how-to.md)
