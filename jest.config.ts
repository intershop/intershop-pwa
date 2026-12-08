/* eslint-disable @typescript-eslint/no-require-imports */
import type { Config } from 'jest';
import { createCjsPreset } from 'jest-preset-angular/presets/index.js';

const fs = require('fs');

const { pathsToModuleNameMapper } = require('ts-jest');

const tsConfig = require('comment-json').parse(fs.readFileSync('./tsconfig.json', { encoding: 'utf-8' }));

const esModules = ['lodash-es/.*', 'uuid', 'rxjs', '@angular/common/locales/.*\\.js$', '.*\\.mjs$'];

const preset = createCjsPreset({ testEnvironment: 'jest-preset-angular/environments/jest-jsdom-env' });

export default {
  globals: {
    SSR: false,
  },
  ...preset,
  transform: {
    // downlevel native async/await like the Angular CLI does for zone.js apps, so fakeAsync can track router navigation
    'node_modules[\\\\/]@angular[\\\\/]router[\\\\/].+\\.mjs$': [
      'babel-jest',
      {
        configFile: false,
        babelrc: false,
        plugins: ['@babel/plugin-transform-async-to-generator', '@babel/plugin-transform-modules-commonjs'],
      },
    ],
    ...preset.transform,
  },
  testRunner: 'jest-jasmine2',
  maxWorkers: process.env.JEST_MAX_WORKERS || '75%', // keep some cpu for moving the mouse
  // recycle workers with growing memory, otherwise the GitHub runner runs out of memory
  workerIdleMemoryLimit: '512MB',
  roots: ['src', 'projects'],
  setupFilesAfterEnv: ['<rootDir>/src/setupJest.ts'],
  transformIgnorePatterns: [`node_modules/(?!${esModules.join('|')})`],
  modulePaths: [tsConfig.compilerOptions.baseUrl],
  moduleNameMapper: {
    ...pathsToModuleNameMapper(tsConfig.compilerOptions.paths, { prefix: '<rootDir>' }),
  },
  snapshotSerializers: [
    './src/jest-serializer/AngularHTMLSerializer.js',
    './src/jest-serializer/CategoryTreeSerializer.js',
    './src/jest-serializer/NgrxActionSerializer.js',
    './src/jest-serializer/NgrxActionArraySerializer.js',
  ],
  dependencyExtractor: '<rootDir>/jest.dependency-extractor.js',
} satisfies Config;
