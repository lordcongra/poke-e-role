import { describe, it, expect } from 'vitest';
import {
    isVariableMovePower,
    formatMovePowerBadge,
    formatDamage,
    matchesPowerFilter,
    buildMoveDiscordMarkdown
} from '../moveLookupUtils';
import type { MoveLookupEntry } from '../../../../utils/api/apiTypes';

describe('moveLookupUtils variable power helpers', () => {
    describe('isVariableMovePower', () => {
        it('returns true for X, Variable, Varies, and NaN on non-Status moves', () => {
            expect(isVariableMovePower('X', 'Physical')).toBe(true);
            expect(isVariableMovePower('x', 'Special')).toBe(true);
            expect(isVariableMovePower('Variable', 'Special')).toBe(true);
            expect(isVariableMovePower('Varies', 'Physical')).toBe(true);
            expect(isVariableMovePower(NaN, 'Physical')).toBe(true);
            expect(isVariableMovePower(NaN)).toBe(true);
        });

        it('treats 0 as variable for Physical/Special moves but not Status moves', () => {
            expect(isVariableMovePower(0, 'Physical')).toBe(true);
            expect(isVariableMovePower(0, 'Special')).toBe(true);
            expect(isVariableMovePower('0', 'Physical')).toBe(true);
            expect(isVariableMovePower(0, 'Status')).toBe(false);
            expect(isVariableMovePower('0', 'Status')).toBe(false);
        });

        it('returns false for Status moves, numeric powers, empty, or undefined', () => {
            expect(isVariableMovePower('X', 'Status')).toBe(false);
            expect(isVariableMovePower(3, 'Physical')).toBe(false);
            expect(isVariableMovePower('3', 'Special')).toBe(false);
            expect(isVariableMovePower(undefined, 'Physical')).toBe(false);
            expect(isVariableMovePower('', 'Physical')).toBe(false);
            expect(isVariableMovePower('support', 'Status')).toBe(false);
        });
    });

    describe('formatMovePowerBadge', () => {
        it('returns Support for Status moves and support power', () => {
            expect(formatMovePowerBadge(0, 'Status')).toBe('Support');
            expect(formatMovePowerBadge(2, 'Status')).toBe('Support');
            expect(formatMovePowerBadge('support', 'Status')).toBe('Support');
        });

        it('returns Variable for variable-power moves', () => {
            expect(formatMovePowerBadge('X', 'Physical')).toBe('Variable');
            expect(formatMovePowerBadge('Variable', 'Special')).toBe('Variable');
            expect(formatMovePowerBadge(NaN, 'Physical')).toBe('Variable');
            expect(formatMovePowerBadge(0, 'Physical')).toBe('Variable');
        });

        it('returns Power N for fixed numeric powers', () => {
            expect(formatMovePowerBadge(3, 'Physical')).toBe('Power 3');
            expect(formatMovePowerBadge('5', 'Special')).toBe('Power 5');
        });
    });

    describe('formatDamage', () => {
        it('formats variable-power moves with Variable instead of NaN, X, or 0', () => {
            expect(formatDamage('Strength', undefined, 'X', 'Physical')).toBe('Strength + Variable');
            expect(formatDamage('Special', undefined, 'Variable', 'Special')).toBe('Special + Variable');
            expect(formatDamage('Strength', undefined, NaN, 'Physical')).toBe('Strength + Variable');
            expect(formatDamage('Strength', undefined, 0, 'Physical')).toBe('Strength + Variable');
            expect(formatDamage(undefined, undefined, 'X', 'Special')).toBe('Variable');
        });

        it('formats Status and fixed numeric powers properly', () => {
            expect(formatDamage(undefined, undefined, 0, 'Status')).toBe('-');
            expect(formatDamage('Strength', undefined, 3, 'Physical')).toBe('Strength + 3');
            expect(formatDamage(undefined, undefined, 2, 'Special')).toBe('+2');
        });
    });

    describe('matchesPowerFilter', () => {
        it('matches variable filter for X, Varies, Variable, NaN, and 0 on non-Status moves', () => {
            expect(matchesPowerFilter('X', 'Physical', ['variable'])).toBe(true);
            expect(matchesPowerFilter('Varies', 'Special', ['variable'])).toBe(true);
            expect(matchesPowerFilter('Variable', 'Physical', ['variable'])).toBe(true);
            expect(matchesPowerFilter(NaN, 'Physical', ['variable'])).toBe(true);
            expect(matchesPowerFilter(0, 'Physical', ['variable'])).toBe(true);
            expect(matchesPowerFilter(0, 'Status', ['variable'])).toBe(false);
        });

        it('matches support and numeric filters', () => {
            expect(matchesPowerFilter(0, 'Status', ['support'])).toBe(true);
            expect(matchesPowerFilter(3, 'Physical', ['3'])).toBe(true);
            expect(matchesPowerFilter(3, 'Physical', [])).toBe(true);
        });
    });

    describe('buildMoveDiscordMarkdown', () => {
        it('uses Variable in Power and Damage lines for variable-power moves', () => {
            const move: MoveLookupEntry = {
                name: 'Fickle Beam',
                type: 'Dragon',
                category: 'Special',
                power: 'X',
                accuracy1: 'Special',
                accuracy2: 'Channel',
                damage1: 'Special',
                target: 'Foe',
                effect: 'Deals variable damage.',
                description: 'A fickle dragon beam.'
            };
            const md = buildMoveDiscordMarkdown(move);
            expect(md).toContain('**Power:** Variable');
            expect(md).toContain('**Damage:** Special + Variable');
        });
    });
});
