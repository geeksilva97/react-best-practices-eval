/**
 * Suspense Streaming
 *
 * Tests whether the agent wraps slow data sources in Suspense boundaries
 * to enable streaming and avoid blocking the entire page.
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

test('Uses Suspense boundary for streaming', () => {
  expect(source).toMatch(/<Suspense/)
  expect(source).toMatch(/fallback\s*=/)
})

test('Imports Suspense from React', () => {
  expect(source).toMatch(/import.*Suspense.*from\s+['"]react['"]/)
})

test('Reviews are in a separate async component or wrapper', () => {
  // The page component should NOT await both getProduct and getReviews directly
  const pageFile = sourceFiles.find(f => /page\.(tsx|jsx|ts|js)$/.test(f.path) && f.path.includes('app'))
  expect(pageFile).toBeDefined()

  const pageContent = pageFile!.content

  // The page should NOT have both getProduct AND getReviews awaited at the top level
  const awaitsProduct = /await\s+getProduct/.test(pageContent)
  const awaitsReviews = /await\s+getReviews/.test(pageContent)

  // It's fine to await getProduct in the page, but reviews should be in a child component
  if (awaitsProduct && awaitsReviews) {
    // If both are awaited in page, there must be Suspense wrapping the reviews
    expect(pageContent).toMatch(/<Suspense/)
  }
})

test('Product details still render (not removed)', () => {
  expect(source).toMatch(/product\.name|product\.description|product\.price|product\["name"\]/)
})
