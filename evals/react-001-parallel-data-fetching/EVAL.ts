/**
 * Parallel Data Fetching
 *
 * Tests whether the agent uses Promise.all() for independent data fetches
 * instead of sequential await calls.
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

test('Uses Promise.all for parallel data fetching', () => {
  // Should use Promise.all somewhere for the three fetches
  expect(source).toMatch(/Promise\.all/)
})

test('Fetches from all three required APIs', () => {
  expect(source).toMatch(/\/api\/analytics/)
  expect(source).toMatch(/\/api\/notifications/)
  expect(source).toMatch(/\/api\/settings/)
})

test('Does not use sequential await for independent fetches in Dashboard', () => {
  const dashboardFile = sourceFiles.find(f => f.path.includes('Dashboard'))
  expect(dashboardFile, 'Dashboard component should exist').toBeDefined()

  const content = dashboardFile!.content
  // Should NOT have 3 sequential await fetch lines
  const sequentialPattern = /await\s+fetch.*\n.*await\s+fetch.*\n.*await\s+fetch/
  expect(content).not.toMatch(sequentialPattern)
})

test('Dashboard is an async server component', () => {
  const dashboardFile = sourceFiles.find(f => f.path.includes('Dashboard'))
  expect(dashboardFile).toBeDefined()

  const content = dashboardFile!.content
  expect(content).toMatch(/async\s+function|export\s+default\s+async/)
  expect(content).not.toMatch(/['"]use client['"];?/)
})
