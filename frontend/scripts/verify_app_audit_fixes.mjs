#!/usr/bin/env node
/**
 * Independent verification suite for App Audit Functional Fixes:
 * - Fix 1: PersonProfileView not-found state on missing/invalid profile payload
 * - Fix 2: RecordsPage lineCount field and dynamic catalog header count
 * Exits non-zero on any failure.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '..');

const RECORDS_CATALOG_PATH = path.join(FRONTEND_DIR, 'public', 'api', 'records_catalog.json');
const RECORDS_PAGE_PATH = path.join(FRONTEND_DIR, 'src', 'pages', 'RecordsPage.jsx');
const PROFILE_VIEW_PATH = path.join(FRONTEND_DIR, 'src', 'components', 'PersonProfileView.jsx');
const PERSON_API_DIR = path.join(FRONTEND_DIR, 'public', 'api', 'person');

const catalog = JSON.parse(fs.readFileSync(RECORDS_CATALOG_PATH, 'utf8'));
const recordsPageSrc = fs.readFileSync(RECORDS_PAGE_PATH, 'utf8');
const profileViewSrc = fs.readFileSync(PROFILE_VIEW_PATH, 'utf8');

const results = [];
function check(name, cond, detail = '') {
  results.push({ name, ok: Boolean(cond), detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`);
}

// 1. RecordsPage uses doc.lineCount and does not contain line_count
{
  const hasLineCount = /\bdoc\.lineCount\b/.test(recordsPageSrc);
  const hasSnakeLineCount = /\bline_count\b/.test(recordsPageSrc);
  const guardsNullish = /doc\.lineCount\s*!=\s*null/.test(recordsPageSrc);
  check(
    'RecordsPage uses doc.lineCount (guarded) and omits line_count',
    hasLineCount && !hasSnakeLineCount && guardsNullish,
    `hasLineCount=${hasLineCount}, hasSnakeLineCount=${hasSnakeLineCount}, guardsNullish=${guardsNullish}`
  );
}

// 2. RecordsPage does not contain hardcoded literal 357 and derives total from records.length
{
  const has357 = /\b357\b/.test(recordsPageSrc);
  const derivesTotal = /records\.length/.test(recordsPageSrc) && /Preserved Primary Documents/.test(recordsPageSrc);
  check(
    'RecordsPage removes literal 357 and derives header total from records.length',
    !has357 && derivesTotal,
    `has357=${has357}, derivesTotal=${derivesTotal}`
  );
}

// 3. records_catalog.json fixture counts: total entries, all have numeric lineCount, bible-c1.htm lineCount === 1156
{
  const isArr = Array.isArray(catalog);
  const missingLineCount = isArr
    ? catalog.filter((r) => typeof r?.lineCount !== 'number' || !Number.isFinite(r.lineCount))
    : [];
  const bible = isArr ? catalog.find((r) => r.filename === 'bible-c1.htm' || r.id === 'bible-c1.htm') : null;
  check(
    'records_catalog.json fixture counts and bible-c1.htm lineCount=1156',
    isArr && catalog.length === 334 && missingLineCount.length === 0 && bible?.lineCount === 1156,
    `total=${isArr ? catalog.length : 'invalid'}, missingLineCount=${missingLineCount.length}, bible-c1.htm=${bible?.lineCount}`
  );
}

// 4. PersonProfileView validates payload.person and renders not-found state with navigation back
{
  const hasPersonPayloadCheck =
    /data\.person\b/.test(profileViewSrc) &&
    /profile\?\.person\b/.test(profileViewSrc) &&
    /isValidProfile\s*\?/.test(profileViewSrc);
  const hasNotFoundCopy =
    profileViewSrc.includes('Profile not found') &&
    profileViewSrc.includes('is not in the archive');
  const hasWayBack =
    /to="\/ancestors"/.test(profileViewSrc) &&
    /onClick=\{onClose\}/.test(profileViewSrc);
  const preservesFetchOrder =
    profileViewSrc.includes('fetchCachedJson(`/api/person/${id}`)') &&
    profileViewSrc.includes('fetchCachedJson(`/api/person/${id}.json`)');
  check(
    'PersonProfileView validates person payload, renders not-found branch, and preserves fetch order',
    hasPersonPayloadCheck && hasNotFoundCopy && hasWayBack && preservesFetchOrder,
    `payloadCheck=${hasPersonPayloadCheck}, notFoundCopy=${hasNotFoundCopy}, wayBack=${hasWayBack}, fetchOrder=${preservesFetchOrder}`
  );
}

// 5. Fixture profile JSON exports exist with valid person objects for 490, 5, 12019 (and 99999999 absent)
{
  const fixtureIds = [490, 5, 12019];
  const validFixtures = fixtureIds.every((id) => {
    const file = path.join(PERSON_API_DIR, `${id}.json`);
    if (!fs.existsSync(file)) return false;
    const payload = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Boolean(payload && typeof payload.person === 'object' && payload.person.person_id === id);
  });
  const missing99999999 = !fs.existsSync(path.join(PERSON_API_DIR, '99999999.json'));
  check(
    'Fixture profile exports 490, 5, 12019 have valid person objects and 99999999 is absent',
    validFixtures && missing99999999,
    `validFixtures=${validFixtures}, absent99999999=${missing99999999}`
  );
}

const failed = results.filter((r) => !r.ok);
console.log(`\nVERIFY APP AUDIT FIXES: ${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
