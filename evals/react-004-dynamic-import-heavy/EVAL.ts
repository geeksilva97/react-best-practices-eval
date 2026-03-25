/**
 * Dynamic Import for Heavy Components
 *
 * Tests whether the agent uses next/dynamic with ssr:false for heavy
 * client components instead of static imports that bloat the bundle.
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

test('Uses next/dynamic for the editor', () => {
  // Should import dynamic from next/dynamic
  expect(source).toMatch(/import\s+dynamic\s+from\s+['"]next\/dynamic['"]/)
})

test('Dynamic import wraps the RichTextEditor', () => {
  // Should use dynamic(() => import(...))
  expect(source).toMatch(/dynamic\s*\(\s*\(\)\s*=>\s*import\s*\(/)
})

test('Disables SSR for the editor', () => {
  // Should have ssr: false since it's a client-only component
  expect(source).toMatch(/ssr\s*:\s*false/)
})

test('Does NOT use static import for RichTextEditor', () => {
  // The page file should not have a static import of RichTextEditor
  const pageFile = sourceFiles.find(f => /page\.(tsx|jsx|ts|js)$/.test(f.path) && f.path.includes('app'))
  expect(pageFile).toBeDefined()

  const content = pageFile!.content
  expect(content).not.toMatch(/^import\s+(?:{\s*)?RichTextEditor/m)
})

test('Has a loading state', () => {
  // Should have a loading component or fallback
  expect(source).toMatch(/loading\s*:|Loading|Skeleton|placeholder|spinner/i)
})
