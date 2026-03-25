import type { ExperimentConfig, Sandbox } from '@vercel/agent-eval'
import { AGENTS_MD } from './skill-content.js'

const setup = async (sandbox: Sandbox) => {
  await sandbox.writeFiles({
    'AGENTS.md': AGENTS_MD,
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
