import type { CustomPokemon, CustomMove, CustomAbility, CustomItem } from '../../store/storeTypes';
import { useCharacterStore } from '../../store/useCharacterStore';
import { isStandaloneMode } from '../sync/storageAdapter';
import { fetchWithCache } from './apiClient';
import { setItemArt, isValidItemArtUrl } from '../graphics/itemArtCatalog';
import type {
    LocalIndexItem,
    LocalDatasetIndex,
    PokemonApiResponse,
    MoveApiResponse,
    AbilityApiResponse,
    ItemApiResponse,
    NatureApiResponse,
    PokemonLookupEntry,
    PokemonLookupFilters,
    AbilitySlotFilter,
    TypeMatchMode,
    MoveLookupEntry
} from './apiTypes';

// Re-export the types so we don't break existing imports in the UI components!
export type {
    LocalIndexItem,
    LocalDatasetIndex,
    PokemonApiResponse,
    MoveApiResponse,
    AbilityApiResponse,
    ItemApiResponse,
    NatureApiResponse,
    PokemonLookupEntry,
    PokemonLookupFilters,
    AbilitySlotFilter,
    TypeMatchMode,
    MoveLookupEntry
};

// VITE MAGIC: Automatically detects your domain sub-folder!
const BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

const formatLocalPath = (pathStr: string) => {
    const fullPath = pathStr.startsWith('/') ? BASE_URL + pathStr.slice(1) : pathStr;
    return encodeURI(fullPath);
};

export const SPECIES_URLS: Record<string, string> = {};
export const ABILITIES_URLS: Record<string, string> = {};
export const ABILITIES_NORMALIZED_URLS: Record<string, string> = {};
export const MOVES_URLS: Record<string, string> = {};
export const MOVES_NORMALIZED_URLS: Record<string, string> = {};
export const MOVES_NORMALIZED_NAMES: Record<string, string> = {};
export const ITEMS_URLS: Record<string, string> = {};
export const NATURES_URLS: Record<string, string> = {};

/**
 * Normalize an entity name for hyphen/space/punctuation-insensitive lookup
 * (e.g. "Freeze Dry", "Freeze-Dry", "Strength " -> "freezedry", "strength").
 */
export function normalizeEntityLookupKey(name: string): string {
    return name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '');
}

export const MOVE_ALIASES: Record<string, string> = {
    'vice grip': 'Vise Grip',
    'freeze dry': 'Freeze-Dry',
    'mud slap': 'Mud-Slap',
    'soft boiled': 'Soft-Boiled'
};

export function getCanonicalMoveName(name: string): string {
    if (!name) return name;
    const clean = name.trim().toLowerCase();
    if (MOVE_ALIASES[clean]) return MOVE_ALIASES[clean];
    const normKey = normalizeEntityLookupKey(name);
    return MOVES_NORMALIZED_NAMES[normKey] || name;
}

export const ALL_SPECIES: string[] = [];
export const ALL_ABILITIES: string[] = [];
export const ALL_MOVES: string[] = [];
export const ALL_ITEMS: string[] = [];
export const CATEGORIZED_ITEMS: Record<string, string[]> = {};

let localDatasetIndex: LocalDatasetIndex | null = null;
let isDatasetLoaded = false;
let datasetPromise: Promise<LocalDatasetIndex | null> | null = null;

let homebrewPokemon: CustomPokemon[] = [];
let homebrewMoves: CustomMove[] = [];
let homebrewAbilities: CustomAbility[] = [];
let homebrewItems: CustomItem[] = [];

export function syncHomebrewToApi(
    pokemon: CustomPokemon[],
    moves: CustomMove[],
    abilities: CustomAbility[],
    items: CustomItem[]
) {
    homebrewPokemon = pokemon;
    homebrewMoves = moves;
    homebrewAbilities = abilities;
    homebrewItems = items;

    // Automatically register all custom items with artwork into the item art catalog
    if (Array.isArray(items)) {
        for (const item of items) {
            if (item && item.name && item.imageUrl && isValidItemArtUrl(item.imageUrl)) {
                setItemArt(item.name, item.imageUrl);
            }
        }
    }
}

