/**
 * No Inline Component Definitions
 *
 * Tests whether the agent moves component definitions outside the parent
 * component to prevent remounting on every render (which causes input focus loss).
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

test('ProductCard (or equivalent) is defined outside the parent component', () => {
  // Find the main page/component file
  const mainFile = sourceFiles.find(f =>
    /page\.(tsx|jsx)$/.test(f.path) && f.path.includes('app')
  )
  expect(mainFile).toBeDefined()

  const content = mainFile!.content

  // Find the parent component (ProductList or default export)
  const parentMatch = content.match(
    /(?:export\s+default\s+)?function\s+(\w+)\s*\(/
  )

  if (parentMatch) {
    const parentName = parentMatch[1]
    const parentStart = content.indexOf(parentMatch[0])

    // Find where the parent function body starts
    let braceCount = 0
    let parentBodyStart = -1
    for (let i = parentStart; i < content.length; i++) {
      if (content[i] === '{') {
        if (braceCount === 0) parentBodyStart = i
        braceCount++
      }
      if (content[i] === '}') {
        braceCount--
        if (braceCount === 0) {
          // Check for component definitions inside parent body
          const parentBody = content.substring(parentBodyStart, i)

          // Should NOT have function ComponentName or const ComponentName = inside parent
          const inlineComponent = parentBody.match(
            /(?:function\s+[A-Z]\w*\s*\(|const\s+[A-Z]\w*\s*=\s*(?:\(|function))/
          )

          expect(
            inlineComponent,
            `Component should not be defined inside ${parentName}. Found: ${inlineComponent?.[0]}`
          ).toBeNull()

          break
        }
      }
    }
  }
})

test('A card/item component still exists (not removed)', () => {
  const source = sourceFiles.map(f => f.content).join('\n')
  // The card component should still exist, just moved outside
  expect(source).toMatch(/Card|Item|product\.name|product\.price/)
})

test('Input fields still exist for quantity', () => {
  const source = sourceFiles.map(f => f.content).join('\n')
  expect(source).toMatch(/<input/)
  expect(source).toMatch(/type=["']number["']|quantity|Qty/i)
})

test('Products are still rendered as a list', () => {
  const source = sourceFiles.map(f => f.content).join('\n')
  expect(source).toMatch(/\.map\s*\(/)
})
