import type { MoveLookupEntry } from '../../../utils/api/apiTypes';
import { useCharacterStore } from '../../../store/useCharacterStore';
import { fetchMoveData } from '../../../utils/api/api';

export const BASIC_POWERS = ['1', '2', '3'];
export const HIGH_POWERS = ['4', '5', '6', '7', '8', '10'];

/**
 * Convert PascalCase or camelCase attribute keys into human-readable labels.
 */
export function formatAttributeName(rawKey: string): string {
    const formatted = rawKey.replace(/([a-z])([A-Z])/g, '$1 $2');
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/**
 * Determine whether a move's power is variable (e.g., "X", "Variable", "Varies", NaN, or 0 for non-Status moves).
 */
export function isVariableMovePower(power: number | string | undefined, category?: string): boolean {
    if (category === 'Status') return false;
    if (power === undefined) return false;

    if (typeof power === 'number') {
        return !Number.isFinite(power) || power === 0;
    }

    const trimmed = power.trim().toLowerCase();
    if (trimmed === '' || trimmed === 'support') return false;
    if (trimmed === 'x' || trimmed === 'varies' || trimmed.includes('var')) return true;

    const numeric = Number(trimmed);
    return !Number.isFinite(numeric) || numeric === 0;
}

/**
 * Format the power badge label for a move ("Support", "Variable", or "Power N").
 */
export function formatMovePowerBadge(power: number | string | undefined, category?: string): string {
    const normalized = String(power ?? '')
        .trim()
        .toLowerCase();
    if (category === 'Status' || normalized === 'support') {
        return 'Support';
    }
    if (isVariableMovePower(power, category)) {
        return 'Variable';
    }
    return `Power ${power}`;
}

/**
 * Check if a move matches the active power filter selection.
 */
export function matchesPowerFilter(power: number | string, category: string, selectedPowers: string[]): boolean {
    if (selectedPowers.length === 0) return true;

    const powerStr = String(power).trim().toLowerCase();
    const isStatus = category === 'Status' || powerStr === 'support';
    const isVariable = isVariableMovePower(power, category);

    if (selectedPowers.includes('support') && isStatus) {
        return true;
    }
    if (selectedPowers.includes('variable') && isVariable) {
        return true;
    }

    if (selectedPowers.includes(powerStr)) {
        return true;
    }

    return false;
}

/**
 * Convert CamelCase or PascalCase stat names (e.g. "SameAsCopiedMove") into spaced words ("Same As Copied Move").
 */
export function formatStatName(raw?: string): string {
    if (!raw) return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    return trimmed
        .split('/')
        .map((segment) =>
            segment
                .trim()
                .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
                .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
                .trim()
        )
        .join(' / ');
}

/**
 * Format Accuracy string from Accuracy1 and Accuracy2.
 */
export function formatAccuracy(acc1?: string, acc2?: string): string {
    const s1 = formatStatName(acc1);
    const s2 = formatStatName(acc2);
    const parts = [s1, s2].filter((p) => Boolean(p) && p.toLowerCase() !== 'none');
    return parts.length > 0 ? parts.join(' + ') : 'None';
}

/**
 * Format Damage string from Damage1, Damage2, and Power.
 */
export function formatDamage(dmg1?: string, dmg2?: string, power?: number | string, category?: string): string {
    const s1 = formatStatName(dmg1);
    const s2 = formatStatName(dmg2);
    const isVariable = isVariableMovePower(power, category);
    const hasPower =
        !isVariable &&
        power !== undefined &&
        power !== 0 &&
        String(power).trim() !== '' &&
        String(power).trim() !== '0';

    let statPart = '';
    if (s1 && s2 && s2 !== 'None') {
        const s2Lower = s2.toLowerCase();
        const isAttribute =
            /^(?:str|dex|vit|spe|ins|will|tou|coo|bea|cut|cle)/.test(s2Lower) ||
            [
                'strength',
                'dexterity',
                'vitality',
                'special',
                'insight',
                'will',
                'tough',
                'cool',
                'beauty',
                'cute',
                'clever'
            ].some((st) => s2Lower.includes(st));
        statPart = isAttribute ? `${s1} / ${s2}` : `${s1} + ${s2}`;
    } else if (s1 && s1 !== 'None') {
        statPart = s1;
    } else if (s2 && s2 !== 'None') {
        statPart = s2;
    }

    if (!statPart) {
        if (isVariable) return 'Variable';
        return hasPower ? `+${power}` : '-';
    }
    if (isVariable) return `${statPart} + Variable`;
    return hasPower ? `${statPart} + ${power}` : statPart;
}

/**
 * Generate Discord-ready markdown summary for a move.
 */
export function buildMoveDiscordMarkdown(move: MoveLookupEntry): string {
    const accStr = formatAccuracy(move.accuracy1, move.accuracy2);
    const dmgStr = formatDamage(move.damage1, move.damage2, move.power, move.category);

    const powerLabel =
        move.category === 'Status' ||
        String(move.power ?? '')
            .trim()
            .toLowerCase() === 'support'
            ? 'Support'
            : isVariableMovePower(move.power, move.category)
              ? 'Variable'
              : String(move.power);

    const activeAttrs = move.attributes
        ? Object.entries(move.attributes)
              .filter(([, val]) => Boolean(val))
              .map(([key, val]) =>
                  typeof val === 'boolean' ? formatAttributeName(key) : `${formatAttributeName(key)}: ${val}`
              )
        : [];
    const attrText = activeAttrs.length > 0 ? `\n> **Attributes:** ${activeAttrs.join(', ')}` : '';

    const lines: string[] = [
        `## **${move.name}**`,
        `> **Type:** ${move.type} | **Category:** ${move.category} | **Power:** ${powerLabel}`,
        `> **Accuracy:** ${accStr} | **Damage:** ${dmgStr}`,
        `> **Target:** ${move.target || 'None'}${attrText}`,
        '',
        '**Effect:**',
        move.effect || 'No effect provided.'
    ];

    if (move.description) {
        lines.push('', `*${move.description}*`);
    }

    lines.push('', '-# Powered by Pokérole Autosheet');

    return lines.join('\n');
}

/**
 * Generate broadcast description for Owlbear Rodeo chat.
 */
export function buildMoveBroadcast(move: MoveLookupEntry): { title: string; desc: string } {
    const accStr = formatAccuracy(move.accuracy1, move.accuracy2);
    const dmgStr = formatDamage(move.damage1, move.damage2, move.power, move.category);
    const powerText =
        move.category === 'Status'
            ? 'Support'
            : isVariableMovePower(move.power, move.category)
              ? 'Variable'
              : String(move.power);

    const activeAttrs = move.attributes
        ? Object.entries(move.attributes)
              .filter(([, val]) => Boolean(val))
              .map(([key, val]) =>
                  typeof val === 'boolean' ? formatAttributeName(key) : `${formatAttributeName(key)}: ${val}`
              )
        : [];
    const attrSnippet = activeAttrs.length > 0 ? ` • Attr: ${activeAttrs.join(', ')}` : '';

    return {
        title: `${move.name} (${move.type} / ${move.category})`,
        desc: `Power: ${powerText} | Acc: ${accStr} | Dmg: ${dmgStr} | Target: ${move.target || 'None'}${attrSnippet}\n${move.effect || move.description || ''}`
    };
}

/**
 * Learns a move into the active character store's move slots.
 */
export async function learnMoveToStore(move: MoveLookupEntry): Promise<void> {
    const store = useCharacterStore.getState();
    const existingMoves = store.moves;

    // Find an empty move slot or create a new slot
    const emptySlot = existingMoves.find((m) => !m.name || m.name.trim() === '');
    let targetId: string;

    if (emptySlot) {
        targetId = emptySlot.id;
    } else {
        store.addMove();
        const updatedMoves = useCharacterStore.getState().moves;
        targetId = updatedMoves[updatedMoves.length - 1].id;
    }

    // Fetch complete MoveApiResponse structure for applyMoveData
    const fullData = await fetchMoveData(move.name);
    if (fullData) {
        store.applyMoveData(targetId, fullData as Record<string, unknown>);
    } else {
        store.applyMoveData(targetId, {
            Name: move.name,
            Type: move.type,
            Category: move.category,
            Power: move.power,
            Accuracy1: move.accuracy1,
            Accuracy2: move.accuracy2,
            Damage1: move.damage1,
            Damage2: move.damage2,
            Target: move.target,
            Effect: move.effect,
            Description: move.description,
            Attributes: move.attributes
        });
    }
}