export async function loadLocalDataset(): Promise<LocalDatasetIndex | null> {
    if (isDatasetLoaded && localDatasetIndex) return localDatasetIndex;
    if (datasetPromise) return datasetPromise;

    datasetPromise = (async () => {
        try {
            // Safely grab the index using the Vite Base URL!
            const response = await fetch(`${BASE_URL}dataset/index.json`);
            if (!response.ok) throw new Error('Could not fetch local dataset map.');

            const data = (await response.json()) as LocalDatasetIndex;

            // Populate Moves
            if (ALL_MOVES.length === 0 && data.moves) {
                const populateMoves = (arr: LocalIndexItem[]) => {
                    if (!Array.isArray(arr)) return;
                    arr.forEach((moveItem) => {
                        if (!moveItem || !moveItem.name) return; // Safeguard against null names
                        const cleanKey = moveItem.name.toLowerCase();
                        const localPath = formatLocalPath(moveItem.path);
                        MOVES_URLS[cleanKey] = localPath;
                        const normKey = normalizeEntityLookupKey(moveItem.name);
                        if (normKey) {
                            MOVES_NORMALIZED_URLS[normKey] = localPath;
                            MOVES_NORMALIZED_NAMES[normKey] = moveItem.name;
                        }
                        if (!ALL_MOVES.includes(moveItem.name)) ALL_MOVES.push(moveItem.name);
                    });
                };

                if (data.moves.support) populateMoves(data.moves.support);
                if (data.moves.variable) populateMoves(data.moves.variable);
                if (data.moves.zMoves) populateMoves(data.moves.zMoves);
                if (data.moves.maxMoves) populateMoves(data.moves.maxMoves);
                if (data.moves.basic) {
                    Object.values(data.moves.basic).forEach(populateMoves);
                }
                if (data.moves.highPower) {
                    Object.values(data.moves.highPower).forEach(populateMoves);
                }
                ALL_MOVES.sort();

                // Register aliases so lookups under alternative spellings succeed
                Object.entries(MOVE_ALIASES).forEach(([aliasLower, canonical]) => {
                    const canonicalKey = canonical.toLowerCase();
                    if (MOVES_URLS[canonicalKey]) {
                        MOVES_URLS[aliasLower] = MOVES_URLS[canonicalKey];
                    }
                });
            }

            // Populate Items
            if (Object.keys(ITEMS_URLS).length === 0 && data.items) {
                Object.keys(data.items).forEach((pocket) => {
                    Object.keys(data.items[pocket]).forEach((category) => {
                        if (!CATEGORIZED_ITEMS[category]) CATEGORIZED_ITEMS[category] = [];

                        if (Array.isArray(data.items[pocket][category])) {
                            data.items[pocket][category].forEach((item) => {
                                if (!item || !item.name) return; // Safeguard against null names
                                const cleanKey = item.name.toLowerCase();
                                ITEMS_URLS[cleanKey] = formatLocalPath(item.path);
                                if (!CATEGORIZED_ITEMS[category].includes(item.name)) {
                                    CATEGORIZED_ITEMS[category].push(item.name);
                                }
                                if (!ALL_ITEMS.includes(item.name)) {
                                    ALL_ITEMS.push(item.name);
                                }
                            });
                        }
                    });
                });
                ALL_ITEMS.sort();
            }

            // Populate Pokemon
            if (Object.keys(SPECIES_URLS).length === 0 && data.pokemon) {
                Object.values(data.pokemon).forEach((p) => {
                    if (!p || !p.name) return; // Safeguard against null names
                    SPECIES_URLS[p.name.toLowerCase()] = formatLocalPath(p.path);
                    if (!ALL_SPECIES.includes(p.name)) ALL_SPECIES.push(p.name);
                });
                ALL_SPECIES.sort();
            }

            // Populate Abilities
            if (ALL_ABILITIES.length === 0 && data.abilities) {
                Object.values(data.abilities).forEach((a) => {
                    if (!a || !a.name) return; // Safeguard against null names
                    const localPath = formatLocalPath(a.path);
                    ABILITIES_URLS[a.name.toLowerCase()] = localPath;
                    const normKey = normalizeEntityLookupKey(a.name);
                    if (normKey) ABILITIES_NORMALIZED_URLS[normKey] = localPath;
                    if (!ALL_ABILITIES.includes(a.name)) ALL_ABILITIES.push(a.name);
                });
                ALL_ABILITIES.sort();
            }

            // Populate Natures
            if (Object.keys(NATURES_URLS).length === 0 && data.natures) {
                Object.values(data.natures).forEach((n) => {
                    if (!n || !n.name) return; // Safeguard against null names
                    NATURES_URLS[n.name.toLowerCase()] = formatLocalPath(n.path);
                });
            }

            localDatasetIndex = data;
            isDatasetLoaded = true;
            return localDatasetIndex;
        } catch (error) {
            console.error('[Api] Failed to load local dataset:', error);
            return null;
        } finally {
            datasetPromise = null;
        }
    })();

    return datasetPromise;
}

