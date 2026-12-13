import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import type { PokemonLookupEntry, MoveLookupEntry, PokemonApiResponse } from '@/utils/api/apiTypes';
import type { CustomPokemon } from '@/store/storeTypes';
import type { AbilityItem, AbilityPokemonHolder } from '@/components/modals/abilityLookup/abilityLookupTypes';
import { fetchPokemonData, fetchAbilityData } from '@/utils/api/api';
import { useCharacterStore } from '@/store/useCharacterStore';
import { getPokemonStatLimits } from '@/components/modals/pokemonLookup/pokemonLookupUtils';
import {
    formatAccuracy,
    formatDamage,
    formatAttributeName,
    formatMovePowerBadge
} from '@/components/modals/moveLookup/moveLookupUtils';

export type LookupCompareGridProps =
    | {
          mode: 'pokemon';
          items: PokemonLookupEntry[];
          allTypeColors: Record<string, string>;
          fullDataCache: Record<string, PokemonApiResponse | CustomPokemon>;
          onRemovePin: (name: string) => void;
      }
    | {
          mode: 'moves';
          items: MoveLookupEntry[];
          allTypeColors: Record<string, string>;
          onRemovePin: (name: string) => void;
      }
    | {
          mode: 'abilities';
          items: AbilityItem[];
          pokemonHoldersMap: Record<string, AbilityPokemonHolder[]>;
          onRemovePin: (name: string) => void;
      };

const POKEMON_STAT_ROWS: {
    key: 'Strength' | 'Dexterity' | 'Vitality' | 'Special' | 'Insight';
    limitKey: 'maxStrength' | 'maxDexterity' | 'maxVitality' | 'maxSpecial' | 'maxInsight';
}[] = [
    { key: 'Strength', limitKey: 'maxStrength' },
    { key: 'Dexterity', limitKey: 'maxDexterity' },
    { key: 'Vitality', limitKey: 'maxVitality' },
    { key: 'Special', limitKey: 'maxSpecial' },
    { key: 'Insight', limitKey: 'maxInsight' }
];

