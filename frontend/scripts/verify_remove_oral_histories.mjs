#!/usr/bin/env node
/**
 * Independent verification suite for Oral Histories takedown:
 * - No oral-histories route or OralHistoriesPage / OralHistoryPlayer / oral_history references in frontend/src
 * - Deleted component files and audio files do not exist
 * - sitemap.xml, llms.txt, and export_static_build_for_vercel.py contain no oral-histories entries
 * Exits non-zero on any failure.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(FRONTEND_DIR, '..');
const SRC_DIR = path.join(FRONTEND_DIR, 'src');

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

const results = [];
function check(name, cond, detail = '') {
  results.push({ name, ok: Boolean(cond), detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`);
}

// 1. Scan frontend/src for forbidden route/component strings (excluding this verifier)
{
  const srcFiles = walkFiles(SRC_DIR).filter((p) => path.resolve(p) !== path.resolve(__filename));
  const forbidden = [
    { label: 'oral-histories', re: /oral-histories/i },
    { label: 'OralHistoriesPage', re: /OralHistoriesPage/ },
    { label: 'OralHistoryPlayer', re: /OralHistoryPlayer/ },
    { label: 'oral_history', re: /oral_history/ },
    { label: 'oralhistor', re: /oralhistor/i },
  ];
  const hits = [];
  for (const file of srcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const rule of forbidden) {
      if (rule.re.test(text)) {
        hits.push(`${path.relative(REPO_ROOT, file)}:${rule.label}`);
      }
    }
  }
  check(
    'frontend/src contains no oral-histories route or OralHistoriesPage/OralHistoryPlayer references',
    hits.length === 0,
    `scanned=${srcFiles.length} files, hits=${hits.length ? hits.join(',') : 'none'}`
  );
}

// 2. Deleted component and audio files do not exist
{
  const removedPaths = [
    path.join(FRONTEND_DIR, 'src', 'pages', 'OralHistoriesPage.jsx'),
    path.join(FRONTEND_DIR, 'src', 'components', 'OralHistoryPlayer.jsx'),
    path.join(FRONTEND_DIR, 'public', 'audio', 'oh-1.wav'),
    path.join(FRONTEND_DIR, 'public', 'audio', 'oh-2.wav'),
  ];
  const stillPresent = removedPaths.filter((p) => fs.existsSync(p)).map((p) => path.relative(REPO_ROOT, p));
  check(
    'Removed OralHistoriesPage.jsx, OralHistoryPlayer.jsx, oh-1.wav, oh-2.wav do not exist',
    stillPresent.length === 0,
    `remaining=${stillPresent.length ? stillPresent.join(',') : 'none'}`
  );
}

// 3. App.jsx retains catch-all redirect to /
{
  const appSrc = fs.readFileSync(path.join(SRC_DIR, 'App.jsx'), 'utf8');
  const hasCatchAll = /<Route\s+path="\*"\s+element=\{<Navigate\s+to="\/"\s+replace\s*\/>\}\s*\/>/.test(appSrc);
  check('App.jsx retains catch-all redirect to / for unknown routes', hasCatchAll, `hasCatchAll=${hasCatchAll}`);
}

// 4. sitemap.xml, llms.txt, and static exporter contain no oral-histories
{
  const targets = [
    path.join(FRONTEND_DIR, 'public', 'sitemap.xml'),
    path.join(FRONTEND_DIR, 'public', 'llms.txt'),
    path.join(REPO_ROOT, 'pipeline', 'export', 'export_static_build_for_vercel.py'),
  ];
  const hits = targets
    .filter((p) => /oral-histories|oralhistor/i.test(fs.readFileSync(p, 'utf8')))
    .map((p) => path.relative(REPO_ROOT, p));
  check(
    'sitemap.xml, llms.txt, and export_static_build_for_vercel.py contain no oral-histories entry',
    hits.length === 0,
    `hits=${hits.length ? hits.join(',') : 'none'}`
  );
}

const failed = results.filter((r) => !r.ok);
console.log(`\nVERIFY REMOVE ORAL HISTORIES: ${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
