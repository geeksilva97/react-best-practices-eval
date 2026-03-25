import type { ExperimentConfig, Sandbox } from '@vercel/agent-eval'
import { SKILL_MD, HOOK_SCRIPT, SETTINGS_JSON } from './skill-content.js'

const setup = async (sandbox: Sandbox) => {
  await sandbox.writeFiles({
    '.claude/skills/react-best-practices/SKILL.md': SKILL_MD,
    '.claude/hooks/session-start.sh': HOOK_SCRIPT,
    '.claude/settings.json': SETTINGS_JSON,
  })
  await sandbox.runCommand('chmod', ['+x', '.claude/hooks/session-start.sh'])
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