export function LookupCompareGrid(props: LookupCompareGridProps) {
    const roomCustomAbilities = useCharacterStore((s) => s.roomCustomAbilities || []);
    const [localPokemonCache, setLocalPokemonCache] = useState<Record<string, PokemonApiResponse>>({});
    const [loadingPokemon, setLoadingPokemon] = useState<Record<string, boolean>>({});
    const [localAbilityDetails, setLocalAbilityDetails] = useState<
        Record<string, { effect?: string; description?: string }>
    >({});
    const [loadingAbilities, setLoadingAbilities] = useState<Record<string, boolean>>({});
    const isMountedRef = useRef(true);
    const inFlightPokemonRef = useRef<Set<string>>(new Set());
    const inFlightAbilityRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    // Auto-fetch missing Pokémon fullData when comparing Pokémon
    useEffect(() => {
        if (props.mode !== 'pokemon') return;

        props.items.forEach((p) => {
            if (props.fullDataCache[p.name] || localPokemonCache[p.name] || inFlightPokemonRef.current.has(p.name)) {
                return;
            }
            inFlightPokemonRef.current.add(p.name);
            setLoadingPokemon((prev) => ({ ...prev, [p.name]: true }));
            fetchPokemonData(p.name)
                .then((data) => {
                    if (!isMountedRef.current || !data) return;
                    setLocalPokemonCache((prev) => ({ ...prev, [p.name]: data }));
                })
                .catch((err) => {
                    console.warn(`[LookupCompareGrid] Failed to fetch Pokémon data for ${p.name}:`, err);
                })
                .finally(() => {
                    inFlightPokemonRef.current.delete(p.name);
                    if (isMountedRef.current) {
                        setLoadingPokemon((prev) => ({ ...prev, [p.name]: false }));
                    }
                });
        });
    }, [props, localPokemonCache]);

    // Auto-fetch missing Ability details when comparing Abilities
    useEffect(() => {
        if (props.mode !== 'abilities') return;

        props.items.forEach((ab) => {
            if (
                ab.effect ||
                ab.description ||
                localAbilityDetails[ab.name] ||
                inFlightAbilityRef.current.has(ab.name)
            ) {
                return;
            }
            const clean = ab.name.trim().toLowerCase();
            const custom = roomCustomAbilities.find((ca) => ca.name.trim().toLowerCase() === clean);
            if (custom) {
                setLocalAbilityDetails((prev) => ({
                    ...prev,
                    [ab.name]: { effect: custom.effect, description: custom.description }
                }));
                return;
            }

            inFlightAbilityRef.current.add(ab.name);
            setLoadingAbilities((prev) => ({ ...prev, [ab.name]: true }));
            fetchAbilityData(ab.name)
                .then((data) => {
                    if (!isMountedRef.current) return;
                    const safeData = data as Record<string, unknown> | null;
                    setLocalAbilityDetails((prev) => ({
                        ...prev,
                        [ab.name]: {
                            effect: typeof safeData?.Effect === 'string' ? safeData.Effect : undefined,
                            description: typeof safeData?.Description === 'string' ? safeData.Description : undefined
                        }
                    }));
                })
                .catch((err) => {
                    console.warn(`[LookupCompareGrid] Failed to fetch ability details for ${ab.name}:`, err);
                })
                .finally(() => {
                    inFlightAbilityRef.current.delete(ab.name);
                    if (isMountedRef.current) {
                        setLoadingAbilities((prev) => ({ ...prev, [ab.name]: false }));
                    }
                });
        });
    }, [props, roomCustomAbilities, localAbilityDetails]);

    if (props.mode === 'pokemon') {
        return (
            <div className="gm-lookup-compare__scroll">
                <div className="gm-lookup-compare__grid">
                    {props.items.map((p) => {
                        const fullData = props.fullDataCache[p.name] ?? localPokemonCache[p.name];
                        const isLoading = Boolean(loadingPokemon[p.name]) && !fullData;
                        const limits = fullData ? getPokemonStatLimits(fullData) : null;

                        return (
                            <div key={`compare-poke-${p.name}`} className="gm-lookup-compare__col">
                                <div className="gm-lookup-compare__col-header">
                                    <div className="gm-lookup-compare__col-title-wrap">
                                        <span className="gm-pokemon-lookup__card-dex-id">#{p.dexId}</span>
                                        <span className="gm-lookup-compare__col-title">{p.name}</span>
                                        {p.isCustom && <span className="gm-pokemon-lookup__custom-tag">Homebrew</span>}
                                    </div>
                                    <button
                                        type="button"
                                        className="gm-pokemon-lookup__icon-btn"
                                        onClick={() => props.onRemovePin(p.name)}
                                        aria-label={`Unpin ${p.name}`}
                                        title={`Unpin ${p.name}`}
                                    >
                                        <X size={14} />
                                    </button>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Types</span>
                                    <div className="gm-pokemon-lookup__card-types">
                                        <span
                                            className="gm-pokemon-lookup__type-badge"
                                            style={{ backgroundColor: props.allTypeColors[p.type1] || '#888' }}
                                        >
                                            {p.type1}
                                        </span>
                                        {p.type2 && (
                                            <span
                                                className="gm-pokemon-lookup__type-badge"
                                                style={{ backgroundColor: props.allTypeColors[p.type2] || '#888' }}
                                            >
                                                {p.type2}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Abilities</span>
                                    <div className="gm-lookup-compare__badges">
                                        {p.ability1 && (
                                            <span className="gm-pokemon-lookup__ability-badge">{p.ability1}</span>
                                        )}
                                        {p.ability2 && (
                                            <span className="gm-pokemon-lookup__ability-badge">{p.ability2}</span>
                                        )}
                                        {p.hiddenAbility && (
                                            <span className="gm-pokemon-lookup__ability-badge gm-pokemon-lookup__ability-badge--hidden">
                                                <Sparkles size={11} /> {p.hiddenAbility}{' '}
                                                <span className="gm-pokemon-lookup__ha-tag">HA</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Base HP &amp; Stats</span>
                                    {isLoading ? (
                                        <span className="text-subtext flex-layout--row-center" style={{ gap: 6 }}>
                                            <Loader2 size={13} className="animate-spin" /> Loading stats...
                                        </span>
                                    ) : fullData && limits ? (
                                        <div className="gm-lookup-compare__stat-list">
                                            <div className="gm-lookup-compare__stat-line">
                                                <span className="text-subtext">Base HP</span>
                                                <span className="text-value-highlight">{fullData.BaseHP || 0}</span>
                                            </div>
                                            {POKEMON_STAT_ROWS.map(({ key, limitKey }) => (
                                                <div key={key} className="gm-lookup-compare__stat-line">
                                                    <span className="text-subtext">{key}</span>
                                                    <span className="text-value-highlight">
                                                        {fullData[key] || 0}{' '}
                                                        <span className="gm-pokemon-lookup__stat-limit">
                                                            / {limits[limitKey]}
                                                        </span>
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-subtext">Stats unavailable</span>
                                    )}
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Learnset</span>
                                    <span className="text-value-highlight">{p.moves.length} Moves</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (props.mode === 'moves') {
        return (
            <div className="gm-lookup-compare__scroll">
                <div className="gm-lookup-compare__grid">
                    {props.items.map((m) => {
                        const accStr = formatAccuracy(m.accuracy1, m.accuracy2);
                        const dmgStr = formatDamage(m.damage1, m.damage2, m.power, m.category);
                        const powerLabel = formatMovePowerBadge(m.power, m.category);
                        const activeAttributes = m.attributes
                            ? Object.entries(m.attributes)
                                  .filter(([, val]) => Boolean(val))
                                  .map(([k, val]) =>
                                      typeof val === 'boolean'
                                          ? formatAttributeName(k)
                                          : `${formatAttributeName(k)}: ${val}`
                                  )
                            : [];

                        return (
                            <div key={`compare-move-${m.name}`} className="gm-lookup-compare__col">
                                <div className="gm-lookup-compare__col-header">
                                    <div className="gm-lookup-compare__col-title-wrap">
                                        <span className="gm-lookup-compare__col-title">{m.name}</span>
                                        {m.isCustom && <span className="gm-pokemon-lookup__custom-tag">Homebrew</span>}
                                    </div>
                                    <button
                                        type="button"
                                        className="gm-pokemon-lookup__icon-btn"
                                        onClick={() => props.onRemovePin(m.name)}
                                        aria-label={`Unpin ${m.name}`}
                                        title={`Unpin ${m.name}`}
                                    >
                                        <X size={14} />
                                    </button>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Type / Category / Power</span>
                                    <div className="gm-lookup-compare__badges">
                                        <span
                                            className="gm-pokemon-lookup__type-badge"
                                            style={{ backgroundColor: props.allTypeColors[m.type] || 'var(--primary)' }}
                                        >
                                            {m.type}
                                        </span>
                                        <span className="gm-move-lookup__category-badge text-subtext">
                                            {m.category}
                                        </span>
                                        <span className="gm-move-lookup__power-badge text-value-highlight">
                                            {powerLabel}
                                        </span>
                                    </div>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Accuracy</span>
                                    <span className="text-value-highlight">{accStr}</span>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Damage</span>
                                    <span className="text-value-highlight" style={{ color: 'var(--primary)' }}>
                                        {dmgStr}
                                    </span>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Target</span>
                                    <span className="text-subtext">{m.target || '—'}</span>
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Tags</span>
                                    {activeAttributes.length > 0 ? (
                                        <div className="gm-lookup-compare__badges">
                                            {activeAttributes.map((attr) => (
                                                <span
                                                    key={`cmp-attr-${m.name}-${attr}`}
                                                    className="gm-move-lookup__attribute-pill text-subtext"
                                                >
                                                    {attr}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-subtext">None</span>
                                    )}
                                </div>

                                <div className="gm-lookup-compare__row">
                                    <span className="text-label">Effect</span>
                                    <span className="text-subtext gm-lookup-compare__prose">
                                        {m.effect || 'No special effect.'}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    // Abilities compare mode
    return (
        <div className="gm-lookup-compare__scroll">
            <div className="gm-lookup-compare__grid">
                {props.items.map((ab) => {
                    const resolved = localAbilityDetails[ab.name];
                    const effect = ab.effect ?? resolved?.effect;
                    const description = ab.description ?? resolved?.description;
                    const isLoading = Boolean(loadingAbilities[ab.name]) && !effect && !description;
                    const holderCount = (props.pokemonHoldersMap[ab.name.toLowerCase()] || []).length;

                    return (
                        <div key={`compare-ability-${ab.name}`} className="gm-lookup-compare__col">
                            <div className="gm-lookup-compare__col-header">
                                <div className="gm-lookup-compare__col-title-wrap">
                                    <span className="gm-lookup-compare__col-title">{ab.name}</span>
                                    {ab.isCustom && <span className="gm-pokemon-lookup__custom-tag">Homebrew</span>}
                                </div>
                                <button
                                    type="button"
                                    className="gm-pokemon-lookup__icon-btn"
                                    onClick={() => props.onRemovePin(ab.name)}
                                    aria-label={`Unpin ${ab.name}`}
                                    title={`Unpin ${ab.name}`}
                                >
                                    <X size={14} />
                                </button>
                            </div>

                            <div className="gm-lookup-compare__row">
                                <span className="text-label">Pokémon Holders</span>
                                <span className="text-value-highlight">{holderCount} Pokémon</span>
                            </div>

                            <div className="gm-lookup-compare__row">
                                <span className="text-label">Effect</span>
                                {isLoading ? (
                                    <span className="text-subtext flex-layout--row-center" style={{ gap: 6 }}>
                                        <Loader2 size={12} className="animate-spin" /> Loading effect...
                                    </span>
                                ) : (
                                    <span className="text-subtext gm-lookup-compare__prose">
                                        {effect || 'No specific mechanical effect described.'}
                                    </span>
                                )}
                            </div>

                            <div className="gm-lookup-compare__row">
                                <span className="text-label">Description</span>
                                <span className="text-subtext gm-lookup-compare__prose" style={{ fontStyle: 'italic' }}>
                                    {description || '—'}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
