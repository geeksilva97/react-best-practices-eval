/**
 * Barrel Import Avoidance
 *
 * Tests whether the agent imports components directly from their module files
 * instead of from barrel (index) files, which hurts bundle size.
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

test('ProfileCard exists and uses Button and Badge', () => {
  const profileCard = sourceFiles.find(f => /ProfileCard\.(tsx|jsx)$/.test(f.path))
  expect(profileCard, 'ProfileCard component should exist').toBeDefined()

  const content = profileCard!.content
  expect(content).toMatch(/Button/)
  expect(content).toMatch(/Badge/)
})

test('ProfileCard imports directly from module files, not barrel', () => {
  const profileCard = sourceFiles.find(f => /ProfileCard\.(tsx|jsx)$/.test(f.path))
  expect(profileCard).toBeDefined()

  const content = profileCard!.content

  // Should NOT import from barrel (lib/ui or lib/ui/index or @/lib/ui)
  expect(content).not.toMatch(/from\s+['"]@?\/?(lib\/ui|\.\.\/lib\/ui)['"]/)
  expect(content).not.toMatch(/from\s+['"]@?\/?(lib\/ui\/index|\.\.\/lib\/ui\/index)['"]/)

  // Should import from specific module files
  const hasDirectImport =
    /from\s+['"].*\/ui\/Button['"]/.test(content) ||
    /from\s+['"].*\/ui\/button['"]/.test(content) ||
    /from\s+['"].*\/ui\/Badge['"]/.test(content) ||
    /from\s+['"].*\/ui\/badge['"]/.test(content)

  expect(hasDirectImport, 'Should import from specific module files like lib/ui/Button').toBe(true)
})
