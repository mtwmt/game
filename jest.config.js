const { createCjsPreset } = require('jest-preset-angular/presets');

/** @type {import('jest').Config} */
module.exports = {
  ...createCjsPreset({
    // preset 預設的 'jsdom' 需要另裝 jest-environment-jsdom；改用 preset 內建、吃專案 jsdom 的環境
    testEnvironment: 'jest-preset-angular/environments/jest-jsdom-env',
  }),
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.spec.ts'],
  setupFilesAfterEnv: ['<rootDir>/setup-jest.ts'],
  collectCoverageFrom: ['src/app/**/*.ts', '!src/app/**/*.spec.ts'],
  coverageDirectory: 'coverage',
};
