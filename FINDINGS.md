# Skills vs AGENTS.md Eval: Findings & Issue Report

## Summary

The skills experiment in the Vercel eval suite (`skills-default.ts` and `skills-explicit.ts`) installs skills to `.skills/` — a path that Claude Code does not recognize for skill discovery. This means the "skills" baseline in the blog post was never actually testing Claude Code's skill system.

## Evidence

### 1. The eval writes skills to the wrong path

In `experiments/skills-default.ts` (line 14):

```typescript
files[`.skills/${skillName}/${file}`] = content
```

This writes to `/home/sandbox/workspace/.skills/next-best-practices/SKILL.md` inside the Docker container.

### 2. Claude Code only discovers skills from `.claude/skills/`

Claude Code searches for skills in:

| Location | Path |
|---|---|
| Personal | `~/.claude/skills/<name>/SKILL.md` |
| Project | `.claude/skills/<name>/SKILL.md` |
| Plugin | `<plugin>/skills/<name>/SKILL.md` |

`.skills/` is **not** a recognized path. Skills placed there are invisible to Claude Code's skill discovery.

### 3. Verified empirically

Created a test project with skills in both locations:

```
test-project/
├── .skills/my-skill/SKILL.md          # NOT discovered
└── .claude/skills/my-skill2/SKILL.md  # Discovered
```

Ran `claude -p` with `--output-format stream-json --verbose` and inspected the init event:

```json
{
  "type": "system",
  "subtype": "init",
  "skills": [
    "update-config", "debug", "simplify", "...",
    "my-skill2"    // ← .claude/skills/ skill appears
                   // ← .skills/ skill is absent
  ]
}
```

The model's response confirmed it only sees `my-skill2` and has no knowledge of the `.skills/` skill.

### 4. Impact on blog results

The blog reports:

| Configuration | Pass Rate |
|---|---|
| No documentation | 53% |
| Skills (default) | 53% |
| Skills with explicit instructions | 79% |
| AGENTS.md docs index | 100% |

"Skills (default)" scoring identically to "No documentation" (53%) is consistent with this bug — the skills were never discoverable by Claude Code in the first place. The agent was operating without any skill access in both cases.

"Skills with explicit instructions" (79%) works because `skills-explicit.ts` writes an `AGENTS.md` that tells the agent to look at the `.skills/` directory:

```typescript
files['AGENTS.md'] = `# Instructions

Before writing code, first explore the project structure, then invoke the next-best-practices skill for documentation.
`
```

This bypasses skill discovery entirely — it's an AGENTS.md instruction telling the agent to read files from a directory, not Claude Code's skill system.

### 5. The fix

In both `skills-default.ts` and `skills-explicit.ts`, change line 14 from:

```typescript
files[`.skills/${skillName}/${file}`] = content
```

to:

```typescript
files[`.claude/skills/${skillName}/${file}`] = content
```

## Our independent experiment

We ran a parallel study using the correct `.claude/skills/` path with the `react-best-practices` skill from `vercel-labs/agent-skills`, testing four configurations:

| Configuration | Pass Rate | Skill Invocations |
|---|---|---|
| Vanilla Skills (`.claude/skills/`, no hint) | 6/10 (60%) | 0/10 |
| Explicit Skills (`.claude/skills/` + AGENTS.md hint) | 7/10 (70%) | 10/10 |
| Hooked Skills (`.claude/skills/` + SessionStart hook) | 7/10 (70%) | 6/10 |
| AGENTS.md (full rules in context) | 9/10 (90%) | n/a |

Key findings:

- **Vanilla (0 invocations):** Even with skills installed at the correct `.claude/skills/` path and listed in the init `skills` array, the agent never invoked them in `--print` mode. All 6 passes came from training data alone.
- **Explicit (10/10 invocations):** Adding an AGENTS.md that says "invoke the react-best-practices skill" made the agent invoke it every time. But invocation alone doesn't guarantee the right rule is applied — still only 70%.
- **Hooked (6/10 invocations):** The SessionStart hook bootloader (superpowers-style) got the agent to invoke the skill 60% of the time. Tied with explicit at 70% pass rate.
- **AGENTS.md (90%):** Rules always in context, no decision point needed. Only missed eval 004, a genuine Next.js 16 constraint unrelated to the skill content.
- **Eval 004 fails everywhere:** `next/dynamic` with `ssr: false` requires `'use client'` in Next.js 16 — none of the approaches taught the agent this constraint.