export async function fetchBasePokemonData(speciesName: string): Promise<PokemonApiResponse | null> {
    if (!speciesName) return null;
    const cleanName = speciesName.trim().toLowerCase();

    await loadLocalDataset();
    const selectedUrl =
        SPECIES_URLS[cleanName] ||
        (isDatasetLoaded ? null : formatLocalPath(`/dataset/pokedex/${speciesName.trim()}.json`));

    if (!selectedUrl) {
        console.warn(`[Local Fetch] Failed to find base species ${speciesName} in local dataset.`);
        return null;
    }

    const cacheKey = `local_species_${cleanName}`;
    return await fetchWithCache<PokemonApiResponse>(selectedUrl, cacheKey, speciesName);
}

function isUserGm(): boolean {
    if (isStandaloneMode) return true;
    try {
        return useCharacterStore.getState().role === 'GM';
    } catch {
        return false;
    }
}

export async function fetchPokemonData(speciesName: string): Promise<PokemonApiResponse | CustomPokemon | null> {
    if (!speciesName) return null;
    const cleanName = speciesName.trim().toLowerCase();

    // 1. Check Homebrew First
    const isGm = isUserGm();
    const custom = homebrewPokemon.find((p) => p.Name.trim().toLowerCase() === cleanName);
    if (custom && (isGm || !custom.gmOnly)) return custom;

    // 2. Check Local Dataset
    await loadLocalDataset();
    const selectedUrl =
        SPECIES_URLS[cleanName] ||
        (isDatasetLoaded ? null : formatLocalPath(`/dataset/pokedex/${speciesName.trim()}.json`));

    // 3. Prevent Fetching non-existent Data
    if (!selectedUrl) {
        console.warn(`[Local Fetch] Failed to find species ${speciesName} in local dataset.`);
        return null;
    }

    const cacheKey = `local_species_${cleanName}`;
    return await fetchWithCache<PokemonApiResponse>(selectedUrl, cacheKey, speciesName);
}

