// Release check of the package itself, without network. Every file that names the
// version carries the same one, the client is pinned exactly, and the tarball holds
// the build and nothing else.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const problems = [];

const versions = {
  'package-lock.json': lock.version,
  'package-lock.json packages[""]': lock.packages[''].version,
  'CHANGELOG.md, first entry': /^## \[([^\]]+)\]/m.exec(read('CHANGELOG.md'))?.[1],
};
for (const [where, version] of Object.entries(versions)) {
  if (version !== pkg.version) problems.push(`${where} says ${version}, package.json says ${pkg.version}`);
}
const pins = [...read('README.md').matchAll(new RegExp(`${pkg.name}@([\\w.-]+)`, 'g'))].map((m) => m[1]);
if (!pins.length) problems.push('README.md pins no version for npx');
for (const pin of pins) if (pin !== pkg.version) problems.push(`README.md pins ${pin}, package.json says ${pkg.version}`);

// npx installs without a lockfile, so a range on the client would pick a version this release never ran with.
const client = pkg.dependencies['@odatano/nightgate-tx'];
if (!/^\d+\.\d+\.\d+$/.test(client)) problems.push(`@odatano/nightgate-tx is "${client}": pin one exact version`);
const factory = '@odatano/contract-token-factory';
if (pkg.peerDependencies[factory] !== pkg.devDependencies[factory]) {
  problems.push(`${factory}: the peer range ${pkg.peerDependencies[factory]} is not the tested range ${pkg.devDependencies[factory]}`);
}

const [{ files }] = JSON.parse(execSync('npm pack --dry-run --json --ignore-scripts', { cwd: root, encoding: 'utf8' }));
const packed = files.map((f) => f.path);
const allowed = /^(dist\/|docs\/|README\.md$|CHANGELOG\.md$|LICENSE$|package\.json$)/;
for (const path of packed) if (!allowed.test(path)) problems.push(`the tarball holds ${path}`);
for (const path of [pkg.bin['nightgate-mcp'], 'dist/server.js', 'docs/tools.md', 'docs/configuration.md', 'README.md', 'CHANGELOG.md', 'LICENSE']) {
  if (!packed.includes(path)) problems.push(`the tarball lacks ${path}`);
}

if (problems.length) {
  for (const problem of problems) console.error(`FAIL: ${problem}`);
  process.exit(1);
}
console.log(`OK: ${pkg.name} ${pkg.version}, ${packed.length} files in the tarball, client ${client}`);
