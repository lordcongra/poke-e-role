export interface ParsedVersion {
    major: number;
    minor: number;
    patch: number;
    prerelease: string | null;
}

const VERSION_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

/**
 * Parses a semantic version string (e.g. "3.7.10" or "3.7.10-dev") into numeric parts.
 * Returns null if the string cannot be parsed safely.
 */
export function parseVersion(raw: string): ParsedVersion | null {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    const match = VERSION_PATTERN.exec(trimmed);
    if (!match) return null;

    const major = Number(match[1]);
    const minor = Number(match[2]);
    const patch = Number(match[3]);
    if (!Number.isFinite(major) || !Number.isFinite(minor) || !Number.isFinite(patch)) {
        return null;
    }

    return {
        major,
        minor,
        patch,
        prerelease: match[4] ?? null
    };
}

/**
 * Returns true if `remote` represents a strictly newer version than `current`.
 * Handles optional leading "v" and prerelease suffixes such as "-dev" safely:
 * - Numeric major/minor/patch differences take priority.
 * - For identical numeric triples, a stable release (no prerelease) is newer
 *   than a prerelease (e.g. "3.7.10" > "3.7.10-dev").
 * - Malformed version strings safely return false.
 */
export function isNewerVersion(remote: string, current: string): boolean {
    const parsedRemote = parseVersion(remote);
    const parsedCurrent = parseVersion(current);
    if (!parsedRemote || !parsedCurrent) return false;

    if (parsedRemote.major !== parsedCurrent.major) {
        return parsedRemote.major > parsedCurrent.major;
    }
    if (parsedRemote.minor !== parsedCurrent.minor) {
        return parsedRemote.minor > parsedCurrent.minor;
    }
    if (parsedRemote.patch !== parsedCurrent.patch) {
        return parsedRemote.patch > parsedCurrent.patch;
    }

    if (parsedRemote.prerelease === parsedCurrent.prerelease) {
        return false;
    }
    // Stable release (null) is newer than a prerelease (e.g., -dev)
    if (parsedRemote.prerelease === null && parsedCurrent.prerelease !== null) {
        return true;
    }
    return false;
}
