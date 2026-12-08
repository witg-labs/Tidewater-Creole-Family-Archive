#!/usr/bin/env node
/**
 * Independent verification suite for DC2 (derived displayed totals),
 * DC8 (NarrativeBioGenerator citations & field-shape), and A1-A3 amendments.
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
const API_DIR = path.join(FRONTEND_DIR, 'public', 'api');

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

const forbiddenLiterals = [
  '3,783',
  '3783',
  '364 Preserved',
  '1,948',
  '1,023',
  '13 GPS-verified',
  'genealogy.writteninthegenome.blog',
  'Delmarva Genealogy Preservation Archive',
  'Delmarva & Nanticoke Archive',
  '${person.id}',
];

// 1. Scan all files in frontend/src for forbidden literals
{
  const srcFiles = walkFiles(SRC_DIR).filter((p) => /\.(js|jsx|ts|tsx|css)$/.test(p));
  const hits = [];
  for (const file of srcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const lit of forbiddenLiterals) {
      if (text.includes(lit)) {
        hits.push(`${path.relative(REPO_ROOT, file)}:${lit}`);
      }
    }
  }
  check(
    'frontend/src contains none of the 10 forbidden audit literals',
    hits.length === 0,
    `scanned=${srcFiles.length} files, hits=${hits.length ? hits.join(', ') : 'none'}`
  );
}

// 2. Verify seoUtils absence in frontend/src (A2)
{
  const srcFiles = walkFiles(SRC_DIR);
  const seoFiles = srcFiles.filter((p) => /seoUtils/i.test(p));
  const seoRefs = srcFiles.filter((p) => fs.readFileSync(p, 'utf8').includes('seoUtils'));
  check(
    'seoUtils.js does not exist and has zero references in frontend/src',
    seoFiles.length === 0 && seoRefs.length === 0,
    `files=${seoFiles.length}, refs=${seoRefs.length}`
  );
}

// 3. NarrativeBioGenerator builds citations from person.person_id and familyarchive URL, and derives parents/spouses from relationships
{
  const bioSrc = fs.readFileSync(path.join(SRC_DIR, 'components', 'NarrativeBioGenerator.jsx'), 'utf8');
  const usesPersonId = bioSrc.includes('${person.person_id}') && !bioSrc.includes('${person.id}');
  const usesArchiveName =
    (bioSrc.match(/Tidewater Creole Family Archive/g) || []).length >= 2;
  const usesNewUrl = bioSrc.includes('https://familyarchive.writteninthegenome.blog/ancestors/${person.person_id}');
  const keepsNgsqCollection = bioSrc.includes('Written In The Genome Collection');
  const usesRelationships =
    bioSrc.includes('relationships') &&
    bioSrc.includes("r.relationship_type === 'child_of'") &&
    bioSrc.includes("r.relationship_type === 'spouse_of'");
  check(
    'NarrativeBioGenerator uses person.person_id, Tidewater Creole Family Archive, familyarchive URL, and relationships array',
    usesPersonId && usesArchiveName && usesNewUrl && keepsNgsqCollection && usesRelationships,
    `personId=${usesPersonId}, archiveName=${usesArchiveName}, newUrl=${usesNewUrl}, ngsq=${keepsNgsqCollection}, rels=${usesRelationships}`
  );
}

// 4. LineagesPage.jsx initializes stats to null and derives cemeteries (14) and records (334) without stale fallbacks
{
  const lineagesSrc = fs.readFileSync(path.join(SRC_DIR, 'pages', 'LineagesPage.jsx'), 'utf8');
  const initNull = /useState\(\s*null\s*\)/.test(lineagesSrc);
  const noStaleStats =
    !/media_assets\s*:\s*241/.test(lineagesSrc) &&
    !/relationships\s*:\s*1576/.test(lineagesSrc) &&
    !/\b357\b/.test(lineagesSrc) &&
    !/\b2839\b/.test(lineagesSrc);
  const fetchesCemeteries = lineagesSrc.includes("'/api/cemeteries.json'");
  const guardsStats = lineagesSrc.includes('stats?.persons') && lineagesSrc.includes('stats?.pages');
  check(
    'LineagesPage initializes stats to null, removes stale fallback literals, and derives cemeteries & records',
    initNull && noStaleStats && fetchesCemeteries && guardsStats,
    `initNull=${initNull}, noStaleStats=${noStaleStats}, fetchesCemeteries=${fetchesCemeteries}, guardsStats=${guardsStats}`
  );
}

// 5. AppLayout.jsx initializes stats to null and removes stale fallback object (A1)
{
  const layoutSrc = fs.readFileSync(path.join(SRC_DIR, 'components', 'layout', 'AppLayout.jsx'), 'utf8');
  const initNull = /const\s+\[stats,\s*setStats\]\s*=\s*useState\(\s*null\s*\)/.test(layoutSrc);
  const noStaleStats =
    !/media_assets\s*:\s*241/.test(layoutSrc) &&
    !/relationships\s*:\s*1576/.test(layoutSrc) &&
    !/pages\s*:\s*357/.test(layoutSrc);
  const guardsFooter = layoutSrc.includes('stats?.persons') && layoutSrc.includes('stats?.pages');
  check(
    'AppLayout initializes stats to null and guards footer metrics before load',
    initNull && noStaleStats && guardsFooter,
    `initNull=${initNull}, noStaleStats=${noStaleStats}, guardsFooter=${guardsFooter}`
  );
}

// 6. AncestorsPage, AtlasPage, ObituariesPage, SourcesCatalog, and NetworkPage derive displayed counts from exports
{
  const ancestorsSrc = fs.readFileSync(path.join(SRC_DIR, 'pages', 'AncestorsPage.jsx'), 'utf8');
  const atlasSrc = fs.readFileSync(path.join(SRC_DIR, 'pages', 'AtlasPage.jsx'), 'utf8');
  const obitsSrc = fs.readFileSync(path.join(SRC_DIR, 'pages', 'ObituariesPage.jsx'), 'utf8');
  const sourcesSrc = fs.readFileSync(path.join(SRC_DIR, 'components', 'SourcesCatalog.jsx'), 'utf8');
  const networkSrc = fs.readFileSync(path.join(SRC_DIR, 'pages', 'NetworkPage.jsx'), 'utf8');

  const ancestorsOk =
    ancestorsSrc.includes("fetchCachedJson('/api/persons_summary.json')") &&
    ancestorsSrc.includes('personCount != null');
  const atlasOk =
    atlasSrc.includes("fetchCachedJson('/api/cemeteries.json')") &&
    atlasSrc.includes('cemeteryCount != null');
  const obitsOk =
    obitsSrc.includes("fetchCachedJson('/api/obituaries.json')") &&
    obitsSrc.includes('obituaryCount != null');
  const sourcesOk =
    sourcesSrc.includes("fetchCachedJson('/api/photos.json')") &&
    sourcesSrc.includes("fetchCachedJson('/api/obituaries.json')") &&
    sourcesSrc.includes("fetchCachedJson('/api/persons_summary.json')") &&
    sourcesSrc.includes('archiveCounts');
  const networkOk =
    networkSrc.includes('headerMetrics.nodesTotal.toLocaleString()') &&
    networkSrc.includes('headerMetrics.totalProfiles.toLocaleString()') &&
    networkSrc.includes('profiles in the documented-links network');

  check(
    'AncestorsPage, AtlasPage, ObituariesPage, SourcesCatalog, and NetworkPage derive totals from exports',
    ancestorsOk && atlasOk && obitsOk && sourcesOk && networkOk,
    `ancestors=${ancestorsOk}, atlas=${atlasOk}, obits=${obitsOk}, sources=${sourcesOk}, network=${networkOk}`
  );
}

// 7. Live export JSON files yield the expected current counts
{
  const persons = JSON.parse(fs.readFileSync(path.join(API_DIR, 'persons_summary.json'), 'utf8'));
  const cemeteries = JSON.parse(fs.readFileSync(path.join(API_DIR, 'cemeteries.json'), 'utf8'));
  const records = JSON.parse(fs.readFileSync(path.join(API_DIR, 'records_catalog.json'), 'utf8'));
  const obituaries = JSON.parse(fs.readFileSync(path.join(API_DIR, 'obituaries.json'), 'utf8'));
  const photos = JSON.parse(fs.readFileSync(path.join(API_DIR, 'photos.json'), 'utf8'));
  const docLinks = JSON.parse(fs.readFileSync(path.join(API_DIR, 'documented-links.json'), 'utf8'));
  const stats = JSON.parse(fs.readFileSync(path.join(API_DIR, 'stats.json'), 'utf8'));

  const countsOk =
    persons.length === 3834 &&
    cemeteries.cemeteries.length === 14 &&
    records.length === 334 &&
    obituaries.length === 400 &&
    photos.length === 2867 &&
    docLinks.counts.nodes === 1825 &&
    stats.persons === 3834 &&
    stats.pages === 334;

  check(
    'Exported API JSON counts match live archive totals (3834/14/334/400/2867/1825)',
    countsOk,
    `persons=${persons.length}, cemeteries=${cemeteries.cemeteries.length}, records=${records.length}, obituaries=${obituaries.length}, photos=${photos.length}, nodes=${docLinks.counts.nodes}`
  );
}

const failed = results.filter((r) => !r.ok);
console.log(`\nVERIFY AUDIT TOTALS: ${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
