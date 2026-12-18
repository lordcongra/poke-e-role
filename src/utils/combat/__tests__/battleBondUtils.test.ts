import { describe, it, expect } from 'vitest';
import {
    OFFICIAL_BATTLE_BOND_ENTRIES,
    createEmptyBattleBondState,
    normalizeBattleBondState,
    getAllBattleBondEntries,
    getEffectiveEntryValues,
    isBattleBondUnlocked,
    isBattleBondPartyCapped,
    getBattleBondSummary,
    groupBattleBondEntriesByTier,
    formatBattleBondBroadcast
} from '../battleBondUtils';

describe('battleBondUtils', () => {
    it('encodes the 5 official Battle Bond levels with correct thresholds', () => {
        expect(OFFICIAL_BATTLE_BOND_ENTRIES).toHaveLength(5);
        expect(OFFICIAL_BATTLE_BOND_ENTRIES.map((e) => [e.tier, e.title, e.minHappy, e.minLoyal])).toEqual([
            [1, 'I wanna be the very best', 3, 3],
            [2, "You teach me, I'll teach you!", 4, 3],
            [3, 'And I believe!', 4, 4],
            [4, 'Oh, we are unbeatable!', 5, 4],
            [5, 'Together Forever', 5, 5]
        ]);
    });

    it('matches key official Corebook v3.1 rule phrases for all 5 levels', () => {
        const [lv1, lv2, lv3, lv4, lv5] = OFFICIAL_BATTLE_BOND_ENTRIES;
        expect(lv1.description).toContain('Re-roll all dice in one of your Rolls');
        expect(lv1.description).toContain('extra Training Points');
        expect(lv2.description).toContain('Roll 5 Chance dice');
        expect(lv2.description).toContain('full Damage Pool');
        expect(lv3.description).toContain('recover one Will point');
        expect(lv3.description).toContain('Add 3 Extra damage dice');
        expect(lv4.description).toContain('Go first in the initiative order');
        expect(lv4.description).toContain('Trainer Zone');
        expect(lv5.description).toContain('Your Pokémon transforms');
        expect(lv5.description).toContain('0 HP, it will remain conscious until the end of the Round');
    });

    it('computes unlocked tiers and summary counts accurately', () => {
        const empty = createEmptyBattleBondState();
        expect(getBattleBondSummary(2, 2, empty)).toEqual({
            effectiveTier: 0,
            unlockedCount: 0,
            unusedUnlockedCount: 0,
            cappedCount: 0,
            totalEntries: 5
        });

        expect(getBattleBondSummary(4, 3, empty)).toEqual({
            effectiveTier: 2,
            unlockedCount: 2,
            unusedUnlockedCount: 2,
            cappedCount: 0,
            totalEntries: 5
        });

        const withUsed = { ...empty, usedIds: ['bb-lv1'] };
        expect(getBattleBondSummary(5, 5, withUsed)).toEqual({
            effectiveTier: 5,
            unlockedCount: 5,
            unusedUnlockedCount: 4,
            cappedCount: 0,
            totalEntries: 5
        });
    });

    it('applies soft partyCap dimming without hard-blocking higher tiers', () => {
        const state = { ...createEmptyBattleBondState(), partyCap: 3, usedIds: ['bb-lv2'] };
        expect(isBattleBondPartyCapped(OFFICIAL_BATTLE_BOND_ENTRIES[2], 3)).toBe(false);
        expect(isBattleBondPartyCapped(OFFICIAL_BATTLE_BOND_ENTRIES[3], 3)).toBe(true);
        expect(isBattleBondUnlocked(OFFICIAL_BATTLE_BOND_ENTRIES[4], 5, 5, {})).toBe(true);

        const summary = getBattleBondSummary(5, 5, state);
        expect(summary.effectiveTier).toBe(3);
        expect(summary.unlockedCount).toBe(3);
        expect(summary.unusedUnlockedCount).toBe(2);
        expect(summary.cappedCount).toBe(2);
    });

    it('supports multiple entries per tier and custom tiers beyond Lv 5', () => {
        const state = {
            ...createEmptyBattleBondState(),
            customEntries: [
                {
                    id: 'custom-lv2',
                    tier: 2,
                    title: 'Sync Dash',
                    minHappy: 3,
                    minLoyal: 3,
                    description: 'Homebrew alternate Lv 2 bond.',
                    isCustom: true
                },
                {
                    id: 'custom-lv6',
                    tier: 6,
                    title: 'Beyond Infinity',
                    minHappy: 6,
                    minLoyal: 6,
                    description: 'Homebrew Lv 6 bond.',
                    isCustom: true
                }
            ]
        };

        const all = getAllBattleBondEntries(state);
        expect(all).toHaveLength(7);

        const grouped = groupBattleBondEntriesByTier(all);
        expect(grouped.map((g) => g.tier)).toEqual([1, 2, 3, 4, 5, 6]);
        expect(grouped[1].entries).toHaveLength(2);
        expect(grouped[5].entries[0].id).toBe('custom-lv6');

        expect(getBattleBondSummary(6, 6, state).effectiveTier).toBe(6);
        expect(getBattleBondSummary(5, 5, state).effectiveTier).toBe(5);
    });

    it('applies custom overrides and formats broadcast text', () => {
        const overrides = {
            'bb-lv1': {
                title: 'Homebrew First Bond',
                description: 'Reroll 3 dice once per battle.',
                minHappy: 2,
                minLoyal: 2
            }
        };
        const eff = getEffectiveEntryValues(OFFICIAL_BATTLE_BOND_ENTRIES[0], overrides);
        expect(eff.hasOverride).toBe(true);
        expect(eff.title).toBe('Homebrew First Bond');
        expect(isBattleBondUnlocked(OFFICIAL_BATTLE_BOND_ENTRIES[0], 2, 2, overrides)).toBe(true);

        const msg = formatBattleBondBroadcast('Sparky', OFFICIAL_BATTLE_BOND_ENTRIES[0], overrides);
        expect(msg.title).toBe('Sparky — Battle Bond Lv 1: Homebrew First Bond');
        expect(msg.description).toContain('Reroll 3 dice once per battle.');
        expect(msg.description).toContain('Happy 2 / Loyal 2');
    });

    it('normalizes malformed or empty raw state safely', () => {
        expect(normalizeBattleBondState(null)).toEqual(createEmptyBattleBondState());
        expect(
            normalizeBattleBondState({
                usedIds: ['a', 'a', '  '],
                partyCap: '0',
                customOverrides: { 'bb-lv1': { minHappy: -2, title: 'T' } },
                customEntries: [{ id: 'c1', tier: 7, title: 'X', minHappy: 6, minLoyal: 5, description: 'D' }]
            })
        ).toEqual({
            usedIds: ['a'],
            partyCap: 0,
            customOverrides: { 'bb-lv1': { minHappy: 0, title: 'T' } },
            customEntries: [
                { id: 'c1', tier: 7, title: 'X', minHappy: 6, minLoyal: 5, description: 'D', isCustom: true }
            ]
        });
    });
});
