import type { CharacterState, MoveData, StatusItem, CustomType, CustomPokemon } from '../../store/storeTypes';
import { CombatStat, SocialStat, Skill } from '../../types/enums';
import { parseCombatTags, getAbilityText, calculateMaxHp, calculateMaxWill } from '../combat/combatUtils';
import { MAX_MOVES_DATA } from '../../data/maxMoves';
import type { PokemonApiResponse } from '../api/apiTypes';
import { getCanonicalMoveName, fetchPokemonData } from '../api/api';
import { MYTHICAL_POKEMON_NAMES, ULTRA_BEAST_NAMES, PARADOX_POKEMON_NAMES } from '../generators/pokemonFilterUtils';

export const parseHeight = (dataHeight: unknown): string => {
    if (typeof dataHeight === 'object' && dataHeight !== null) {
        const h = dataHeight as { Meters?: number; Feet?: number };
        return `${h.Meters || 0}m / ${h.Feet || 0}ft`;
    }
    if (typeof dataHeight === 'string') return dataHeight;
    return '';
};

export const parseWeight = (dataWeight: unknown): string => {
    if (typeof dataWeight === 'object' && dataWeight !== null) {
        const w = dataWeight as { Kilograms?: number; Pounds?: number };
        return `${w.Kilograms || 0}kg / ${w.Pounds || 0}lbs`;
    }
    if (typeof dataWeight === 'string') return dataWeight;
    return '';
};

export const parseLearnset = (movesObj: unknown): Array<{ Learned: string; Name: string }> => {
    const result: Array<{ Learned: string; Name: string }> = [];
    if (Array.isArray(movesObj)) {
        movesObj.forEach((m) => {
            if (typeof m === 'string') result.push({ Learned: 'Other', Name: getCanonicalMoveName(m) });
            else if (typeof m === 'object' && m !== null) {
                const mRec = m as Record<string, unknown>;
                const rank = mRec.Learned || mRec.Learn || mRec.Level || mRec.Rank || 'Other';
                const name = mRec.Name || mRec.Move || '';
                if (name) result.push({ Learned: String(rank), Name: getCanonicalMoveName(String(name)) });
            }
        });
    } else if (typeof movesObj === 'object' && movesObj !== null) {
        Object.entries(movesObj).forEach(([rank, mList]) => {
            if (Array.isArray(mList)) {
                mList.forEach((m) => {
                    let name = '';
                    if (typeof m === 'string') name = m;
                    else if (typeof m === 'object' && m !== null) {
                        const mRec = m as Record<string, unknown>;
                        name = String(mRec.Name || mRec.Move || '');
                    }
                    if (name) result.push({ Learned: rank, Name: getCanonicalMoveName(name) });
                });
            }
        });
    }
    return result;
};

export const getLimit = (pd: Record<string, unknown>, stat: string): number => {
    const maxAttr = pd.MaxAttributes as Record<string, string | number> | undefined;
    const maxStats = pd.MaxStats as Record<string, string | number> | undefined;
    const val = pd[`Max${stat}`] || pd[`Max ${stat}`] || (maxAttr && maxAttr[stat]) || (maxStats && maxStats[stat]);
    return val ? parseInt(String(val)) : 5;
};

export const getBase = (pd: Record<string, unknown>, stat: string, fallback: number): number => {
    const baseAttr = pd.Attributes || pd.BaseAttributes || pd;
    const val = (baseAttr as Record<string, unknown>)[stat];
    return val ? parseInt(String(val)) : fallback;
};

export const extractAbilities = (data: Record<string, unknown>): string[] => {
    const abilities: string[] = [];
    if (data.Ability1) abilities.push(String(data.Ability1));
    if (data.Ability2 && data.Ability2 !== 'None') abilities.push(String(data.Ability2));
    if (data.HiddenAbility && data.HiddenAbility !== 'None') abilities.push(String(data.HiddenAbility) + ' (HA)');
    if (data.EventAbilities) {
        String(data.EventAbilities)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((e) => {
                if (e !== 'None') abilities.push(e);
            });
    }

    if (Array.isArray(data.ExtraAbilities)) {
        data.ExtraAbilities.forEach((a) => {
            if (typeof a === 'string' && a.trim() && a.trim() !== 'None') {
                abilities.push(a.trim());
            }
        });
    }

    if (abilities.length === 0 && Array.isArray(data.Abilities)) {
        data.Abilities.forEach((a) => {
            if (typeof a === 'string') abilities.push(a);
            else if (a && typeof a === 'object' && (a as Record<string, unknown>).Name)
                abilities.push(String((a as Record<string, unknown>).Name));
        });
    }
    return abilities;
};

