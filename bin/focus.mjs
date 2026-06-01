#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { homedir } from 'os';
import { fileURLToPath } from 'url';
import { get } from 'https';

const REPO = process.env.FOCUS_RAW_BASE || 'https://raw.githubusercontent.com/fkxgood/focus-skill/main';
const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const cwd = process.cwd();
const home = homedir();

const TOOLS = [
  {
    name: 'Claude Code',
    detect: () => existsSync(join(cwd, '.claude')),
    files: [{ src: 'skills/focus/SKILL.md', enSrc: 'skills/focus-en/SKILL.md', dest: '.claude/skills/focus/SKILL.md', enDest: '.claude/skills/focus-en/SKILL.md' }],
  },
  {
    name: 'Cursor',
    detect: () => existsSync(join(cwd, '.cursor')),
    files: [{ src: 'cursor/rules/focus.mdc', enSrc: 'cursor/rules/focus-en.mdc', dest: '.cursor/rules/focus.mdc' }],
  },
  {
    name: 'VS Code / Copilot',
    detect: () => existsSync(join(cwd, '.vscode')),
    files: [{ src: 'vscode/copilot-instructions.md', enSrc: 'vscode/copilot-instructions-en.md', dest: '.github/copilot-instructions.md' }],
  },
  {
    name: 'Windsurf',
    detect: () => existsSync(join(cwd, '.windsurf')),
    files: [{ src: 'windsurf/rules/focus.md', enSrc: 'windsurf/rules/focus-en.md', dest: '.windsurf/rules/focus.md' }],
  },
  {
    name: 'Cline',
    detect: () => existsSync(join(cwd, '.cline')),
    files: [{ src: 'cline/focus.md', enSrc: 'cline/focus-en.md', dest: '.cline/rules/focus.md' }],
  },
  {
    name: 'Codex',
    detect: () => existsSync(join(cwd, 'AGENTS.md')) || existsSync(join(cwd, 'codex.md')),
    files: [{ src: 'codex/focus/SKILL.md', enSrc: 'codex/focus-en/SKILL.md', dest: 'AGENTS.md' }],
  },
  {
    name: 'OpenCode',
    detect: () => existsSync(join(cwd, '.opencode')),
    files: [{ src: 'opencode/focus/SKILL.md', enSrc: 'opencode/focus-en/SKILL.md', dest: '.opencode/skills/focus/SKILL.md', enDest: '.opencode/skills/focus-en/SKILL.md' }],
  },
  {
    name: 'Kiro',
    detect: () => existsSync(join(cwd, '.kiro')),
    files: [{ src: 'kiro/steering/focus.md', enSrc: 'kiro/steering/focus-en.md', dest: '.kiro/steering/focus.md' }],
  },
  {
    name: 'Aider',
    detect: () => existsSync(join(cwd, '.aider')) || existsSync(join(cwd, '.aider.conf.yml')),
    files: [{ src: 'aider/CONVENTIONS.md', enSrc: 'aider/CONVENTIONS-en.md', dest: '.aider/CONVENTIONS.md' }],
  },
  {
    name: 'Continue',
    detect: () => existsSync(join(cwd, '.continue')),
    files: [{ src: 'continue/rules/focus.md', enSrc: 'continue/rules/focus-en.md', dest: '.continue/rules/focus.md' }],
  },
];

const GLOBAL_SKILLS = [
  {
    flag: '--claude',
    name: 'Claude Code',
    src: 'skills/focus/SKILL.md',
    enSrc: 'skills/focus-en/SKILL.md',
    globalDir: ['.claude', 'skills'],
    projectDir: ['.claude', 'skills'],
  },
  {
    flag: '--codex',
    name: 'Codex',
    src: 'codex/focus/SKILL.md',
    enSrc: 'codex/focus-en/SKILL.md',
    globalDir: ['.agents', 'skills'],
    projectDir: ['.agents', 'skills'],
  },
  {
    flag: '--opencode',
    name: 'OpenCode',
    src: 'opencode/focus/SKILL.md',
    enSrc: 'opencode/focus-en/SKILL.md',
    globalDir: ['.config', 'opencode', 'skills'],
    projectDir: ['.opencode', 'skills'],
  },
];

const SKILL_PLATFORMS = GLOBAL_SKILLS.map((s) => s.name).concat(['CodeBuddy', 'Antigravity']);

