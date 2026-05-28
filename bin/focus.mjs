#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { get } from 'https';

const REPO = process.env.FOCUS_RAW_BASE || 'https://raw.githubusercontent.com/fkxgood/focus-skill/main';
const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const cwd = process.cwd();

const TOOLS = [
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

const SKILL_PLATFORMS = ['Claude Code', 'CodeBuddy', 'Antigravity', 'OpenCode'];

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

async function install(tool, lang) {
  for (const { src, enSrc, dest } of tool.files) {
    const fileSrc = lang === 'en' && enSrc ? enSrc : src;
    const destPath = join(cwd, dest);
    const dir = join(destPath, '..');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const localSrc = join(sourceRoot, fileSrc);
    const content = existsSync(localSrc) ? readFileSync(localSrc, 'utf-8') : await fetch(`${REPO}/${fileSrc}`);
    writeFileSync(destPath, content);
    console.log(`    ${dest}`);
  }
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
  focus — anti-over-engineering rules for AI coding assistants

  Usage: npx focus-skill [options]

  Options:
    --all        Install for all supported tools (not just detected ones)
    --lang en    Install English variants (default: Chinese)
    --list       Show all supported platforms
    --claude     Show Claude Code install command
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
    console.log('\n  Skill-based platforms (manual install):');
    for (const p of SKILL_PLATFORMS) console.log(`    - ${p}`);
    console.log('\n  Use --claude to see Claude Code install command.\n');
    return;
  }

  if (args.includes('--claude')) {
    console.log('  Run this command:');
    console.log('  claude skill install --url https://github.com/fkxgood/focus-skill --skill focus\n');
    return;
  }

  const langIdx = args.indexOf('--lang');
  const lang = langIdx !== -1 && args[langIdx + 1] ? args[langIdx + 1] : 'zh';
  const all = args.includes('--all');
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
