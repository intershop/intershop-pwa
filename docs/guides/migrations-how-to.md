<!--
kb_guide
kb_pwa
kb_everyone
kb_sync_latest_only
-->

# Performing a Migration

- [Migration Toolkit](#migration-toolkit)
- [Preparation](#preparation)
- [Choose an Import Approach](#choose-an-import-approach)
  - [Range Cherry Pick of New Release Commits](#range-cherry-pick-of-new-release-commits)
  - [Rebase Commits of New Release](#rebase-commits-of-new-release)
  - [Merge the New Release in its Entirety](#merge-the-new-release-in-its-entirety)
- [After Importing the Changes](#after-importing-the-changes)
  - [Install Dependencies](#install-dependencies)
  - [Run the Provided Migration Schematics](#run-the-provided-migration-schematics)
    - [Migrations Added in Later Releases](#migrations-added-in-later-releases)
  - [Verify the Project](#verify-the-project)
  - [Check for Unintended Deviations](#check-for-unintended-deviations)
- [Troubleshooting](#troubleshooting)
  - [Migrating Across Several Releases](#migrating-across-several-releases)
  - [Release Commits Already in the Project](#release-commits-already-in-the-project)
  - [Resolving Conflicts](#resolving-conflicts)
  - [Silent Regressions](#silent-regressions)
- [Further References](#further-references)

Integrating changes of new Intershop PWA releases into a customized PWA project (migration) is done with Git tooling.
If you follow the guidelines in this chapter, the updating process should run without major problems.

## Migration Toolkit

The [Intershop PWA Migration Toolkit](https://github.com/intershop/intershop-pwa-migration-toolkit) automates the approach of this guide for customized projects, on Windows, Linux, and macOS.
It is a separate project because it runs next to your project instead of inside it, works for projects on any Intershop PWA release, and always applies the newest migration tooling, regardless of the release your project is based on.

The toolkit adds the following to the manual steps of this guide:

- It determines the release your project is really based on, also when earlier releases were integrated by cherry-picking single commits.
- It cherry-picks the release commits release by release, leaves out commits already in your project, and resolves conflicts in `package-lock.json` and localization files without overlapping keys automatically.
- It runs the [migration schematics](#run-the-provided-migration-schematics) of each release from the newest Intershop PWA release, including [migrations added in later releases](#migrations-added-in-later-releases).
- It runs the [deviation checks](#check-for-unintended-deviations), compares custom themes with the theme they were copied from, and lists the files to check for [silent regressions](#silent-regressions).
- It regression tests the storefront before and after the migration and compares the results.
- It provides skills for AI agents (Claude Code, GitHub Copilot) that guide them through planning, conflict resolution, review, and regression testing.

To use it, clone the latest [release](https://github.com/intershop/intershop-pwa-migration-toolkit/releases) of the toolkit next to your project, install it, and point it to your project.

The toolkit's [README](https://github.com/intershop/intershop-pwa-migration-toolkit#readme) describes the requirements, the agent setup, and the conflict handling.
What changed in a release and which manual steps it needs remains documented in the [Migration Notes](./migrations.md), which apply with and without the toolkit.

## Preparation

Read the [migrations.md](./migrations.md) and the [CHANGELOG.md](../../CHANGELOG.md), especially the 'BREAKING CHANGES' section, as the first step before any migration.

> [!TIP]
> The [Intershop Academy](https://public.academy.intershop.com/plus/catalog) (free registration required) offers migration‑related video tutorials in the _Progressive Web App_ category.

Begin any migration by adding the Intershop PWA GitHub repository as an additional remote if this is not already the case.

```
git remote add intershop https://github.com/intershop/intershop-pwa.git
```

Afterward, fetch the new release tags of the `intershop` remote.

```
git fetch intershop 'refs/tags/*:refs/tags/*'
```

## Choose an Import Approach

For importing changes from the current release, you can use different approaches.
The recommended approach is the range cherry pick: it imports the release commits one by one into a branch of your project, so merge conflicts arise in the context of a single Intershop PWA commit.

### Range Cherry Pick of New Release Commits

For the range `git cherry-pick` approach, create a new branch based on the current project's main development branch.
Name it, for example, `migration_to_1.1`.

```
git checkout -b migration_to_1.1
```

Now, the Git commits of the new Intershop PWA release will be cherry-picked into this migration branch.

To do so, provide the desired commit range by using the Intershop PWA version tags, for example, `1.0.0` to `1.1.0`.
(Since the end tag is a merge commit, it leads to an error at the end of the cherry pick.
To prevent this, use only the commits up to the second parent with `^2`).
If there are any problems with the tags, using the specific commit SHAs should always work.
The `-x` option adds the SHA of the original Intershop PWA commit to each commit message, which helps to look up the commit context later.

```
git cherry-pick -x 1.0.0..1.1.0^2
```

Now each commit of the new Intershop PWA release is applied to the custom project context.
If any merge conflicts arise, they occur within the specific Intershop PWA commit context and should be mergeable with the information and diff provided for this commit in the GitHub repository.

If merge conflicts need to be resolved, it is advisable to disable any pre-commit hooks during the migration.
For this purpose, set `HUSKY=0` as environment variable.

After successfully going through the range, cherry-pick (with `git commit` and `git cherry-pick --continue` after each resolved merge conflict), an `npm install` will probably be required, and you need to check whether the project code still works as expected.
Starting the server or running `npm run check` are good basic tests for that.

### Rebase Commits of New Release

As an alternative with the same result, you can rebase the release commits onto your project.

For the `git rebase --onto` approach, create a new branch based on the release tag of the Intershop PWA you want to migrate to.
Name it, for example, `migration_to_1.1`.

```
git checkout -b migration_to_1.1 1.1.0
```

Now the branch with the Git commits of the new Intershop PWA release will be rebased onto the current project's main development branch.

To do so, provide the branch name of the target branch to rebase onto.
In addition, a commit is needed where the current migration branch is to be "cut off".
This is usually the current version tag of the Intershop PWA used in the custom project, for example, `1.0.0`.
If there are any problems with the tag, using the specific commit SHAs should always work.

```
git rebase --onto develop 1.0.0
```

Now each commit of the new Intershop PWA release is applied to the custom project context.
If any merge conflicts arise, they occur within the specific Intershop PWA commit context and should be mergeable with the information and diff provided for this commit in the GitHub repository.

If merge conflicts need to be resolved, it is advisable to disable any pre-commit hooks during the migration.
For this purpose, set `HUSKY=0` as environment variable.

After successfully going through the rebase onto (with `git rebase --continue` after each resolved merge conflict), an `npm install` will probably be required, and you need to check whether the project code still works as expected.
Starting the server or running `npm run check` are good basic tests for that.

### Merge the New Release in its Entirety

This is also a possible way to migrate your custom project to the latest version of the Intershop PWA, but you will have to resolve all potentially appearing conflicts at once and without the specific commit context.

Add the Intershop PWA GitHub repository as a second remote in your project and `git merge` the release branch.

> [!NOTE]
> This is the least recommended way of integrating Intershop PWA changes into a customized project.

## After Importing the Changes

Once all release commits have been imported, finalize the migration with the following steps.

### Install Dependencies

Whenever the import modified `package.json` or `package-lock.json`, regenerate the installed modules.

```
npm install
```

> [!TIP]
> In case of problems with `npm install` during or at the end of a migration, replace the `package-lock.json` of your project with the original one from the Intershop PWA (the one fitting to the last migration commit), delete the `node_modules` folder and run `npm install` again.
> This is the most reliable way to get a working set of dependencies again, including the changes that meet your project-specific dependencies.

### Run the Provided Migration Schematics

Some Intershop PWA releases ship automated migrations that adapt project-specific files that cannot be updated through the Git merge alone (for example, theme override files).
Run the migration script by providing the Intershop PWA version you migrate `from` and the version you migrate `to`.
All migrations registered for that version range are then executed automatically:

```
ng update intershop-schematics --migrate-only --from=<from-version> --to=<to-version>
```

For example, when migrating from `11.0.0` to `12.0.0`:

```
ng update intershop-schematics --migrate-only --from=11.0.0 --to=12.0.0
```

> [!NOTE]
> `ng update` requires a clean working tree.
> Commit the imported changes first, or append `--allow-dirty` to run the migration alongside uncommitted changes.

#### Migrations Added in Later Releases

Migration schematics for older releases can be added with later Intershop PWA releases.
`ng update` only runs the migrations of the schematics your project contains, so such migrations are not available there.
Their availability is noted with the respective release in the [Migration Notes](./migrations.md).

To run them, check out a current Intershop PWA version next to your project and run `npm install` there, which builds the schematics.
Then run the migrations by name from your project folder, using a relative path to that checkout:

```
ng g ../intershop-pwa/schematics/dist/migrations/migrations.json:<migration-name>
```

When migrating across several releases, run the migrations of each release after integrating its changes.

### Verify the Project

Run the combined check to format the code, auto-fix lint issues, compile, build, and execute the tests.

```
npm run check
```

Resolve any remaining lint violations and test failures.
Failing component snapshots can usually be updated (see [Testing](#testing)).

### Check for Unintended Deviations

A green build does not prove that the merge kept all intended changes.
Compare which files deviate from the Intershop PWA before and after the migration, for example, when migrating from `1.0.0` to `1.1.0`:

```
git diff --name-only 1.0.0 develop
git diff --name-only 1.1.0 migration_to_1.1
```

The first command lists the files your project customized before the migration, the second one the files deviating from the new release.
A file that only appears in the second list was changed unintentionally during the conflict resolution.
Restore it from the release with `git checkout 1.1.0 -- <file>` unless the deviation is intended.
A file that only appears in the first list lost its customization; check whether the new release made it obsolete.

Theme overrides (see [Theme-Specific Overrides](./customizations.md#theme-specific-overrides)) replace their original file completely, so changes of the new release to the original file do not reach the override.
List the overrides whose original file changed with the release and apply these changes to the overrides:

```
node scripts/check-theme-overrides.mjs 1.0.0 1.1.0
```

If your project does not contain the script yet, run it from the current Intershop PWA checkout described in [Migrations Added in Later Releases](#migrations-added-in-later-releases):

```
node ../intershop-pwa/scripts/check-theme-overrides.mjs 1.0.0 1.1.0
```

## Troubleshooting

### Migrating Across Several Releases

Migrate one release at a time: import the commits of a release, then install the dependencies, run the migration schematics of that release, verify the project and commit the result before importing the next release.
Each release's migration notes and schematics assume the code of the previous release.

### Release Commits Already in the Project

Projects that cherry-picked single Intershop PWA commits earlier already contain some commits of the release range.
List the commits of the range that are not yet part of your project with `git cherry`; commits marked with `-` are already contained with identical changes.

```
git cherry -v develop 1.1.0^2 1.0.0
```

Cherry-picking such commits again results in empty commits or conflicts.
With Git 2.45 or newer, `git cherry-pick -x --empty=drop 1.0.0..1.1.0^2` skips commits that become empty.

### Resolving Conflicts

During a cherry-pick, `--ours` refers to your migration branch and `--theirs` to the Intershop PWA commit being applied.
The same applies to the rebase approach of this guide, since it replays the Intershop PWA commits onto your project branch.
Check the result after `git checkout --ours <file>` or `git checkout --theirs <file>` to avoid resolving a file to the wrong side.

For `package-lock.json`, take the version of the Intershop PWA commit and regenerate it with `npm install` after the import (see [Install Dependencies](#install-dependencies)).
For files you never customized, take the version of the Intershop PWA commit completely.
Files that changed fundamentally with an Angular update, like `server.ts`, are easier to resolve by taking the Intershop PWA version and reapplying your customizations.

### Silent Regressions

Some lost customizations do not break the build or the tests but only show at runtime.
After resolving conflicts in the following files, compare them to the version before the migration:

- environment files (`src/environments/*.ts`), for example, custom feature toggles in the `features` array
- localization files (`src/assets/i18n/*.json`), which need both the new Intershop PWA keys and your custom keys
- modules and routes that integrate custom extensions, for example, `shared.module.ts` or the routing modules
- deployment configuration, like `docker-compose.yml` or NGINX settings

```
git diff develop migration_to_1.1 -- src/environments src/assets/i18n
```

## Further References

- [How to do projects with Intershop PWA 1.0 and Themes](https://www.youtube.com/watch?v=qz-ONgd9qdY)
- [Migration Notes](./migrations.md)
- [Intershop PWA Migration Toolkit](https://github.com/intershop/intershop-pwa-migration-toolkit)
