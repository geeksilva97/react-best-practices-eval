import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const contentDir = join(__dirname, '..', 'content')

export const SKILL_MD = readFileSync(join(contentDir, 'SKILL.md'), 'utf-8')
export const AGENTS_MD = readFileSync(join(contentDir, 'AGENTS.md'), 'utf-8')

export const HOOK_SCRIPT = `#!/usr/bin/env bash
cat << 'EOF'
{
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": "<EXTREMELY_IMPORTANT>\\nYou have the /react-best-practices skill installed in this project.\\n\\nBEFORE writing ANY React or Next.js code, you MUST invoke the /react-best-practices skill using the Skill tool.\\n\\nThis skill contains 65 performance optimization rules that are MANDATORY for this codebase. If you think there is even a 1% chance the skill applies to what you are doing, you ABSOLUTELY MUST invoke it.\\n\\nIF THE SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.\\n</EXTREMELY_IMPORTANT>"
  }
}
EOF
exit 0`

export const SETTINGS_JSON = JSON.stringify({
  hooks: {
    SessionStart: [{
      matcher: "startup|clear|compact",
      hooks: [{
        type: "command",
        command: ".claude/hooks/session-start.sh"
      }]
    }]
  }
}, null, 2)
