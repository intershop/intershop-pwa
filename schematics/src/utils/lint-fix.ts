import { Rule } from '@angular-devkit/schematics';
import { execSync } from 'child_process';
import { once } from 'lodash';
import { join } from 'path';

import { findProjectRoot } from './filesystem';

const lintFiles: string[] = [];

const registerLintAtEnd = once((root: string) => {
  process.on('exit', () => {
    if (process.env.CI !== 'true') {
      if (lintFiles.length) {
        process.stdout.write(
          `\n${lintFiles.length} file(s) updated. Linting and formatting, this may take a while...\n`
        );
        try {
          const absolutePaths = lintFiles.map(file => join(root, file));

          // Process files in batches to avoid "command line too long" error
          const batchSize = 40; // Adjust this number if needed
          const batches = [];
          for (let i = 0; i < absolutePaths.length; i += batchSize) {
            batches.push(absolutePaths.slice(i, i + batchSize));
          }

          // Prettier runs after ESLint, since ESLint fixes like import sorting can leave unformatted code
          let lintFailed = false;
          let formatFailed = false;
          for (const batch of batches) {
            try {
              execSync(`npx eslint --fix ${batch.join(' ')}`, { cwd: root });
            } catch (error) {
              // fixable changes are still applied when eslint exits non-zero
              lintFailed = true;
              process.stderr.write(`${error}\n`);
            }
            try {
              execSync(`npx prettier --write --log-level warn ${batch.join(' ')}`, { cwd: root });
            } catch (error) {
              // files without syntax errors are still formatted when prettier exits non-zero
              formatFailed = true;
              process.stderr.write(`${error}\n`);
            }
          }
          process.stdout.write(
            lintFailed || formatFailed
              ? 'Linting and formatting finished, but reported issues for some files.\n'
              : 'Linting and formatting finished.\n'
          );
        } catch (error) {
          process.stderr.write(`Linting and formatting failed: ${error}\n`);
        }
      }
    } else {
      console.log('LINTING skipped for CI=true');
    }
  });
});

export function applyLintFix(): Rule {
  return tree => {
    // do nothing for option --dry-run
    if (process.argv.some(arg => arg === '--dry-run')) {
      return;
    }
    // Only include files that have been touched.
    tree.actions
      .filter(action => action.kind !== 'd')
      .map(action => action.path.substring(1))
      .filter(path => path.endsWith('.ts') || path.endsWith('.html'))
      .forEach(file => {
        if (!lintFiles.includes(file)) {
          lintFiles.push(file);
        }
      });

    registerLintAtEnd(findProjectRoot());
  };
}