const normalizeAbilityKey = (ability: string): string =>
    ability
        .replace(/\s*\(HA\)$/i, '')
        .trim()
        .toLowerCase();

/**
 * Extracts abilities for a Pokémon species and walks its `Evolutions` (`From`) chain
 * backwards to inherit any unique pre-evolution abilities (Pokérole 3.0 errata).
 */
export const extractAbilitiesWithPreEvos = async (
    data: Record<string, unknown>
): Promise<{ abilities: string[]; preEvoAbilities: string[] }> => {
    const nativeAbilities = extractAbilities(data);
    const seen = new Set<string>(nativeAbilities.map(normalizeAbilityKey).filter(Boolean));
    const abilities = [...nativeAbilities];
    const preEvoAbilities: string[] = [];

    const visited = new Set<string>();
    const rootName = String(data.Name || '')
        .trim()
        .toLowerCase();
    if (rootName) visited.add(rootName);

    let currentSpeciesData = data;
    let guardCounter = 0;

    while (Array.isArray(currentSpeciesData.Evolutions) && guardCounter < 5) {
        guardCounter++;
        const fromEvo = (currentSpeciesData.Evolutions as Record<string, unknown>[]).find(
            (e) => e && typeof e === 'object' && e.From
        );
        if (!fromEvo) break;

        const fromName = String(fromEvo.From).trim();
        const fromKey = fromName.toLowerCase();
        if (!fromName || visited.has(fromKey)) break;
        visited.add(fromKey);

        const fromData = await fetchPokemonData(fromName);
        if (!fromData) break;

        const fromRecord = fromData as Record<string, unknown>;
        const fromAbilities = extractAbilities(fromRecord);
        for (const ab of fromAbilities) {
            const cleanName = ab.replace(/\s*\(HA\)$/i, '').trim();
            const norm = cleanName.toLowerCase();
            if (norm && !seen.has(norm)) {
                seen.add(norm);
                abilities.push(cleanName);
                preEvoAbilities.push(cleanName);
            }
        }

        currentSpeciesData = fromRecord;
    }

    return { abilities, preEvoAbilities };
};

export const convertApiPokemonToCustom = (data: PokemonApiResponse): Omit<CustomPokemon, 'id'> => {
    const dataRecord = data as Record<string, unknown>;
    const baseStats = data.BaseStats as Record<string, unknown> | undefined;

    let ability1 = String(data.Ability1 || '');
    let ability2 = String(data.Ability2 || '');
    let hiddenAbility = String(data.HiddenAbility || '');
    let eventAbilities = String(data.EventAbilities || '');

    if (ability2.toLowerCase() === 'none') ability2 = '';
    if (hiddenAbility.toLowerCase() === 'none') hiddenAbility = '';
    if (eventAbilities.toLowerCase() === 'none') eventAbilities = '';

    if (!ability1 && Array.isArray(data.Abilities)) {
        const list = data.Abilities.map((a) => (typeof a === 'string' ? a : a.Name)).filter(Boolean);
        ability1 = list[0] ? String(list[0]) : '';
        ability2 = list[1] ? String(list[1]) : '';
        hiddenAbility = list[2] ? String(list[2]) : '';
        eventAbilities = list[3] ? String(list[3]) : '';
    }

    return {
        Name: data.Name || 'New Pokemon',
        Type1: data.Type1 || 'Normal',
        Type2: data.Type2 && data.Type2.toLowerCase() !== 'none' ? data.Type2 : '',
        BaseHP: Number(data.BaseHP ?? (baseStats && baseStats.HP)) || 4,
        Strength: getBase(dataRecord, 'Strength', 2),
        MaxStrength: getLimit(dataRecord, 'Strength'),
        Dexterity: getBase(dataRecord, 'Dexterity', 2),
        MaxDexterity: getLimit(dataRecord, 'Dexterity'),
        Vitality: getBase(dataRecord, 'Vitality', 2),
        MaxVitality: getLimit(dataRecord, 'Vitality'),
        Special: getBase(dataRecord, 'Special', 2),
        MaxSpecial: getLimit(dataRecord, 'Special'),
        Insight: getBase(dataRecord, 'Insight', 1),
        MaxInsight: getLimit(dataRecord, 'Insight'),
        Ability1: ability1,
        Ability2: ability2,
        HiddenAbility: hiddenAbility,
        EventAbilities: eventAbilities,
        ExtraAbilities: [],
        Moves: parseLearnset(data.Moves),
        DexID: data.DexID ? String(data.DexID) : '',
        DexCategory: data.DexCategory ? String(data.DexCategory) : '',
        Height: parseHeight(data.Height),
        Weight: parseWeight(data.Weight),
        DexDescription: data.DexDescription ? String(data.DexDescription) : '',
        RecommendedRank: data.RecommendedRank ? String(data.RecommendedRank) : '',
        Legendary: Boolean(dataRecord.Legendary || dataRecord.legendary),
        Mythical: MYTHICAL_POKEMON_NAMES.has(String(data.Name || '').toLowerCase()),
        UltraBeast: ULTRA_BEAST_NAMES.has(String(data.Name || '').toLowerCase()),
        Paradox: PARADOX_POKEMON_NAMES.has(String(data.Name || '').toLowerCase()),
        gmOnly: false
    };
};

