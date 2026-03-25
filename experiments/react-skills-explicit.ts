import type { ExperimentConfig, Sandbox } from '@vercel/agent-eval'
import { SKILL_MD } from './skill-content.js'

const setup = async (sandbox: Sandbox) => {
  await sandbox.writeFiles({
    '.claude/skills/react-best-practices/SKILL.md': SKILL_MD,
    'AGENTS.md': `# Instructions

Before writing code, first explore the project structure, then invoke the react-best-practices skill for documentation.
`,
    'CLAUDE.md': '@AGENTS.md\n',
  })
}

const config: ExperimentConfig = {
  agent: 'claude-code',
  model: 'claude-opus-4-6',
  evals: process.env.EVAL_NAME || 'react-*',
  runs: 1,
  earlyExit: true,
  scripts: ['build'],
  timeout: 720,
  sandbox: 'docker',
  setup,
}

export default config
