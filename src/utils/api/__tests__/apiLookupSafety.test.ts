import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    loadLocalDataset,
    fetchBasePokemonData,
    fetchPokemonData,
    fetchAbilityData,
    fetchNatureData
} from '@/utils/api/api';
import { fetchWithCache, clearMemoryCache } from '@/utils/api/apiClient';

describe('apiLookupSafety', () => {
    const originalFetch = globalThis.fetch;

    beforeEach(() => {
        clearMemoryCache();
    });

    afterEach(() => {
        globalThis.fetch = originalFetch;
        vi.restoreAllMocks();
    });

    it('returns null with zero fetch calls for non-indexed species, abilities, and natures after loadLocalDataset()', async () => {
        const mockFetch = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                pokemon: [{ name: 'Pikachu', path: '/dataset/pokedex/Pikachu.json' }],
                abilities: [{ name: 'Static', path: '/dataset/abilities/Static.json' }],
                natures: [{ name: 'Hardy', path: '/dataset/natures/Hardy.json' }],
                moves: {},
                items: {}
            })
        });
        globalThis.fetch = mockFetch as unknown as typeof fetch;

        const index = await loadLocalDataset();
        expect(index).not.toBeNull();

        mockFetch.mockClear();

        const [baseMon, mon, ability, nature] = await Promise.all([
            fetchBasePokemonData('NonExistentMon'),
            fetchPokemonData('NonExistentMon'),
            fetchAbilityData('NonExistentAbility'),
            fetchNatureData('NonExistentNature')
        ]);

        expect(baseMon).toBeNull();
        expect(mon).toBeNull();
        expect(ability).toBeNull();
        expect(nature).toBeNull();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it('negative-caches 404 responses in fetchWithCache so repeated lookups do not re-fetch', async () => {
        const mockFetch = vi.fn().mockResolvedValue({
            ok: false,
            status: 404
        });
        globalThis.fetch = mockFetch as unknown as typeof fetch;

        const first = await fetchWithCache('/dataset/pokedex/Missing.json', 'missing_mon_key', 'Missing');
        const second = await fetchWithCache('/dataset/pokedex/Missing.json', 'missing_mon_key', 'Missing');

        expect(first).toBeNull();
        expect(second).toBeNull();
        expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('resolves hyphen, spacing, and trailing-whitespace variants for moves and abilities', async () => {
        vi.resetModules();
        const freshApi = await import('@/utils/api/api');

        expect(freshApi.normalizeEntityLookupKey('Freeze-Dry')).toBe('freezedry');
        expect(freshApi.normalizeEntityLookupKey('Freeze Dry')).toBe('freezedry');
        expect(freshApi.normalizeEntityLookupKey('Strength ')).toBe('strength');

        const mockFetch = vi.fn().mockImplementation(async (url: string) => {
            if (url.includes('index.json')) {
                return {
                    ok: true,
                    json: async () => ({
                        pokemon: [],
                        abilities: [{ name: 'Soul-Heart', path: '/dataset/abilities/Soul Heart.json' }],
                        natures: [],
                        moves: {
                            basic: {
                                power_1: [{ name: 'Mud-Slap', path: '/dataset/moves/basic/power_1/Mud-Slap.json' }],
                                power_3: [
                                    { name: 'Freeze-Dry', path: '/dataset/moves/basic/power_3/Freeze-Dry.json' },
                                    { name: 'Strength', path: '/dataset/moves/basic/power_3/Strength.json' },
                                    { name: 'Will-O-Wisp', path: '/dataset/moves/support/Will-O-Wisp.json' }
                                ]
                            }
                        },
                        items: {}
                    })
                };
            }
            return {
                ok: true,
                json: async () => ({ Name: url })
            };
        });
        globalThis.fetch = mockFetch as unknown as typeof fetch;

        await freshApi.loadLocalDataset();

        expect(freshApi.getCanonicalMoveName('Freeze Dry')).toBe('Freeze-Dry');
        expect(freshApi.getCanonicalMoveName('Mud Slap')).toBe('Mud-Slap');
        expect(freshApi.getCanonicalMoveName('Soft Boiled')).toBe('Soft-Boiled');
        expect(freshApi.getCanonicalMoveName('Will O Wisp')).toBe('Will-O-Wisp');
        expect(freshApi.getCanonicalMoveName('Strength ')).toBe('Strength');

        const [freezeDry, strength, willOWisp, soulHeart] = await Promise.all([
            freshApi.fetchMoveData('Freeze Dry'),
            freshApi.fetchMoveData('Strength '),
            freshApi.fetchMoveData('Will O Wisp'),
            freshApi.fetchAbilityData('Soul Heart')
        ]);

        expect(freezeDry).not.toBeNull();
        expect(strength).not.toBeNull();
        expect(willOWisp).not.toBeNull();
        expect(soulHeart).not.toBeNull();
    });
});