export const syncHealthAndWill = (
    state: CharacterState,
    newStats: CharacterState['stats'],
    newIdentity: CharacterState['identity'],
    newHealth: CharacterState['health'],
    newWill: CharacterState['will'],
    updatesToSave: Record<string, unknown>,
    preventCurrentGain: boolean = false
) => {
    const abilityText = getAbilityText(newIdentity.ability, state.roomCustomAbilities);
    const invMods = parseCombatTags(state.inventory, state.extraCategories, undefined, abilityText);

    const fakeState = {
        ...state,
        stats: newStats,
        identity: newIdentity,
        health: newHealth,
        will: newWill
    } as CharacterState;

    const oldHpMax = newHealth.hpMax;
    newHealth.hpMax = calculateMaxHp(fakeState, invMods);

    if (!preventCurrentGain && newHealth.hpMax > oldHpMax) {
        newHealth.hpCurr += newHealth.hpMax - oldHpMax;
    }
    if (newHealth.hpCurr > newHealth.hpMax) {
        newHealth.hpCurr = newHealth.hpMax;
    }

    const oldWillMax = newWill.willMax;
    newWill.willMax = calculateMaxWill(fakeState, invMods);

    if (!preventCurrentGain && newWill.willMax > oldWillMax) {
        newWill.willCurr += newWill.willMax - oldWillMax;
    }
    if (newWill.willCurr > newWill.willMax) {
        newWill.willCurr = newWill.willMax;
    }

    updatesToSave['hp-curr'] = newHealth.hpCurr;
    updatesToSave['hp-max-display'] = newHealth.hpMax;
    updatesToSave['will-curr'] = newWill.willCurr;
    updatesToSave['will-max-display'] = newWill.willMax;
};

export const createFormBackup = (
    state: CharacterState,
    healthDraft?: CharacterState['health'],
    willDraft?: CharacterState['will'],
    statusesDraft?: CharacterState['statuses']
): string => {
    const backupData: Record<string, unknown> = {
        species: state.identity.species,
        type1: state.identity.type1,
        type2: state.identity.type2,
        ability: state.identity.ability,
        availableAbilities: state.identity.availableAbilities,
        hpBase: state.health.hpBase,
        hpCurr: healthDraft ? healthDraft.hpCurr : state.health.hpCurr,
        hpMax: healthDraft ? healthDraft.hpMax : state.health.hpMax,
        tempHp: healthDraft ? healthDraft.temporaryHitPoints : state.health.temporaryHitPoints,
        tempHpMax: healthDraft ? healthDraft.temporaryHitPointsMax : state.health.temporaryHitPointsMax,
        willCurr: willDraft ? willDraft.willCurr : state.will.willCurr,
        willMax: willDraft ? willDraft.willMax : state.will.willMax,
        tempWill: willDraft ? willDraft.temporaryWill : state.will.temporaryWill,
        tempWillMax: willDraft ? willDraft.temporaryWillMax : state.will.temporaryWillMax,
        statuses: statusesDraft ? statusesDraft : state.statuses,
        moves: state.moves,
        tokenImageUrl: state.identity.tokenImageUrl
    };

    const statsBackup: Record<string, unknown> = {};
    Object.values(CombatStat).forEach((stat) => {
        statsBackup[stat] = {
            base: state.stats[stat].base,
            rank: state.stats[stat].rank,
            limit: state.stats[stat].limit,
            buff: state.stats[stat].buff,
            debuff: state.stats[stat].debuff
        };
    });
    backupData.stats = statsBackup;

    const socialsBackup: Record<string, unknown> = {};
    Object.values(SocialStat).forEach((stat) => {
        socialsBackup[stat] = {
            base: state.socials[stat].base,
            rank: state.socials[stat].rank,
            limit: state.socials[stat].limit,
            buff: state.socials[stat].buff,
            debuff: state.socials[stat].debuff
        };
    });
    backupData.socials = socialsBackup;

    const skillsBackup: Record<string, unknown> = {};
    Object.entries(state.skills).forEach(([sk, val]) => {
        skillsBackup[sk] = {
            base: val.base,
            customName: val.customName
        };
    });
    backupData.skills = skillsBackup;

    return JSON.stringify(backupData);
};

