import { join, resolve } from 'node:path';
import { analyzeBundle } from './budget-lib.mjs';

const root = resolve(import.meta.dirname, '..');
let report;
try {
  report = analyzeBundle(join(root, 'dist'), join(root, 'dist-everywhere'));
} catch (error) {
  console.error(`✖ ${error.message}`);
  process.exit(1);
}

const fmt = (kb) => `${kb.toFixed(1)} KB`;

console.log('\nInitial new-tab path');
for (const row of report.initialRows) console.log(`  ${fmt(row.kb).padStart(10)}  ${row.file}`);
console.log(
  `  ${fmt(report.initialKb).padStart(10)}  INITIAL / ${report.budgets.initialNewTab} KB budget`
);

console.log('\nLazy surfaces (first load only)');
for (const surface of report.lazySurfaces) {
  console.log(
    `  ${fmt(surface.kb).padStart(10)}  ${surface.name} / ${report.budgets.lazySurface} KB per-surface cap`
  );
}

console.log('\nEverywhere PWA companion');
for (const row of report.everywhereEntryRows) {
  console.log(`  ${fmt(row.kb).padStart(10)}  ${row.file}`);
}
console.log(
  `  ${fmt(report.everywhereEntryKb).padStart(10)}  EVERYWHERE ENTRY / ${report.budgets.everywhereEntry} KB budget`
);
for (const row of report.everywhereRows) {
  if (report.everywhereEntryRows.some((entry) => entry.file === row.file)) continue;
  console.log(`  ${fmt(row.kb).padStart(10)}  ${row.file}`);
}

console.log('\nTotals');
console.log(`  ${fmt(report.backgroundKb).padStart(10)}  background.js / ${report.budgets.background} KB budget`);
console.log(
  `  ${fmt(report.totalKb).padStart(10)}  TOTAL runtime JS + CSS / ${report.budgets.totalRuntime} KB budget`
);

if (!report.ok) {
  console.error('\n✖ Bundle budget failed:');
  for (const failure of report.failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log('\n✓ Split bundle budgets verified.\n');
