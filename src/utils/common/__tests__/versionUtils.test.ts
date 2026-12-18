import { describe, it, expect } from 'vitest';
import { isNewerVersion, parseVersion } from '@/utils/common/versionUtils';

describe('versionUtils', () => {
    describe('parseVersion', () => {
        it('parses standard X.Y.Z versions', () => {
            expect(parseVersion('3.7.10')).toEqual({
                major: 3,
                minor: 7,
                patch: 10,
                prerelease: null
            });
        });

        it('parses versions with optional leading v and -dev suffix', () => {
            expect(parseVersion('v3.7.10-dev')).toEqual({
                major: 3,
                minor: 7,
                patch: 10,
                prerelease: 'dev'
            });
        });

        it('returns null for malformed inputs', () => {
            expect(parseVersion('')).toBeNull();
            expect(parseVersion('invalid')).toBeNull();
            expect(parseVersion('3.7')).toBeNull();
            expect(parseVersion('3.7.x')).toBeNull();
        });
    });

    describe('isNewerVersion', () => {
        it('detects newer patch, minor, and major versions', () => {
            expect(isNewerVersion('3.7.10', '3.7.9')).toBe(true);
            expect(isNewerVersion('3.8.0', '3.7.99')).toBe(true);
            expect(isNewerVersion('4.0.0', '3.99.99')).toBe(true);
        });

        it('returns false for equal or older versions', () => {
            expect(isNewerVersion('3.7.10', '3.7.10')).toBe(false);
            expect(isNewerVersion('3.7.9', '3.7.10')).toBe(false);
            expect(isNewerVersion('3.6.99', '3.7.0')).toBe(false);
            expect(isNewerVersion('2.9.9', '3.0.0')).toBe(false);
        });

        it('handles -dev prerelease suffixes safely', () => {
            expect(isNewerVersion('3.7.10', '3.7.10-dev')).toBe(true);
            expect(isNewerVersion('3.7.10-dev', '3.7.10')).toBe(false);
            expect(isNewerVersion('3.7.10-dev', '3.7.10-dev')).toBe(false);
            expect(isNewerVersion('3.7.11-dev', '3.7.10')).toBe(true);
            expect(isNewerVersion('3.7.10-dev', '3.7.9-dev')).toBe(true);
            expect(isNewerVersion('3.7.9-dev', '3.7.10')).toBe(false);
        });

        it('handles leading v and whitespace', () => {
            expect(isNewerVersion(' v3.7.10 ', '3.7.9')).toBe(true);
            expect(isNewerVersion('3.7.9', 'v3.7.10')).toBe(false);
        });

        it('returns false when either version is invalid', () => {
            expect(isNewerVersion('not-a-version', '3.7.9')).toBe(false);
            expect(isNewerVersion('3.7.10', '')).toBe(false);
            expect(isNewerVersion('3.7', '3.6')).toBe(false);
        });
    });
});