export async function fetchAbilityData(abilityName: string): Promise<AbilityApiResponse | null> {
    if (!abilityName) return null;
    const baseName = abilityName.replace(/\s*\(HA\)$/i, '').trim();
    const cleanName = baseName.toLowerCase();

    // 1. Check Homebrew First
    const isGm = isUserGm();
    const custom = homebrewAbilities.find((a) => a.name.trim().toLowerCase() === cleanName);
    if (custom && (isGm || !custom.gmOnly)) {
        return { Name: custom.name, Description: custom.description, Effect: custom.effect };
    }

    // 2. Check Local Dataset
    await loadLocalDataset();
    const normAbilityKey = normalizeEntityLookupKey(baseName);
    const selectedUrl =
        ABILITIES_URLS[cleanName] ||
        ABILITIES_NORMALIZED_URLS[normAbilityKey] ||
        (isDatasetLoaded ? null : formatLocalPath(`/dataset/abilities/${baseName}.json`));

    // 3. Prevent Fetching non-existent Data
    if (!selectedUrl) {
        console.warn(`[Local Fetch] Failed to find ability ${abilityName} in local dataset.`);
        return null;
    }

    const cacheKey = `local_ability_${cleanName}`;
    return await fetchWithCache<AbilityApiResponse>(selectedUrl, cacheKey, baseName);
}

export async function fetchMoveData(moveName: string): Promise<MoveApiResponse | null> {
    if (!moveName) return null;
    const canonicalMoveName = getCanonicalMoveName(moveName);
    const exactName = canonicalMoveName.trim();
    const cleanExactName = exactName.toLowerCase();

    // We retain the fallback string splitting just in case players type "Hidden Power (Fire)"
    // when only "Hidden Power" exists in the DB.
    const baseName = getCanonicalMoveName(exactName.split(' (')[0].trim());
    const cleanBaseName = baseName.toLowerCase();

    // 1. Check Homebrew First
    const isGm = isUserGm();
    let custom = homebrewMoves.find((m) => m.name.trim().toLowerCase() === cleanExactName);
    if (!custom && cleanExactName !== cleanBaseName) {
        custom = homebrewMoves.find((m) => m.name.trim().toLowerCase() === cleanBaseName);
    }

    if (custom && (isGm || !custom.gmOnly)) {
        const finalAcc1 =
            custom.acc1Alt && custom.acc1Alt !== 'none' && custom.acc1Alt !== ''
                ? `${custom.acc1}/${custom.acc1Alt}`
                : custom.acc1;
        const finalAcc2 =
            custom.acc2Alt && custom.acc2Alt !== 'none' && custom.acc2Alt !== ''
                ? `${custom.acc2}/${custom.acc2Alt}`
                : custom.acc2;
        const finalDmg1 =
            custom.dmg1Alt && custom.dmg1Alt !== 'none' && custom.dmg1Alt !== ''
                ? `${custom.dmg1}/${custom.dmg1Alt}`
                : custom.dmg1;

        return {
            Name: custom.name,
            Type: custom.type,
            Category: custom.category,
            Power: custom.power,
            Accuracy1: finalAcc1,
            Accuracy2: finalAcc2,
            Damage1: finalDmg1,
            Effect: custom.desc
        };
    }

    // 2. Check Local Dataset
    await loadLocalDataset();
    const normExactKey = normalizeEntityLookupKey(exactName);
    const normBaseKey = normalizeEntityLookupKey(baseName);
    let targetPath = MOVES_URLS[cleanExactName] || MOVES_NORMALIZED_URLS[normExactKey];
    let fetchKey = MOVES_URLS[cleanExactName] ? cleanExactName : normExactKey;
    let displayName = exactName;

    if (!targetPath && cleanExactName !== cleanBaseName) {
        targetPath = MOVES_URLS[cleanBaseName] || MOVES_NORMALIZED_URLS[normBaseKey];
        fetchKey = MOVES_URLS[cleanBaseName] ? cleanBaseName : normBaseKey;
        displayName = baseName;
    }

    if (targetPath) {
        return await fetchWithCache<MoveApiResponse>(targetPath, `local_move_${fetchKey}`, displayName);
    }

    console.warn(`[Local Fetch] Failed to find move ${moveName} in local dataset.`);
    return null;
}

