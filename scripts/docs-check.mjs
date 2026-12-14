import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const docsDir = path.join(repoRoot, 'docs');
const docsReadmePath = path.join(docsDir, 'README.md');
const decisionsReadmePath = path.join(docsDir, 'decisions', 'README.md');

function walkMarkdownFiles(dir, ignoreDirs = new Set()) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (ignoreDirs.has(entry.name)) continue;
      results.push(...walkMarkdownFiles(fullPath, ignoreDirs));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(fullPath);
    }
  }
  return results;
}

function normalizePosix(p) {
  return p.split(path.sep).join('/');
}

function extractRelativeLinks(markdown) {
  const links = [];
  const regex = /\[[^\]]+\]\(([^)#]+)(?:#[^)]+)?\)/g;
  let match;
  while ((match = regex.exec(markdown)) !== null) {
    const target = match[1].trim();
    if (
      !target ||
      target.startsWith('http://') ||
      target.startsWith('https://') ||
      target.startsWith('mailto:')
    ) {
      continue;
    }
    links.push(target);
  }
  return links;
}

const errors = [];

// 1. Collect active markdown files to verify relative links
const activeDocFiles = walkMarkdownFiles(docsDir, new Set(['archive']));
const componentDocs = [
  path.join(repoRoot, 'README.md'),
  path.join(repoRoot, 'AGENTS.md'),
  ...walkMarkdownFiles(path.join(repoRoot, 'contracts')),
  ...walkMarkdownFiles(path.join(repoRoot, 'services'), new Set(['node_modules', 'dist'])),
  ...walkMarkdownFiles(path.join(repoRoot, 'apps'), new Set(['node_modules', 'dist', 'build'])),
  ...walkMarkdownFiles(path.join(repoRoot, 'packages'), new Set(['node_modules', 'dist'])),
].filter((filePath) => fs.existsSync(filePath));

const allCheckedFiles = Array.from(new Set([...activeDocFiles, ...componentDocs]));

for (const filePath of allCheckedFiles) {
  const content = fs.readFileSync(filePath, 'utf8');
  const dirName = path.dirname(filePath);
  for (const target of extractRelativeLinks(content)) {
    const resolved = path.resolve(dirName, target);
    if (!fs.existsSync(resolved)) {
      errors.push(
        `Broken link in ${normalizePosix(path.relative(repoRoot, filePath))}: "${target}"`,
      );
    }
  }
}

// 2. Verify every active file under docs/ is registered in docs/README.md or docs/decisions/README.md
const docsReadmeContent = fs.readFileSync(docsReadmePath, 'utf8');
const decisionsReadmeContent = fs.readFileSync(decisionsReadmePath, 'utf8');

const registeredInDocsReadme = new Set(
  extractRelativeLinks(docsReadmeContent).map((target) =>
    path.resolve(path.dirname(docsReadmePath), target),
  ),
);
const registeredInDecisionsReadme = new Set(
  extractRelativeLinks(decisionsReadmeContent).map((target) =>
    path.resolve(path.dirname(decisionsReadmePath), target),
  ),
);

for (const filePath of activeDocFiles) {
  if (filePath === docsReadmePath) continue;

  const isDecisionRecord =
    path.dirname(filePath) === path.join(docsDir, 'decisions') &&
    path.basename(filePath) !== 'README.md';

  if (isDecisionRecord) {
    if (!registeredInDecisionsReadme.has(filePath)) {
      errors.push(
        `Unregistered ADR (missing from docs/decisions/README.md): ${normalizePosix(path.relative(repoRoot, filePath))}`,
      );
    }
  } else if (!registeredInDocsReadme.has(filePath)) {
    errors.push(
      `Unregistered doc (missing from docs/README.md): ${normalizePosix(path.relative(repoRoot, filePath))}`,
    );
  }
}

if (errors.length > 0) {
  console.error('Documentation check failed:');
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

console.log(
  `Documentation check passed (${allCheckedFiles.length} markdown files verified, ${activeDocFiles.length} active docs registered).`,
);
