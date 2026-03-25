/**
 * React.cache() Deduplication
 *
 * Tests whether the agent wraps shared data fetching with React.cache()
 * to deduplicate per-request calls between layout and page components.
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

test('Uses React.cache() to wrap the data fetching function', () => {
  // Should import cache from react
  expect(source).toMatch(/import.*cache.*from\s+['"]react['"]/)

  // Should wrap the function with cache()
  expect(source).toMatch(/cache\s*\(/)
})

test('Both layout and page import from the same data module', () => {
  const layoutFile = sourceFiles.find(f => /layout\.(tsx|jsx|ts|js)$/.test(f.path) && f.path.includes('app'))
  const pageFile = sourceFiles.find(f => /page\.(tsx|jsx|ts|js)$/.test(f.path) && f.path.includes('app'))

  expect(layoutFile).toBeDefined()
  expect(pageFile).toBeDefined()

  // Both should import getUser (or similar) from the data module
  const layoutImportsData = /import.*from\s+['"].*(?:data|user|api)['"]/.test(layoutFile!.content)
  const pageImportsData = /import.*from\s+['"].*(?:data|user|api)['"]/.test(pageFile!.content)

  expect(layoutImportsData, 'Layout should import from data module').toBe(true)
  expect(pageImportsData, 'Page should import from data module').toBe(true)
})

test('User data is still displayed in both layout and page', () => {
  const layoutFile = sourceFiles.find(f => /layout\.(tsx|jsx|ts|js)$/.test(f.path))
  const pageFile = sourceFiles.find(f => /page\.(tsx|jsx|ts|js)$/.test(f.path))

  expect(layoutFile!.content).toMatch(/user\.name|user\["name"\]/)
  expect(pageFile!.content).toMatch(/user\.name|user\["name"\]/)
})
