/**
 * Lists theme override files whose original file changed between two Git references, e.g. two release tags.
 * Overrides replace their original completely, so changes of the original have to be applied to them manually.
 *
 * usage: node scripts/check-theme-overrides.mjs <from-ref> [<to-ref>]
 */
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import { basename } from 'path';

const [from, to = 'HEAD'] = process.argv.slice(2);
if (!from) {
  console.error('usage: node scripts/check-theme-overrides.mjs <from-ref> [<to-ref>]');
  process.exit(1);
}

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 })
    .split('\n')
    .filter(Boolean);

// themes are the build configurations of the main project, as in templates/webpack/webpack.custom.ts
const angularJson = JSON.parse(fs.readFileSync('angular.json', { encoding: 'utf-8' }));
const mainProject = Object.values(angularJson.projects).find(project => project.root === '');
const themes = [
  ...Object.keys(mainProject.architect.build.configurations).filter(
    config => !['development', 'production'].includes(config)
  ),
  'all',
];

const files = git('ls-files');
const overrides = files
  .filter(file => ['html', 'scss', 'ts'].some(ext => file.endsWith(ext)) && !file.endsWith('.spec.ts'))
  .map(file => ({ file, original: themes.reduce((name, theme) => name.replace(`.${theme}.`, '.'), file) }))
  .filter(({ file, original }) => original !== file && themes.some(theme => basename(file).includes(`.${theme}.`)));

const changes = new Map(
  git('diff', '--name-status', '--no-renames', from, to).map(line => {
    const [status, path] = line.split('\t');
    return [path, status];
  })
);

const changed = overrides.filter(({ original }) => changes.has(original));
if (!changed.length) {
  console.log(`no theme override is affected by changes between ${from} and ${to}`);
  process.exit(0);
}

console.log(`theme overrides affected by changes between ${from} and ${to}:\n`);
changed.forEach(({ file, original }) => {
  if (changes.get(original) === 'D') {
    console.log(`${file}\n  original ${original} was removed, the override is no longer used\n`);
  } else {
    console.log(`${file}\n  original changed, review with: git diff ${from} ${to} -- ${original}\n`);
  }
});
