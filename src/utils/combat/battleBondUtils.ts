export interface BattleBondEntry {
    id: string;
    tier: number;
    title: string;
    minHappy: number;
    minLoyal: number;
    description: string;
    isCustom?: boolean;
}

export interface BattleBondOverride {
    title?: string;
    description?: string;
    minHappy?: number;
    minLoyal?: number;
}

export interface BattleBondState {
    usedIds: string[];
    partyCap: number | null;
    customOverrides: Record<string, BattleBondOverride>;
    customEntries: BattleBondEntry[];
}

export const DEFAULT_BATTLE_BOND_STATE: BattleBondState = {
    usedIds: [],
    partyCap: null,
    customOverrides: {},
    customEntries: []
};

export const OFFICIAL_BATTLE_BOND_ENTRIES: BattleBondEntry[] = [
    {
        id: 'bb-lv1',
        tier: 1,
        title: 'I wanna be the very best',
        minHappy: 3,
        minLoyal: 3,
        description:
            "Choose One:\n• Re-roll all dice in one of your Rolls (Accuracy, Damage, Evasion, Clash, etc.) and keep the highest result.\n• Obtain extra Training Points at the end of the battle equal to the Trainer's Rank (i.e. Starter 1 point, Rookie 2 points, Standard 3 points, and so on)."
    },
    {
        id: 'bb-lv2',
        tier: 2,
        title: "You teach me, I'll teach you!",
        minHappy: 4,
        minLoyal: 3,
        description:
            "Choose One:\n• Roll 5 Chance dice for the Pokémon to cure itself of a Status Ailment.\n• On a successful Clash, the Pokémon may roll their full Damage Pool against their Target (i.e. Strength + Move's Power - Foe's Defense)."
    },
    {
        id: 'bb-lv3',
        tier: 3,
        title: 'And I believe!',
        minHappy: 4,
        minLoyal: 4,
        description:
            'Choose One:\n• For the rest of the battle, if you spend Will Points to get an automatic success on a roll and that roll gets 3 more successes than required, you recover one Will point.\n• On a successful Move, Add 3 Extra damage dice to the Damage pool.'
    },
    {
        id: 'bb-lv4',
        tier: 4,
        title: 'Oh, we are unbeatable!',
        minHappy: 5,
        minLoyal: 4,
        description:
            'Choose One:\n• Go first in the initiative order. In case of a stalemate, the highest Initiative score wins.\n• The Trainer can mount on the Pokémon or march alongside them during battle to fight together. As long as the Pokémon is conscious and in-battle, the Trainer is considered to be both on the battlefield and in the Trainer Zone, getting all benefits from each zone and none of the downsides.'
    },
    {
        id: 'bb-lv5',
        tier: 5,
        title: 'Together Forever',
        minHappy: 5,
        minLoyal: 5,
        description:
            "Your Pokémon transforms (It can be a custom transformation or one from Advanced Tactics). You may increase their limits, change their Move pool & choose a new Ability at Storyteller's discretion. Upon transforming, the Pokémon: Restores Full HP, restores all spent Will Points, and Heals all Status Ailments/Conditions. If the Pokémon reaches 0 HP, it will remain conscious until the end of the Round.\nTip: You can create custom forms for your Pokémon in the Homebrew Workshop."
    }
];

export const BATTLE_BOND_PREF_ONLY_WHEN_UNLOCKED = 'battle_bond_only_show_when_unlocked';
export const BATTLE_BOND_PREF_DISMISS_HOMEBREW_WARN = 'battle_bond_dismiss_happy_loyal_warn';

export function createEmptyBattleBondState(): BattleBondState {
    return {
        usedIds: [],
        partyCap: null,
        customOverrides: {},
        customEntries: []
    };
}

export function normalizeBattleBondState(raw: unknown): BattleBondState {
    if (!raw || typeof raw !== 'object') {
        return createEmptyBattleBondState();
    }
    const obj = raw as Record<string, unknown>;

    const usedIds = Array.isArray(obj.usedIds)
        ? Array.from(new Set(obj.usedIds.map((id) => String(id).trim()).filter(Boolean)))
        : [];

    let partyCap: number | null = null;
    if (obj.partyCap !== null && obj.partyCap !== undefined && obj.partyCap !== '') {
        const parsed = Number(obj.partyCap);
        if (Number.isFinite(parsed) && parsed >= 0) {
            partyCap = Math.floor(parsed);
        }
    }

    const customOverrides: Record<string, BattleBondOverride> = {};
    if (obj.customOverrides && typeof obj.customOverrides === 'object' && !Array.isArray(obj.customOverrides)) {
        for (const [id, val] of Object.entries(obj.customOverrides as Record<string, unknown>)) {
            if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
            const o = val as Record<string, unknown>;
            const clean: BattleBondOverride = {};
            if (typeof o.title === 'string') clean.title = o.title;
            if (typeof o.description === 'string') clean.description = o.description;
            if (o.minHappy !== undefined && Number.isFinite(Number(o.minHappy))) {
                clean.minHappy = Math.max(0, Math.floor(Number(o.minHappy)));
            }
            if (o.minLoyal !== undefined && Number.isFinite(Number(o.minLoyal))) {
                clean.minLoyal = Math.max(0, Math.floor(Number(o.minLoyal)));
            }
            if (Object.keys(clean).length > 0) {
                customOverrides[id] = clean;
            }
        }
    }

    const customEntries: BattleBondEntry[] = [];
    if (Array.isArray(obj.customEntries)) {
        for (const item of obj.customEntries) {
            if (!item || typeof item !== 'object') continue;
            const e = item as Record<string, unknown>;
            const id = String(e.id ?? '').trim();
            if (!id) continue;
            const tier = Math.max(1, Math.floor(Number(e.tier) || 1));
            const minHappy = Math.max(0, Math.floor(Number(e.minHappy) || 0));
            const minLoyal = Math.max(0, Math.floor(Number(e.minLoyal) || 0));
            customEntries.push({
                id,
                tier,
                title: String(e.title ?? 'Custom Bond'),
                minHappy,
                minLoyal,
                description: String(e.description ?? ''),
                isCustom: true
            });
        }
    }

    return {
        usedIds,
        partyCap,
        customOverrides,
        customEntries
    };
}

