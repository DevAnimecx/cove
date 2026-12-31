#!/usr/bin/env node
/**
 * Regenerate the repository's SEO / AI answer files from the site's single
 * sources of truth (site/seo.mjs and site/llms.mjs).
 *
 * Files:
 *   assets/seo/structured-data.json
 *   llms.txt
 *   llms-full.txt
 *
 * Run:  npm run sync:seo
 * Check drift without writing: node scripts/sync-seo.mjs --check
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildStructuredData } from '../site/seo.mjs';
import { renderLlmsTxt, renderLlmsFullTxt } from '../site/llms.mjs';

const defaultRoot = resolve(import.meta.dirname, '..');

export function expectedSeoFiles() {
  return {
    'assets/seo/structured-data.json': `${JSON.stringify(buildStructuredData(), null, 2)}\n`,
    'llms.txt': renderLlmsTxt(),
    'llms-full.txt': renderLlmsFullTxt()
  };
}

export function syncSeo({ root = defaultRoot, check = false } = {}) {
  const files = expectedSeoFiles();
  const results = [];
  for (const [rel, contents] of Object.entries(files)) {
    const target = join(root, rel);
    const current = existsSync(target) ? readFileSync(target, 'utf8') : null;
    const inSync = current === contents;
    if (!check && !inSync) {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, contents, 'utf8');
    }
    results.push({ file: rel, inSync, written: !check && !inSync });
  }
  return results;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const check = process.argv.includes('--check');
  const results = syncSeo({ check });
  const drifted = results.filter((result) => !result.inSync);
  if (check) {
    if (drifted.length) {
      console.error('SEO/AI files are out of sync:');
      for (const result of drifted) console.error(`  - ${result.file}`);
      console.error('Run "npm run sync:seo" to regenerate them.');
      process.exitCode = 1;
    } else {
      console.log('✓ SEO/AI files are in sync');
    }
  } else {
    for (const result of results) {
      console.log(`  ${result.written ? '✓ wrote' : '· up to date'} ${result.file}`);
    }
  }
}
