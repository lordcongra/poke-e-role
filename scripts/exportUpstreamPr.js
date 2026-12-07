import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { extractOverrides } from './extractOverrides.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '..');
const OVERRIDES_DIR = path.join(ROOT_DIR, 'data', 'overrides');

const CATEGORY_MAP = {
    moves: 'Moves',
    items: 'Items',
    pokedex: 'Pokedex',
    abilities: 'Abilities',
    natures: 'Natures'
};

function printHelp() {
    console.log(`
Usage: node scripts/exportUpstreamPr.js --target <path> [options]

Exports flat dataset overrides from data/overrides/ into a local clone of
Pokerole-Software-Development/Pokerole-Data (v3.0/) without changing its
folder structure.

Options:
  --target <path>       Path to local Pokerole-Data fork root (required)
  --category <name>     One of: moves, items, pokedex, abilities, natures, all (default: all)
  --apply-ignored       Delete upstream files listed in data/overrides/ignored.json
                        (off by default so breaking renames can be a separate PR)
  --no-extract          Skip running extractOverrides() before exporting
  --dry-run             Preview changes without writing or deleting files
  -h, --help            Show this help message
`);
}

function parseArgs(argv) {
    const opts = {
        target: '',
        category: 'all',
        applyIgnored: false,
        noExtract: false,
        dryRun: false,
        help: false
    };

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '-h' || arg === '--help') {
            opts.help = true;
        } else if (arg === '--apply-ignored') {
            opts.applyIgnored = true;
        } else if (arg === '--no-extract') {
            opts.noExtract = true;
        } else if (arg === '--dry-run') {
            opts.dryRun = true;
        } else if (arg === '--target' && i + 1 < argv.length) {
            opts.target = argv[++i];
        } else if (arg.startsWith('--target=')) {
            opts.target = arg.slice('--target='.length);
        } else if (arg === '--category' && i + 1 < argv.length) {
            opts.category = argv[++i].toLowerCase();
        } else if (arg.startsWith('--category=')) {
            opts.category = arg.slice('--category='.length).toLowerCase();
        } else {
            throw new Error(`Unknown or incomplete argument: ${arg}`);
        }
    }

    return opts;
}

function isDeepEqual(obj1, obj2) {
    if (obj1 === obj2) return true;
    if (typeof obj1 !== 'object' || obj1 === null || typeof obj2 !== 'object' || obj2 === null) {
        return false;
    }
    if (Array.isArray(obj1) !== Array.isArray(obj2)) return false;
    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);
    if (keys1.length !== keys2.length) return false;
    for (const key of keys1) {
        if (!Object.prototype.hasOwnProperty.call(obj2, key) || !isDeepEqual(obj1[key], obj2[key])) {
            return false;
        }
    }
    return true;
}

function loadIgnoredConfig() {
    const ignoredPath = path.join(OVERRIDES_DIR, 'ignored.json');
    if (!fs.existsSync(ignoredPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(ignoredPath, 'utf-8'));
    } catch (err) {
        console.warn(`⚠️ Failed to parse ignored.json: ${err.message}`);
        return {};
    }
}

function resolveV3Dir(targetPath) {
    const resolved = path.resolve(targetPath);
    const v3Subdir = path.join(resolved, 'v3.0');
    if (fs.existsSync(v3Subdir) && fs.statSync(v3Subdir).isDirectory()) {
        return v3Subdir;
    }
    if (path.basename(resolved) === 'v3.0' && fs.existsSync(resolved)) {
        return resolved;
    }
    throw new Error(`Could not find v3.0/ directory inside target path: ${resolved}`);
}

function main() {
    let opts;
    try {
        opts = parseArgs(process.argv.slice(2));
    } catch (err) {
        console.error(`❌ ${err.message}`);
        printHelp();
        process.exit(1);
    }

    if (opts.help) {
        printHelp();
        return;
    }

    if (!opts.target) {
        console.error('❌ Missing required --target <path> argument.');
        printHelp();
        process.exit(1);
    }

    const validCategories = [...Object.keys(CATEGORY_MAP), 'all'];
    if (!validCategories.includes(opts.category)) {
        console.error(`❌ Invalid --category "${opts.category}". Expected one of: ${validCategories.join(', ')}`);
        process.exit(1);
    }

    let targetV3Dir;
    try {
        targetV3Dir = resolveV3Dir(opts.target);
    } catch (err) {
        console.error(`❌ ${err.message}`);
        process.exit(1);
    }

    if (!opts.noExtract) {
        extractOverrides();
    }

    const categoriesToProcess = opts.category === 'all' ? Object.keys(CATEGORY_MAP) : [opts.category];
    const ignoredConfig = opts.applyIgnored ? loadIgnoredConfig() : {};

    let totalCopied = 0;
    let totalDeleted = 0;
    let totalUnchanged = 0;

    console.log(`\n📦 Exporting overrides to ${targetV3Dir}${opts.dryRun ? ' (DRY RUN)' : ''}...`);

    for (const cat of categoriesToProcess) {
        const upstreamFolder = CATEGORY_MAP[cat];
        const srcDir = path.join(OVERRIDES_DIR, cat);
        const destDir = path.join(targetV3Dir, upstreamFolder);

        if (!fs.existsSync(destDir) && !opts.dryRun) {
            fs.mkdirSync(destDir, { recursive: true });
        }

        let copied = 0;
        let unchanged = 0;
        let deleted = 0;

        if (fs.existsSync(srcDir)) {
            const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.json') && f !== 'ignored.json');
            for (const fileName of files) {
                const srcFile = path.join(srcDir, fileName);
                const destFile = path.join(destDir, fileName);

                const rawSrc = fs.readFileSync(srcFile, 'utf-8');
                const parsedSrc = JSON.parse(rawSrc);

                if (parsedSrc.deleted === true || parsedSrc._deleted === true) {
                    continue;
                }

                if (fs.existsSync(destFile)) {
                    try {
                        const parsedDest = JSON.parse(fs.readFileSync(destFile, 'utf-8'));
                        if (isDeepEqual(parsedSrc, parsedDest)) {
                            unchanged++;
                            continue;
                        }
                    } catch {
                        // Target file invalid JSON; overwrite it
                    }
                }

                if (!opts.dryRun) {
                    fs.writeFileSync(destFile, JSON.stringify(parsedSrc, null, 4) + '\n', 'utf-8');
                }
                copied++;
            }
        }

        if (opts.applyIgnored && Array.isArray(ignoredConfig[cat])) {
            for (const ignoredFile of ignoredConfig[cat]) {
                const targetIgnored = path.join(destDir, ignoredFile);
                if (fs.existsSync(targetIgnored)) {
                    if (!opts.dryRun) {
                        fs.unlinkSync(targetIgnored);
                    }
                    deleted++;
                }
            }
        }

        totalCopied += copied;
        totalUnchanged += unchanged;
        totalDeleted += deleted;

        console.log(
            `  • ${upstreamFolder}: ${copied} written, ${unchanged} unchanged` +
                (opts.applyIgnored ? `, ${deleted} deleted` : '')
        );
    }

    console.log(
        `\n✅ Export ${opts.dryRun ? 'preview ' : ''}complete: ${totalCopied} written, ${totalUnchanged} unchanged` +
            (opts.applyIgnored ? `, ${totalDeleted} deleted` : '') +
            '.'
    );
    console.log('\nNext steps in your Pokerole-Data fork:');
    console.log(`  cd "${path.dirname(targetV3Dir)}"`);
    console.log('  git status');
    console.log('  git diff --stat');
}

main();
