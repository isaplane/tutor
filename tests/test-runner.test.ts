import assert from 'node:assert/strict';
import { posix, win32 } from 'node:path';
import { test } from 'node:test';
import { compiledTestFiles } from '../tools/phase1/test-paths';

test('test runner maps Windows glob paths to separate compiled files, including spaces', () => {
  assert.deepEqual(compiledTestFiles([
    'tests\\plugin.test.ts',
    'tests\\storage.test.ts',
    'tests\\path with spaces.test.ts',
  ], win32), [
    'work\\tests\\plugin.test.cjs',
    'work\\tests\\storage.test.cjs',
    'work\\tests\\path with spaces.test.cjs',
  ]);
});

test('test runner maps POSIX glob paths to separate compiled files, including spaces', () => {
  assert.deepEqual(compiledTestFiles([
    'tests/plugin.test.ts',
    'tests/storage.test.ts',
    'tests/path with spaces.test.ts',
  ], posix), [
    'work/tests/plugin.test.cjs',
    'work/tests/storage.test.cjs',
    'work/tests/path with spaces.test.cjs',
  ]);
});