export interface RestoreConfig {
    restoreBaseStats?: boolean;
    restoreStatLimits?: boolean;
    restoreStatRanks?: boolean;
    restoreSkills?: boolean;
    restoreMoves?: boolean;
    restoreTyping?: boolean;
    restoreAbilities?: boolean;
    restoreHp?: boolean;
    restoreWill?: boolean;
    restoreBuffs?: boolean;
    restoreDebuffs?: boolean;
    restoreStatuses?: boolean;
    restoreImage?: boolean;
}

export const restoreFormBackup = (
    backupStr: string,
    draft: {
        identity: CharacterState['identity'];
        health: CharacterState['health'];
        will: CharacterState['will'];
        derived: CharacterState['derived'];
        stats: CharacterState['stats'];
        socials: CharacterState['socials'];
        moves: CharacterState['moves'];
        skills: CharacterState['skills'];
        statuses: CharacterState['statuses'];
    },
    updatesToSave: Record<string, unknown>,
    config: RestoreConfig
) => {
    try {
        const loadedData = JSON.parse(backupStr);
        const { identity, health, will, stats, socials, skills } = draft;

        if (config.restoreImage && loadedData.tokenImageUrl !== undefined) {
            draft.identity.tokenImageUrl = String(loadedData.tokenImageUrl);
            updatesToSave['tokenImageUrl'] = draft.identity.tokenImageUrl;
            updatesToSave['token-image-url'] = draft.identity.tokenImageUrl;
        }

        if (loadedData.species !== undefined) {
            identity.species = String(loadedData.species);
            updatesToSave['species'] = identity.species;
        }

        if (config.restoreTyping) {
            identity.type1 = String(loadedData.type1 ?? identity.type1);
            identity.type2 = String(loadedData.type2 ?? identity.type2);

            updatesToSave['type1'] = identity.type1;
            updatesToSave['type2'] = identity.type2;
        }

        if (config.restoreAbilities) {
            identity.ability = String(loadedData.ability ?? identity.ability);
            identity.availableAbilities = Array.isArray(loadedData.availableAbilities)
                ? loadedData.availableAbilities
                : identity.availableAbilities;

            updatesToSave['ability'] = identity.ability;
            updatesToSave['ability-list'] = identity.availableAbilities.join(',');
        }

        if (config.restoreBaseStats && loadedData.hpBase !== undefined) {
            health.hpBase = Number(loadedData.hpBase);
            updatesToSave['hp-base'] = health.hpBase;
        }

        if (config.restoreHp) {
            if (loadedData.hpCurr !== undefined) {
                health.hpCurr = Number(loadedData.hpCurr);
                updatesToSave['hp-curr'] = health.hpCurr;
            }
            if (loadedData.tempHp !== undefined) {
                health.temporaryHitPoints = Number(loadedData.tempHp);
                updatesToSave['temporary-hit-points'] = health.temporaryHitPoints;
            }
            if (loadedData.tempHpMax !== undefined) {
                health.temporaryHitPointsMax = Number(loadedData.tempHpMax);
                updatesToSave['temporary-hit-points-max'] = health.temporaryHitPointsMax;
            }
        }

        if (config.restoreWill) {
            if (loadedData.willCurr !== undefined) {
                will.willCurr = Number(loadedData.willCurr);
                updatesToSave['will-curr'] = will.willCurr;
            }
            if (loadedData.tempWill !== undefined) {
                will.temporaryWill = Number(loadedData.tempWill);
                updatesToSave['temporary-will'] = will.temporaryWill;
            }
            if (loadedData.tempWillMax !== undefined) {
                will.temporaryWillMax = Number(loadedData.tempWillMax);
                updatesToSave['temporary-will-max'] = will.temporaryWillMax;
            }
        }

        if (config.restoreStatuses && loadedData.statuses !== undefined) {
            draft.statuses = loadedData.statuses as StatusItem[];
            updatesToSave['status-list'] = JSON.stringify(draft.statuses);
        }

        if (loadedData.stats) {
            Object.entries(
                loadedData.stats as Record<
                    string,
                    { base?: number; rank?: number; limit?: number; buff?: number; debuff?: number }
                >
            ).forEach(([stat, val]) => {
                const s = stat as CombatStat;
                if (stats[s]) {
                    if (config.restoreBaseStats && val.base !== undefined) {
                        stats[s].base = Number(val.base);
                        updatesToSave[`${s}-base`] = stats[s].base;
                    }
                    if (config.restoreStatRanks && val.rank !== undefined) {
                        stats[s].rank = Number(val.rank);
                        updatesToSave[`${s}-rank`] = stats[s].rank;
                    }
                    if (config.restoreStatLimits && val.limit !== undefined) {
                        stats[s].limit = Number(val.limit);
                        updatesToSave[`${s}-limit`] = stats[s].limit;
                    }
                    if (config.restoreBuffs && val.buff !== undefined) {
                        stats[s].buff = Number(val.buff);
                        updatesToSave[`${s}-buff`] = stats[s].buff;
                    }
                    if (config.restoreDebuffs && val.debuff !== undefined) {
                        stats[s].debuff = Number(val.debuff);
                        updatesToSave[`${s}-debuff`] = stats[s].debuff;
                    }
                }
            });
        }

        if (loadedData.socials) {
            Object.entries(
                loadedData.socials as Record<
                    string,
                    { base?: number; rank?: number; limit?: number; buff?: number; debuff?: number }
                >
            ).forEach(([stat, val]) => {
                const s = stat as SocialStat;
                if (socials[s]) {
                    if (config.restoreBaseStats && val.base !== undefined) {
                        socials[s].base = Number(val.base);
                        updatesToSave[`${s}-base`] = socials[s].base;
                    }
                    if (config.restoreStatRanks && val.rank !== undefined) {
                        socials[s].rank = Number(val.rank);
                        updatesToSave[`${s}-rank`] = socials[s].rank;
                    }
                    if (config.restoreStatLimits && val.limit !== undefined) {
                        socials[s].limit = Number(val.limit);
                        updatesToSave[`${s}-limit`] = socials[s].limit;
                    }
                    if (config.restoreBuffs && val.buff !== undefined) {
                        socials[s].buff = Number(val.buff);
                        updatesToSave[`${s}-buff`] = socials[s].buff;
                    }
                    if (config.restoreDebuffs && val.debuff !== undefined) {
                        socials[s].debuff = Number(val.debuff);
                        updatesToSave[`${s}-debuff`] = socials[s].debuff;
                    }
                }
            });
        }

        if (loadedData.skills && config.restoreSkills) {
            Object.entries(loadedData.skills as Record<string, { base?: number; customName?: string }>).forEach(
                ([sk, val]) => {
                    const s = sk as Skill;
                    if (skills[s]) {
                        skills[s].base = val.base !== undefined ? Number(val.base) : skills[s].base;
                        if (val.customName !== undefined) skills[s].customName = String(val.customName);

                        updatesToSave[`${s}-base`] = skills[s].base;
                        if (val.customName !== undefined) updatesToSave[`label-${s}`] = skills[s].customName;
                    }
                }
            );
        }

        if (loadedData.moves && config.restoreMoves) {
            draft.moves = loadedData.moves as MoveData[];
            updatesToSave['moves-data'] = JSON.stringify(draft.moves);
        }
    } catch (e) {
        console.error('[MacroHelpers] Failed to parse form backup during form reversion:', e);
    }
};

