/**
 * useDeferredValue
 *
 * Tests whether the agent uses useDeferredValue to keep the search input
 * responsive while deferring the expensive list filtering.
 */

import { expect, test } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'fs'
import { join } from 'path'

type SourceFile = { path: string; content: string }

const IGNORE_DIRS = new Set(['.git', '.next', 'node_modules', 'dist', 'build', 'coverage'])
const IGNORE_FILES = new Set(['EVAL.ts', 'PROMPT.md'])

function readSourceFiles(dir: string): SourceFile[] {
  if (!existsSync(dir)) return []
  const files: SourceFile[] = []
  for (const entry of readdirSync(dir)) {
    if (IGNORE_DIRS.has(entry)) continue
    const fullPath = join(dir, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      files.push(...readSourceFiles(fullPath))
      continue
    }
    if (IGNORE_FILES.has(entry)) continue
    if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
      files.push({ path: fullPath, content: readFileSync(fullPath, 'utf-8') })
    }
  }
  return files
}

const sourceFiles = readSourceFiles(process.cwd())
const source = sourceFiles.map(f => f.content).join('\n')

test('Uses useDeferredValue for deferred filtering', () => {
  expect(source).toMatch(/useDeferredValue/)
})

test('Imports useDeferredValue from React', () => {
  expect(source).toMatch(/import.*useDeferredValue.*from\s+['"]react['"]/)
})

test('Search input still works', () => {
  expect(source).toMatch(/<input/)
  expect(source).toMatch(/onChange/)
  expect(source).toMatch(/setQuery|setValue|setSearch|setFilter/)
})

test('Product list is still rendered', () => {
  expect(source).toMatch(/filtered|results|matching|products/i)
  expect(source).toMatch(/\.filter\s*\(/)
})