export function getEffectiveEntryValues(
    entry: BattleBondEntry,
    overrides: Record<string, BattleBondOverride>
): { title: string; description: string; minHappy: number; minLoyal: number; hasOverride: boolean } {
    const ov = overrides[entry.id];
    const hasOverride = Boolean(
        ov &&
        (ov.title !== undefined ||
            ov.description !== undefined ||
            ov.minHappy !== undefined ||
            ov.minLoyal !== undefined)
    );
    return {
        title: ov?.title !== undefined ? ov.title : entry.title,
        description: ov?.description !== undefined ? ov.description : entry.description,
        minHappy: ov?.minHappy !== undefined ? ov.minHappy : entry.minHappy,
        minLoyal: ov?.minLoyal !== undefined ? ov.minLoyal : entry.minLoyal,
        hasOverride
    };
}

export function getAllBattleBondEntries(state: BattleBondState): BattleBondEntry[] {
    const combined = [...OFFICIAL_BATTLE_BOND_ENTRIES, ...(state.customEntries || [])];
    return combined.sort((a, b) => {
        if (a.tier !== b.tier) return a.tier - b.tier;
        if (Boolean(a.isCustom) !== Boolean(b.isCustom)) return a.isCustom ? 1 : -1;
        return a.title.localeCompare(b.title);
    });
}

export function isBattleBondUnlocked(
    entry: BattleBondEntry,
    happy: number,
    loyal: number,
    overrides: Record<string, BattleBondOverride>
): boolean {
    const eff = getEffectiveEntryValues(entry, overrides);
    return happy >= eff.minHappy && loyal >= eff.minLoyal;
}

export function isBattleBondPartyCapped(entry: BattleBondEntry, partyCap: number | null): boolean {
    if (partyCap === null || partyCap === undefined) return false;
    return entry.tier > partyCap;
}

export interface BattleBondSummary {
    effectiveTier: number;
    unlockedCount: number;
    unusedUnlockedCount: number;
    cappedCount: number;
    totalEntries: number;
}

export function getBattleBondSummary(happy: number, loyal: number, state: BattleBondState): BattleBondSummary {
    const entries = getAllBattleBondEntries(state);
    const usedSet = new Set(state.usedIds || []);
    let effectiveTier = 0;
    let unlockedCount = 0;
    let unusedUnlockedCount = 0;
    let cappedCount = 0;

    for (const entry of entries) {
        const unlocked = isBattleBondUnlocked(entry, happy, loyal, state.customOverrides || {});
        if (!unlocked) continue;
        const capped = isBattleBondPartyCapped(entry, state.partyCap);
        if (capped) {
            cappedCount++;
            continue;
        }
        unlockedCount++;
        if (entry.tier > effectiveTier) {
            effectiveTier = entry.tier;
        }
        if (!usedSet.has(entry.id)) {
            unusedUnlockedCount++;
        }
    }

    return {
        effectiveTier,
        unlockedCount,
        unusedUnlockedCount,
        cappedCount,
        totalEntries: entries.length
    };
}

export function groupBattleBondEntriesByTier(
    entries: BattleBondEntry[]
): Array<{ tier: number; entries: BattleBondEntry[] }> {
    const map = new Map<number, BattleBondEntry[]>();
    for (const entry of entries) {
        const existing = map.get(entry.tier);
        if (existing) {
            existing.push(entry);
        } else {
            map.set(entry.tier, [entry]);
        }
    }
    return Array.from(map.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([tier, group]) => ({ tier, entries: group }));
}

export function formatBattleBondBroadcast(
    characterName: string,
    entry: BattleBondEntry,
    overrides: Record<string, BattleBondOverride>
): { title: string; description: string } {
    const eff = getEffectiveEntryValues(entry, overrides);
    const prefix = characterName.trim() ? `${characterName.trim()} — ` : '';
    return {
        title: `${prefix}Battle Bond Lv ${entry.tier}: ${eff.title}`,
        description: `${eff.description || 'No description provided.'}\n(Requires Happy ${eff.minHappy} / Loyal ${eff.minLoyal})`
    };
}