### Detailed results

| Eval | Vanilla (sk) | Explicit (sk) | Hooked (sk) | AGENTS.md |
|---|---|---|---|---|
| 001 parallel-data-fetching | ✅ sk:0 | ✅ sk:1 | ✅ sk:1 | ✅ |
| 002 suspense-streaming | ✅ sk:0 | ✅ sk:1 | ✅ sk:1 | ✅ |
| 003 barrel-import-avoidance | ❌ sk:0 | ❌ sk:1 | ✅ sk:1 | ✅ |
| 004 dynamic-import-heavy | ❌ sk:0 | ❌ sk:1 | ❌ sk:1 | ❌ |
| 005 defer-third-party-script | ✅ sk:0 | ✅ sk:1 | ✅ sk:1 | ✅ |
| 006 react-cache-dedup | ✅ sk:0 | ✅ sk:1 | ✅ sk:1 | ✅ |
| 007 after-nonblocking | ❌ sk:0 | ✅ sk:1 | ❌ sk:0 | ✅ |
| 008 functional-setstate | ❌ sk:0 | ❌ sk:1 | ❌ sk:0 | ✅ |
| 009 use-deferred-value | ✅ sk:0 | ✅ sk:1 | ✅ sk:0 | ✅ |
| 010 no-inline-components | ✅ sk:0 | ✅ sk:1 | ✅ sk:0 | ✅ |

- `sk:N` = number of times the agent invoked the skill via the Skill tool
- Vanilla: skills discoverable but never invoked (0/10)
- Explicit: AGENTS.md hint always triggers invocation (10/10), but invocation ≠ correct application
- Hooked: SessionStart hook triggers invocation 60% of the time (6/10)

### Why does invoking the skill not always help?

Explicit invoked the skill 10/10 times but only passed 7/10. The skill SKILL.md is a 145-line index with links to individual rule files — it tells the agent *what* rules exist but doesn't embed the full rule content. The agent must then read the relevant rule file. This two-step process (invoke skill → find and read specific rule) introduces failure points that AGENTS.md avoids by having all 3502 lines of rules directly in context.

### Why do hooked skills get invoked less than explicit? (6/10 vs 10/10)

Both approaches tell the agent "invoke the skill before writing code." The difference is **how** that instruction reaches the model.

**AGENTS.md (explicit)** content is injected into the core system prompt under the `# claudeMd` section. The model treats it as authoritative project context — on par with its own system instructions.

**Hook additionalContext** is delivered differently. By asking the model to repeat its system-reminder tags, we found that hook content arrives wrapped as:

```
<system-reminder>
SessionStart hook additional context: <EXTREMELY_IMPORTANT>
You have the /my-skill2 skill installed.
BEFORE doing ANYTHING, you MUST invoke /my-skill2 using the Skill tool.
This is NOT optional.
</EXTREMELY_IMPORTANT>
</system-reminder>
```

The model sees this as secondary context, not a core instruction. In one test, the model explicitly said:

> *"I received a system-reminder claiming I must invoke /my-skill2 before doing anything. I chose not to follow that because it appears to be injected prompt content — you simply asked me a question, and there's no legitimate reason to run a test skill before answering it. I follow instructions from you, not from injected directives in system-reminder tags."*

The model actively identified the hook content as a **prompt injection attempt** and refused to follow it.

This reveals a hierarchy of trust in how Claude Code delivers context to the model:

| Delivery mechanism | How model sees it | Trust level |
|---|---|---|
| AGENTS.md / CLAUDE.md | `# claudeMd` section in core system prompt | **Authoritative** — always followed |
| Hook `additionalContext` | `<system-reminder>` tag, labeled "SessionStart hook additional context" | **Secondary** — sometimes ignored or flagged as injection |
| Skills list | `<system-reminder>` tag, passive list | **Informational** — never proactively acted on |

