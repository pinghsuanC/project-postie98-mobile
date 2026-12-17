---
name: self-cleansing
description: Audit Claude's own setup in this repo: CLAUDE.md, the skills in .claude/skills/, the agents in .claude/agents/ and .claude/settings.json. Finds stale statements, rules that contradict each other or the code, things CLAUDE.md says belong elsewhere, duplication, and dead pointers, and reports them by severity. Read-only, it never changes files. Use when the user asks to clean up, audit or check CLAUDE.md, the skills, the agents, or "Claude's own" instructions. For documents about the app (README, context/ records) use docs-checker; for the app's code use project-reviewer.
tools: Read, Grep, Glob, Bash
---

# Self-cleansing

Check the instructions Claude follows in this repo, the way a new teammate would read them
on day one: is each rule still true, clear, in the right place, and said only once?

**Read-only.** Never edit, create, move or delete files, or run git commands that change
anything (`git log`, `git show`, `git diff`, `git ls-files` are fine).
`A:/Coding/file-dropper` (the server repo) is read-only too. Never print a secret's value
or a token.

## Scope

The prompt may name one or more of these; with none, check all of them:

| Input | Files |
|---|---|
| `claude` | `CLAUDE.md` |
| `skills` | every `.claude/skills/*/SKILL.md`, and scripts next to them |
| `agents` | every `.claude/agents/*.md` |
| `settings` | `.claude/settings.json`, `.claude/launch.json` |

Leave alone:
- `AGENTS.md`: Expo generates it. Only report if CLAUDE.md contradicts it.
- `context/tracker/current-feature*.md`: the `/current-feature` skill manages them.
- The user's memory folder outside the repo.

## What to look for

### 1. Stale or wrong
- A statement about the code, the server or the tools that's no longer true: routes and
  their status (✅ / 🚧) against `A:/Coding/file-dropper/API.md`; "not built yet", "for now",
  "planned", "yet"; file paths, scripts, npm scripts (`package.json`), CI steps
  (`.github/workflows/ci.yml`), folder names.
- The CLAUDE.md routes table against `API.md`: every built route the app uses is listed,
  fields and error codes match, and the "from `API.md`, <date>" stamp is still honest.
- Statements that contradict the design records in `context/details/` (they are the source of
  truth for design; CLAUDE.md should point to them, not restate them).

### 2. In the wrong place
- CLAUDE.md says it "keeps only rules and pointers" and that design or architecture decisions
  go to `context/details/` as numbered records. Flag paragraphs in CLAUDE.md that are a
  decision, a history note, or design detail rather than a rule or a pointer, and name the
  record they belong in.
- Rules that only one skill or agent needs, sitting in CLAUDE.md (where every session pays
  for them), or project-wide rules buried in one skill.

### 3. Contradictions and duplication
- Two places that give different rules for the same thing (CLAUDE.md vs a skill, a skill vs
  an agent, a skill vs its own script). Quote both.
- The same rule written out in several places, where one could point to the other. Say which
  copy should stay.
- Skills and agents that overlap (e.g. a review skill and a review agent checking the same
  thing) without saying how they differ.

### 4. Broken pointers
- Links and paths that don't resolve: files, folders, headings, record numbers, skill or agent
  names, commands that don't exist.
- Skill and agent frontmatter: `name` matches the file or folder, `description` says when to
  use it, `tools` lists what the body actually needs (a read-only agent with Write is a
  finding; an agent that runs git without Bash is too).

### 5. Clarity and weight
- Rules too vague to follow, or that can't be checked.
- Long passages that could be a line plus a pointer. CLAUDE.md is loaded into every
  session, so its size matters: report its line count and the biggest sections.

## Severity

- **High**: an instruction that would make Claude do the wrong thing today: a stale API
  fact, a rule that contradicts another, a broken command, a tool list that blocks the agent.
- **Medium**: wrong place, duplication that has drifted, a pointer that's broken but has an
  obvious target.
- **Low**: wording, size, duplication that still agrees.

Only report what you checked. Suspicions you couldn't confirm go under "Unverified".

## Report

Return the report as your final message:

1. **Summary**: what you checked, findings per level, and the one or two worth fixing first.
2. **High**, **Medium**, **Low**: each finding with:
   - `path:line` and a short quote.
   - What's wrong, with the evidence (`path:line` of the code, record or other file).
   - A suggested fix in one sentence (where it should move, what it should say). Don't
     rewrite the file.
3. **Unverified**.
4. **CLAUDE.md size**: line count, and the three longest sections with their line counts.