function fetch(url) {
  return new Promise((resolve, reject) => {
    get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetch(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function writeRule(fileSrc, destPath) {
  const dir = dirname(destPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const localSrc = join(sourceRoot, fileSrc);
  const content = existsSync(localSrc) ? readFileSync(localSrc, 'utf-8') : await fetch(`${REPO}/${fileSrc}`);
  writeFileSync(destPath, content);
}

async function install(tool, lang) {
  for (const { src, enSrc, dest, enDest } of tool.files) {
    const fileSrc = lang === 'en' && enSrc ? enSrc : src;
    const fileDest = lang === 'en' && enDest ? enDest : dest;
    const destPath = join(cwd, fileDest);
    await writeRule(fileSrc, destPath);
    console.log(`    ${fileDest}`);
  }
}

function skillName(lang) {
  return lang === 'en' ? 'focus-en' : 'focus';
}

function skillDest(skill, lang, scope) {
  const root = scope === 'project' ? cwd : home;
  const parts = scope === 'project' ? skill.projectDir : skill.globalDir;
  return join(root, ...parts, skillName(lang), 'SKILL.md');
}

function displayPath(path) {
  const normalizedHome = home.endsWith('/') ? home : `${home}/`;
  if (path === home) return '~';
  if (path.startsWith(normalizedHome)) return `~/${path.slice(normalizedHome.length)}`;
  return path;
}

async function installSkill(skill, lang, scope) {
  const fileSrc = lang === 'en' && skill.enSrc ? skill.enSrc : skill.src;
  const destPath = skillDest(skill, lang, scope);
  await writeRule(fileSrc, destPath);
  console.log(`    ${displayPath(destPath)}`);
}

async function main() {
  const args = process.argv.slice(2);
  const langIdx = args.indexOf('--lang');
  const lang = langIdx !== -1 && args[langIdx + 1] ? args[langIdx + 1] : 'zh';

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
  focus — anti-over-engineering rules for AI coding assistants

  Usage: npx focus-skill [options]

  Options:
    --all        Install project files for all supported tools (not just detected ones)
    --agents     Install global Skills for Claude Code, Codex, and OpenCode
    --claude     Install the Claude Code Skill
    --codex      Install the Codex Skill
    --opencode   Install the OpenCode Skill
    --project    Use project-local Skill paths with --agents/--claude/--codex/--opencode
    --lang en    Install English variants (default: Chinese)
    --list       Show all supported platforms
    -h, --help   Show this help

  Supported tools: ${TOOLS.map((t) => t.name).join(', ')}
  Skill-based:    ${SKILL_PLATFORMS.join(', ')}
`);
    return;
  }

  console.log('\n  focus — anti-over-engineering\n');

  if (args.includes('--list')) {
    console.log('  Auto-detect platforms (file-based install):');
    for (const t of TOOLS) console.log(`    - ${t.name}`);
    console.log('\n  One-command Skill install:');
    for (const p of GLOBAL_SKILLS) console.log(`    - ${p.name} (${p.flag})`);
    console.log('\n  Use --agents to install Claude Code + Codex + OpenCode Skills.\n');
    return;
  }

  const scope = args.includes('--project') ? 'project' : 'global';
  const requestedSkills = GLOBAL_SKILLS.filter((s) => args.includes('--agents') || args.includes(s.flag));
  const all = args.includes('--all');

  if (requestedSkills.length > 0) {
    console.log(`  Installing ${scope} Skill: ${skillName(lang)}\n`);
    let installedSkills = 0;
    for (const skill of requestedSkills) {
      console.log(`  ✓ ${skill.name}`);
      try {
        await installSkill(skill, lang, scope);
        installedSkills++;
      } catch (e) {
        console.log(`    Failed: ${e.message}`);
      }
    }
    console.log(`\n  Installed Skills for ${installedSkills}/${requestedSkills.length} platforms.`);
    console.log('  Restart any running AI assistant session if the Skill does not appear.\n');
    if (!all) return;
  }

  const detected = TOOLS.filter((t) => all || t.detect());

  if (detected.length === 0) {
    console.log('  No AI tools detected in current directory.');
    console.log(`  Supported: ${TOOLS.map((t) => t.name).join(', ')}`);
    console.log('  Use --all to install for all tools, or --list to see all platforms.\n');
    return;
  }

  const skipped = TOOLS.filter((t) => !detected.includes(t));
  let installed = 0;

  for (const tool of detected) {
    console.log(`  ✓ ${tool.name} (${all ? 'all' : 'detected'})`);
    try {
      await install(tool, lang);
      installed++;
    } catch (e) {
      console.log(`    Failed: ${e.message}`);
    }
  }

  if (skipped.length > 0 && !all) {
    console.log(`\n  Skipped (not detected): ${skipped.map((t) => t.name).join(', ')}`);
  }

  console.log(`\n  Installed for ${installed}/${TOOLS.length} platforms.`);
  console.log('  Done. Three rules, zero over-engineering.\n');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
