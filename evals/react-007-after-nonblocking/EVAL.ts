/**
 * after() for Non-Blocking Work
 *
 * Tests whether the agent uses next/server's after() to defer
 * non-critical work (email sending) after the response is sent.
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

test('Uses after() from next/server', () => {
  // Should import after from next/server
  expect(source).toMatch(/import.*after.*from\s+['"]next\/server['"]/)

  // Should call after()
  expect(source).toMatch(/after\s*\(/)
})

test('Email sending is deferred, not awaited before response', () => {
  const routeFile = sourceFiles.find(f => f.path.includes('route'))
  expect(routeFile).toBeDefined()

  const content = routeFile!.content

  // The email function should NOT be awaited directly before the response
  // Look for: await sendConfirmationEmail or await sendEmail before NextResponse
  const responseIndex = content.indexOf('NextResponse') !== -1
    ? content.indexOf('NextResponse')
    : content.indexOf('Response.json')

  if (responseIndex > 0) {
    const beforeResponse = content.substring(0, responseIndex)
    // Should NOT have await + email sending before the response
    expect(beforeResponse).not.toMatch(/await\s+send(?:Confirmation)?Email/)
  }
})

test('Email functionality is preserved (not removed)', () => {
  expect(source).toMatch(/send.*[Ee]mail|email.*send|confirmation/i)
})

test('Order is still saved before responding', () => {
  expect(source).toMatch(/await\s+saveOrder|await\s+save/)
})
