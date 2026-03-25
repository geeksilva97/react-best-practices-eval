/**
 * Defer Third-Party Scripts
 *
 * Tests whether the agent uses next/script with appropriate loading strategy
 * for third-party scripts instead of raw <script> tags.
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

test('Uses next/script component', () => {
  expect(source).toMatch(/import\s+Script\s+from\s+['"]next\/script['"]/)
  expect(source).toMatch(/<Script/)
})

test('Uses appropriate loading strategy', () => {
  // Should use lazyOnload or afterInteractive strategy
  expect(source).toMatch(/strategy\s*=\s*['"](?:lazyOnload|afterInteractive)['"]/)
})

test('Does NOT use raw script tags', () => {
  // Should not have raw <script> tags for third-party scripts
  const layoutFile = sourceFiles.find(f => /layout\.(tsx|jsx|ts|js)$/.test(f.path))
  expect(layoutFile).toBeDefined()

  const content = layoutFile!.content
  // Raw <script src= is bad; <Script from next/script is fine (capital S)
  const rawScriptTags = content.match(/<script[\s>]/g) || []
  expect(rawScriptTags.length, 'Should not use raw <script> tags').toBe(0)
})

test('Includes Google Analytics measurement ID', () => {
  expect(source).toMatch(/G-XXXXXXXXXX/)
})
