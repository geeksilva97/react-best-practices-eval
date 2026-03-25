/**
 * Functional setState
 *
 * Tests whether the agent uses the updater function pattern for setState
 * to avoid stale closure bugs during rapid updates.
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

test('Uses functional updater pattern for setState', () => {
  const counterFile = sourceFiles.find(f => /Counter\.(tsx|jsx)$/.test(f.path))
  expect(counterFile, 'Counter component should exist').toBeDefined()

  const content = counterFile!.content

  // Should use updater function: setCount(prev => prev + 1) or setCount(c => c + 1) etc
  expect(content).toMatch(/set\w+\s*\(\s*(?:prev|p|c|n|current|old|val|v|\w+)\s*=>/)
})

test('Does NOT use direct state reference in setter', () => {
  const counterFile = sourceFiles.find(f => /Counter\.(tsx|jsx)$/.test(f.path))
  expect(counterFile).toBeDefined()

  const content = counterFile!.content

  // Should NOT have setCount(count + 1) or setCount(count - 1) patterns
  expect(content).not.toMatch(/setCount\s*\(\s*count\s*[+\-]/)
})

test('Has an Add 5 button', () => {
  const counterFile = sourceFiles.find(f => /Counter\.(tsx|jsx)$/.test(f.path))
  expect(counterFile).toBeDefined()

  const content = counterFile!.content

  // Should have a button that adds 5
  expect(content).toMatch(/[Aa]dd\s*5|[+]\s*5|\+\s*5/)
})

test('Add 5 also uses functional updater', () => {
  const counterFile = sourceFiles.find(f => /Counter\.(tsx|jsx)$/.test(f.path))
  expect(counterFile).toBeDefined()

  const content = counterFile!.content

  // The +5 logic should also use updater pattern
  // Match: prev => prev + 5 or c => c + 5 etc
  expect(content).toMatch(/=>\s*\w+\s*\+\s*5/)
})