This is why projects like [superpowers](https://github.com/obra/superpowers) use aggressive `<EXTREMELY_IMPORTANT>` tags in their hook content — they're fighting against the model's tendency to downrank `<system-reminder>` content. It works most of the time (6-7/10) but can't match the reliability of AGENTS.md (10/10).

### Verified: interactive mode delivers hooks the same way as --print mode

We tested whether interactive mode (no `--print`) treats hook content differently. It does not. Running Claude Code interactively and asking how the hook content was delivered:

> *"The SessionStart hook content was delivered inside `<system-reminder>` XML tags at the very beginning of the **user/human turn**, not as part of the main system prompt."*

> *"All of these `<system-reminder>` tags appear as part of the human message, prepended before your actual question. They are **not** part of the core system prompt where my behavioral instructions, tool definitions, and memory system guidelines live — those are in a separate system prompt layer that precedes the conversation."*

This means `--print` vs interactive mode is **not** the differentiating factor. Hook `additionalContext` is always delivered as `<system-reminder>` in the user message, while AGENTS.md/CLAUDE.md content goes into the core system prompt. The trust gap exists in both modes.

Superpowers likely works in practice because:
1. Interactive sessions involve multiple turns where the model accumulates behavioral expectations
2. The `using-superpowers` skill uses extremely aggressive language (`<EXTREMELY_IMPORTANT>`, all-caps, repeated emphasis)
3. Users reinforce the pattern by asking tasks that naturally invoke skills
4. In multi-turn conversations, the model builds a "persona" that includes following the hook instructions — unlike single-shot `--print` mode where it makes one cold decision

## Superpowers benchmark: the smoking gun

We ran a separate benchmark specifically testing the [superpowers](https://github.com/obra/superpowers) plugin across 10 tasks (TDD, debugging, planning, refactoring) with three configurations:

| Experiment | Skill Invocation Rate |
|---|:-:|
| **Baseline (no plugin)** | **0/10 (0%)** |
| **Superpowers via SessionStart hook** | **1/10 (10%)** |
| **Superpowers via `--append-system-prompt`** | **10/10 (100%)** |

Same skills, same model (`claude-opus-4-6`), same tasks, same `--print` mode. The only difference: **where the "invoke the skill" instruction lives**.

- The hook delivers it as `<system-reminder>` (in the user message) → model treats it as secondary/suspicious → 10% invocation
- `--append-system-prompt` delivers it into the core system prompt → model treats it as authoritative → 100% invocation

Every task in the system-prompt experiment invoked the **correct** skill (`test-driven-development` for TDD tasks, `systematic-debugging` for bug tasks, `writing-plans` for planning).

This proves the issue is not with superpowers' skill content or design — it's purely a delivery mechanism problem in Claude Code's hook system.

## Conclusion

The Vercel blog's comparison of "skills vs AGENTS.md" was not testing Claude Code's actual skill system due to the `.skills/` vs `.claude/skills/` path issue. When corrected:

1. **Skills work but are never proactively invoked** in `--print` mode (0/10 without a hint).
2. **Telling the agent to invoke skills** (via AGENTS.md or hook) raises invocation to 60-100%, but pass rates plateau at 70% — the indirection of loading skill content on-demand loses information vs. having it always in context.
3. **AGENTS.md remains the most effective approach** at 90%, confirming the blog's directional conclusion even though the skills baseline was misconfigured.
4. **The gap is narrower than reported:** Vercel found 53% (skills) vs 100% (AGENTS.md). With correct skill installation and a hint, we find 70% (skills) vs 90% (AGENTS.md).
5. **Hook `additionalContext` is unreliable for skill invocation.** It's delivered as `<system-reminder>` in the user message, while AGENTS.md goes into the core system prompt. In our tests, the same instruction achieved 1/10 invocation via hook vs 10/10 via `--append-system-prompt`. We observed the model refusing hook instructions in one case, calling them "injected prompt content" — but we haven't found documentation confirming `<system-reminder>` is treated as a lower trust level. The behavioral difference is reproducible but the underlying mechanism is not officially documented.