export async function fetchItemData(itemName: string): Promise<ItemApiResponse | null> {
    if (!itemName) return null;
    const cleanName = itemName.trim().toLowerCase();

    // 1. Check Homebrew First
    const isGm = isUserGm();
    const custom = homebrewItems.find((i) => i.name.trim().toLowerCase() === cleanName);
    if (custom && (isGm || !custom.gmOnly)) {
        return {
            Name: custom.name,
            Description: custom.description,
            imageUrl: custom.imageUrl,
            charges: custom.charges,
            maxCharges: custom.maxCharges,
            destroyOnDepletion: custom.destroyOnDepletion,
            HealthRestored: custom.healHp,
            healWill: custom.healWill,
            cures: custom.cures,
            permanentStatBoost: custom.permanentStatBoost,
            statBuff: custom.statBuff,
            statDebuff: custom.statDebuff,
            gainTempHp: custom.gainTempHp,
            gainTempWill: custom.gainTempWill,
            dungeonPassive: custom.dungeonPassive,
            inflictsStatus: custom.inflictsStatus
        };
    }

    // 2. Check Local Dataset
    await loadLocalDataset();
    const targetPath = ITEMS_URLS[cleanName];

    if (targetPath) {
        return await fetchWithCache<ItemApiResponse>(targetPath, `local_item_${cleanName}`, itemName);
    }

    console.warn(`[Local Fetch] Failed to find item ${itemName} in local dataset.`);
    return null;
}

export async function fetchNatureData(natureName: string): Promise<NatureApiResponse | null> {
    if (!natureName || natureName === '-- Select --') return null;
    const cleanName = natureName.trim().toLowerCase();

    // 1. Check Local Dataset
    await loadLocalDataset();
    const selectedUrl =
        NATURES_URLS[cleanName] ||
        (isDatasetLoaded ? null : formatLocalPath(`/dataset/natures/${natureName.trim()}.json`));

    // 2. Prevent Fetching non-existent Data
    if (!selectedUrl) {
        console.warn(`[Local Fetch] Failed to find nature ${natureName} in local dataset.`);
        return null;
    }

    const cacheKey = `local_nature_${cleanName}`;
    return await fetchWithCache<NatureApiResponse>(selectedUrl, cacheKey, natureName);
}

let cachedLookupIndex: PokemonLookupEntry[] | null = null;
let lookupIndexPromise: Promise<PokemonLookupEntry[]> | null = null;

export async function fetchPokemonLookupIndex(): Promise<PokemonLookupEntry[]> {
    if (cachedLookupIndex) {
        return mergeCustomPokemonWithLookup(cachedLookupIndex);
    }
    if (lookupIndexPromise) {
        const baseEntries = await lookupIndexPromise;
        return mergeCustomPokemonWithLookup(baseEntries);
    }

    lookupIndexPromise = (async () => {
        try {
            const url = `${BASE_URL}dataset/pokedex-lookup.json`;
            const data = await fetchWithCache<PokemonLookupEntry[]>(url, 'pokedex_lookup_index', 'Pokedex Lookup');
            if (Array.isArray(data)) {
                cachedLookupIndex = data;
                return data;
            }
            return [];
        } catch (error) {
            console.error('[Api] Failed to fetch pokedex lookup index:', error);
            return [];
        } finally {
            lookupIndexPromise = null;
        }
    })();

    const baseEntries = await lookupIndexPromise;
    return mergeCustomPokemonWithLookup(baseEntries);
}