export const convertMovesToMax = (moves: MoveData[], customTypes: CustomType[]): MoveData[] => {
    return moves.map((m) => {
        if (m.category === 'Status') {
            return {
                ...m,
                name: 'Max Guard',
                type: 'Normal',
                power: 0,
                desc: 'Target: Max Self. Shield Move. Reaction 5. Reduce 5 Damage this Max Pokémon would receive from a Physical or Special Move. Negate the Added Effects of Any Move that targets the Max user.'
            };
        }

        const customType = customTypes.find((t) => t.name.toLowerCase() === m.type.toLowerCase());
        let maxName = `Max ${m.type}`;
        let maxEffect = 'No specific Max effect found.';

        if (customType && customType.maxMoveName) {
            maxName = customType.maxMoveName;
            maxEffect = customType.maxMoveEffect || maxEffect;
        } else if (MAX_MOVES_DATA[m.type]) {
            maxName = MAX_MOVES_DATA[m.type].name;
            maxEffect = MAX_MOVES_DATA[m.type].effect;
        }

        const retainedTags = (m.desc || '').match(/\[.*?\]/g)?.join(' ') || '';
        const power =
            typeof m.power === 'number' || /^\d+$/.test(String(m.power).trim()) ? (Number(m.power) || 0) + 2 : m.power;

        return {
            ...m,
            name: maxName,
            power,
            desc: `${maxEffect} [Acc +2] ${retainedTags}`.trim()
        };
    });
};
