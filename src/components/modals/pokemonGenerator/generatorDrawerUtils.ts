import type { GeneratorConfig, Rank, TempBuild } from '@/store/storeTypes';
import type { PokedexLookupItem } from '@/utils/generators/pokemonFilterUtils';

export function getCombatOverridesSummary(config: GeneratorConfig): { text: string; isActive: boolean } {
    const hasMinCombat = Boolean(config.minStats && Object.values(config.minStats).some((v) => Number(v) > 0));
    const hasMinSocial = Boolean(config.minSocials && Object.values(config.minSocials).some((v) => Number(v) > 0));
    const hasMoveOverrides =
        (config.targetAtkCount !== undefined && config.targetAtkCount !== 4) ||
        (config.targetSupCount !== undefined && config.targetSupCount !== 1) ||
        Boolean(config.useSpilloverRatio) ||
        Boolean(config.overridePrimaryStab) ||
        Boolean(config.overrideSecondaryStab) ||
        (config.coveragePreference !== undefined && config.coveragePreference !== 'balanced');
    const hasRuleOverrides =
        Boolean(config.ensureDefenses) ||
        Boolean(config.includePmd) ||
        Boolean(config.includeCustom) ||
        Boolean(config.includePreEvolutions) ||
        Boolean(config.allowOverrank);

    const isCustom = hasMinCombat || hasMinSocial || hasMoveOverrides || hasRuleOverrides;

    return {
        text: isCustom ? 'Custom Overrides Active' : 'Default Allocation',
        isActive: isCustom
    };
}

export function getPrivacyDrawerSummary(config: GeneratorConfig): { text: string; isActive: boolean } {
    if (!config.privacyDefaults) {
        return { text: 'Standard Visibility', isActive: false };
    }
    const activeItems: string[] = [];
    if (config.privateNpcLock) activeItems.push('NPC Lock');
    if (config.privateRolls) activeItems.push('Private Rolls');
    if (config.privateGmTrackers) activeItems.push('GM Trackers');

    return {
        text: activeItems.length > 0 ? activeItems.join(' • ') : 'Private Active',
        isActive: true
    };
}

export function getSpeciesDrawerSummary(
    config: GeneratorConfig,
    currentRank: Rank
): { text: string; isActive: boolean } {
    let typePart = 'Any Type';
    if (config.typeSpecialtyMode === 'monotype') typePart = 'Monotype';
    else if (config.typeSpecialtyMode === 'dual') typePart = 'Dual-Type';
    else if (config.typeSpecialtyMode === 'manual') {
        typePart = config.manualTypes && config.manualTypes.length > 0 ? config.manualTypes.join('/') : 'Manual Types';
    }

    const gens = config.allowedGenerations ?? [1, 2, 3, 4, 5, 6, 7, 8, 9];
    let genPart = 'Gen 1-9';
    if (gens.length === 0) genPart = 'No Gens';
    else if (gens.length < 9) {
        if (gens.length <= 3) genPart = `Gen ${gens.join(',')}`;
        else genPart = `${gens.length} Gens`;
    }

    const stages = config.allowedStageIndices ?? [1, 2, 3];
    let stagePart = 'All Stages';
    if (stages.length < 3) {
        stagePart = stages.map((s) => (s === 1 ? 'Basic' : s === 2 ? 'Mid' : 'Final')).join('/');
    }

    let recPart = '';
    if (config.filterRecommendedRank) {
        const mode =
            config.recommendedRankMode === 'exact'
                ? config.exactRecommendedRank || 'Standard'
                : `Match (${currentRank})`;
        recPart = ` • Rec: ${mode}`;
    }

    const isActive =
        (config.typeSpecialtyMode && config.typeSpecialtyMode !== 'any') ||
        gens.length < 9 ||
        stages.length < 3 ||
        Boolean(config.filterRecommendedRank) ||
        Boolean(config.includeLegendaries) ||
        Boolean(config.includeMythicals) ||
        Boolean(config.includeUltraBeasts) ||
        Boolean(config.includeParadox) ||
        Boolean(config.includeMegas);

    return {
        text: `${typePart} • ${genPart} • ${stagePart}${recPart}`,
        isActive: Boolean(isActive)
    };
}

export function getPokemonBaseStat(
    build: { baseStats?: Record<string, number>; pokemonData?: Record<string, unknown> },
    statKey: string,
    fallback: number = 2
): number {
    const lowerKey = statKey.toLowerCase();
    if (build.baseStats && build.baseStats[lowerKey] !== undefined) {
        return Number(build.baseStats[lowerKey]);
    }
    const pd = build.pokemonData as Record<string, unknown> | undefined;
    const baseStats = pd?.BaseStats as Record<string, unknown> | undefined;
    if (baseStats) {
        const fullKeyMap: Record<string, string> = {
            str: 'Strength',
            dex: 'Dexterity',
            vit: 'Vitality',
            spe: 'Special',
            ins: 'Insight'
        };
        const mappedName = fullKeyMap[lowerKey];
        if (mappedName && baseStats[mappedName] !== undefined) {
            return Number(baseStats[mappedName]);
        }
        if (baseStats[statKey.toUpperCase()] !== undefined) {
            return Number(baseStats[statKey.toUpperCase()]);
        }
    }
    return fallback;
}

export function getPokemonTypes(
    speciesName: string,
    build: TempBuild,
    metadata?: Record<string, unknown>,
    lookupList?: PokedexLookupItem[]
): string[] {
    const pd = build.pokemonData as Record<string, unknown> | undefined;
    const t1 = String(pd?.Type1 || pd?.type1 || metadata?.type1 || '').trim();
    const t2 = String(pd?.Type2 || pd?.type2 || metadata?.type2 || '').trim();
    const types = [t1, t2].filter((t) => t && t.toLowerCase() !== 'none' && t.toLowerCase() !== 'undefined');
    if (types.length > 0) return types;
    if (lookupList && lookupList.length > 0) {
        const lookup = lookupList.find((p) => p.name.toLowerCase() === speciesName.toLowerCase());
        if (lookup) {
            return [lookup.type1, lookup.type2].filter(
                (t) => t && t.toLowerCase() !== 'none' && t.toLowerCase() !== 'undefined'
            );
        }
    }
    return [];
}