function mergeCustomPokemonWithLookup(baseEntries: PokemonLookupEntry[]): PokemonLookupEntry[] {
    const isGm = isUserGm();
    const gmOnlyMoveNames = new Set(homebrewMoves.filter((m) => m.gmOnly).map((m) => m.name.trim().toLowerCase()));

    // If player is not GM, remove any secret GM-only moves from all Pokémon learnsets
    let sanitizedBase = baseEntries;
    if (!isGm && gmOnlyMoveNames.size > 0) {
        sanitizedBase = baseEntries.map((entry) => {
            if (entry.moves && entry.moves.some(([mName]) => gmOnlyMoveNames.has(mName.trim().toLowerCase()))) {
                return {
                    ...entry,
                    moves: entry.moves.filter(([mName]) => !gmOnlyMoveNames.has(mName.trim().toLowerCase()))
                };
            }
            return entry;
        });
    }

    const allowedPokemon = isGm ? homebrewPokemon : homebrewPokemon.filter((cp) => !cp.gmOnly);
    if (!allowedPokemon || allowedPokemon.length === 0) {
        return sanitizedBase;
    }

    const customEntries: PokemonLookupEntry[] = allowedPokemon.map((cp) => {
        let moves: [string, string][] = (cp.Moves || []).map((m) => [m.Name, m.Learned]);
        if (!isGm && gmOnlyMoveNames.size > 0) {
            moves = moves.filter(([mName]) => !gmOnlyMoveNames.has(mName.trim().toLowerCase()));
        }
        return {
            name: cp.Name,
            dexId: cp.DexID || 'HB',
            type1: cp.Type1 || 'Normal',
            type2: cp.Type2 || '',
            ability1: cp.Ability1 || '',
            ability2: cp.Ability2 || '',
            hiddenAbility: cp.HiddenAbility || '',
            eventAbilities: cp.EventAbilities || '',
            legendary: Boolean(cp.Legendary),
            mythical: Boolean(cp.Mythical),
            ultraBeast: Boolean(cp.UltraBeast),
            paradox: Boolean(cp.Paradox),
            starter: false,
            recommendedRank: cp.RecommendedRank || undefined,
            moves,
            isCustom: true,
            gmOnly: Boolean(cp.gmOnly)
        };
    });

    return [...sanitizedBase, ...customEntries];
}

let cachedMoveLookupIndex: MoveLookupEntry[] | null = null;
let moveLookupIndexPromise: Promise<MoveLookupEntry[]> | null = null;

export async function fetchMoveLookupIndex(): Promise<MoveLookupEntry[]> {
    if (cachedMoveLookupIndex) {
        return mergeCustomMovesWithLookup(cachedMoveLookupIndex);
    }
    if (moveLookupIndexPromise) {
        const baseEntries = await moveLookupIndexPromise;
        return mergeCustomMovesWithLookup(baseEntries);
    }

    moveLookupIndexPromise = (async () => {
        try {
            const url = `${BASE_URL}dataset/moves-lookup.json`;
            const data = await fetchWithCache<MoveLookupEntry[]>(url, 'moves_lookup_index', 'Moves Lookup');
            if (Array.isArray(data)) {
                cachedMoveLookupIndex = data;
                return data;
            }
            return [];
        } catch (error) {
            console.error('[Api] Failed to fetch moves lookup index:', error);
            return [];
        } finally {
            moveLookupIndexPromise = null;
        }
    })();

    const baseEntries = await moveLookupIndexPromise;
    return mergeCustomMovesWithLookup(baseEntries);
}

function mergeCustomMovesWithLookup(baseEntries: MoveLookupEntry[]): MoveLookupEntry[] {
    const isGm = isUserGm();
    const allowedMoves = isGm ? homebrewMoves : homebrewMoves.filter((cm) => !cm.gmOnly);
    if (!allowedMoves || allowedMoves.length === 0) {
        return baseEntries;
    }

    const customEntries: MoveLookupEntry[] = allowedMoves.map((cm) => {
        return {
            name: cm.name,
            type: cm.type || 'Normal',
            category: cm.category || 'Physical',
            power: cm.power ?? 0,
            accuracy1: cm.acc1 || '',
            accuracy2: cm.acc2 || '',
            damage1: cm.dmg1 || '',
            damage2: '',
            target: '',
            effect: cm.desc || '',
            description: cm.desc || '',
            attributes: {},
            isCustom: true,
            gmOnly: Boolean(cm.gmOnly)
        };
    });

    return [...baseEntries, ...customEntries];
}
