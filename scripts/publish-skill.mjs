import { existsSync, readFileSync, statSync, writeFileSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..');
const defaultStudioSkillsDir = resolve(projectRoot, '..', 'khatwa-skill-studio', 'skills');

const R2_BUCKET = 'khatwa-skills-assets';
const D1_DATABASE = 'khatwa-skills-db';

function usage() {
  console.log(`Usage:
  npm run publish-skill -- <skill-id> [--dry-run] [--skip-r2] [--skip-d1] [--studio-dir <path>]

Reads directly from:
  <studio-dir>/<skill-id>.skill
  <studio-dir>/<skill-id>.release.json

Default <studio-dir>:
  ${defaultStudioSkillsDir}
`);
}

function sqlString(value) {
  if (value === null || value === undefined) return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

function sqlJsonArray(value, fallback = []) {
  const arr = Array.isArray(value) ? value : fallback;
  return sqlString(JSON.stringify(arr));
}

function runWrangler(args, dryRun) {
  const cmdStr = `npx wrangler ${args.join(' ')}`;
  console.log(`> ${cmdStr}`);
  if (dryRun) return;
  const res = spawnSync('npx', ['wrangler', ...args], {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmdStr}`);
  }
}

const rawArgs = process.argv.slice(2);
if (rawArgs.length === 0 || rawArgs.includes('--help') || rawArgs.includes('-h')) {
  usage();
  process.exit(0);
}

let skillId = '';
let dryRun = false;
let skipR2 = false;
let skipD1 = false;
let studioSkillsDir = defaultStudioSkillsDir;

for (let i = 0; i < rawArgs.length; i++) {
  const arg = rawArgs[i];
  if (arg === '--dry-run') dryRun = true;
  else if (arg === '--skip-r2') skipR2 = true;
  else if (arg === '--skip-d1') skipD1 = true;
  else if (arg === '--studio-dir') {
    studioSkillsDir = resolve(rawArgs[++i] || '');
  } else if (!arg.startsWith('--') && !skillId) {
    skillId = arg.replace(/\.skill$/i, '');
  }
}

if (!skillId || !/^[a-z0-9][a-z0-9-]*$/.test(skillId)) {
  console.error(`Error: invalid or missing skill id "${skillId}". Use lowercase letters, digits, and hyphens.`);
  process.exit(1);
}

const skillFilePath = join(studioSkillsDir, `${skillId}.skill`);
const releaseJsonPath = join(studioSkillsDir, `${skillId}.release.json`);

if (!existsSync(skillFilePath)) {
  console.error(`Error: .skill file not found: ${skillFilePath}`);
  process.exit(1);
}
if (!existsSync(releaseJsonPath)) {
  console.error(`Error: release metadata file not found: ${releaseJsonPath}`);
  console.error(`Copy _template.release.json to ${skillId}.release.json and fill in the fields first.`);
  process.exit(1);
}

const stat = statSync(skillFilePath);
if (stat.size === 0) {
  console.error(`Error: .skill file is empty: ${skillFilePath}`);
  process.exit(1);
}

const meta = JSON.parse(readFileSync(releaseJsonPath, 'utf8'));
const required = ['id', 'title', 'short_title', 'one_liner', 'summary'];
for (const key of required) {
  if (!meta[key] || typeof meta[key] !== 'string' || !meta[key].trim()) {
    console.error(`Error: missing required field "${key}" in ${releaseJsonPath}`);
    process.exit(1);
  }
}
if (meta.id !== skillId) {
  console.error(`Error: release.json id "${meta.id}" does not match argument "${skillId}".`);
  process.exit(1);
}

const fileName = meta.file_name || `${skillId}.skill`;
const storagePath = meta.storage_path || `skills/${fileName}`;
const command = meta.command || `/${skillId}`;

const sql = `INSERT INTO skills (
  id, item_type, demo_variant, status, category, category_label,
  file_name, storage_path, command, version,
  title, short_title, one_liner, summary, deliverable,
  demo_tagline, demo_steps, example_prompt, highlights,
  package_files, skill_md_preview, video_src, video_poster, sort_order,
  updated_at
) VALUES (
  ${sqlString(meta.id)},
  ${sqlString(meta.item_type || 'skill')},
  ${sqlString(meta.demo_variant || 'motion-reel')},
  ${sqlString(meta.status || 'available')},
  ${sqlString(meta.category || 'motion')},
  ${sqlString(meta.category_label || 'موشن وإعلانات')},
  ${sqlString(fileName)},
  ${sqlString(storagePath)},
  ${sqlString(command)},
  ${sqlString(meta.version || 'v1.0')},
  ${sqlString(meta.title)},
  ${sqlString(meta.short_title)},
  ${sqlString(meta.one_liner)},
  ${sqlString(meta.summary)},
  ${sqlString(meta.deliverable || 'ملف جاهز للتحميل الفوري')},
  ${sqlString(meta.demo_tagline || meta.one_liner)},
  ${sqlJsonArray(meta.demo_steps, ['ارفع الملف', 'اكتب فكرتك', 'استلم النتيجة'])},
  ${sqlString(meta.example_prompt || '')},
  ${sqlJsonArray(meta.highlights, [])},
  ${sqlJsonArray(meta.package_files, ['SKILL.md'])},
  ${sqlJsonArray(meta.skill_md_preview, [])},
  ${sqlString(meta.video_src || null)},
  ${sqlString(meta.video_poster || null)},
  ${Number.isFinite(Number(meta.sort_order)) ? Number(meta.sort_order) : 100},
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
)
ON CONFLICT(id) DO UPDATE SET
  item_type = excluded.item_type,
  demo_variant = excluded.demo_variant,
  status = excluded.status,
  category = excluded.category,
  category_label = excluded.category_label,
  file_name = excluded.file_name,
  storage_path = excluded.storage_path,
  command = excluded.command,
  version = excluded.version,
  title = excluded.title,
  short_title = excluded.short_title,
  one_liner = excluded.one_liner,
  summary = excluded.summary,
  deliverable = excluded.deliverable,
  demo_tagline = excluded.demo_tagline,
  demo_steps = excluded.demo_steps,
  example_prompt = excluded.example_prompt,
  highlights = excluded.highlights,
  package_files = excluded.package_files,
  skill_md_preview = excluded.skill_md_preview,
  video_src = excluded.video_src,
  video_poster = excluded.video_poster,
  sort_order = excluded.sort_order,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');
`;

console.log(`Skill:   ${meta.title} (${meta.id})`);
console.log(`Package: ${skillFilePath} (${(stat.size / 1024).toFixed(1)} KB)`);
console.log(`R2 Key:  ${R2_BUCKET}/${storagePath}`);
console.log(`D1 DB:   ${D1_DATABASE}`);
if (dryRun) console.log('Mode:    DRY RUN (no remote changes will be made)\n');

if (!skipR2) {
  runWrangler(
    [
      'r2',
      'object',
      'put',
      `${R2_BUCKET}/${storagePath}`,
      '--file',
      skillFilePath,
      '--content-type',
      'application/zip',
      '--remote',
    ],
    dryRun
  );
}

if (!skipD1) {
  if (dryRun) {
    console.log('\n--- Generated SQL ---\n' + sql);
    runWrangler(['d1', 'execute', D1_DATABASE, '--remote', '--file', '<temp-sql-file>'], true);
  } else {
    const tmpSql = join(tmpdir(), `khatwa-publish-${skillId}-${Date.now()}.sql`);
    try {
      writeFileSync(tmpSql, sql, 'utf8');
      runWrangler(['d1', 'execute', D1_DATABASE, '--remote', '--file', tmpSql], false);
    } finally {
      if (existsSync(tmpSql)) unlinkSync(tmpSql);
    }
  }
}

console.log(dryRun ? '\nDry run passed.' : '\nPublished to Cloudflare R2 + D1 successfully.');
console.log('Reminder: keep src/config/skills.ts, NAMING.md, and public/videos/ synced before running a Pages deploy.');
