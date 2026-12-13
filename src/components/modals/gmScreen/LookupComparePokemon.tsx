import { useMemo, useState } from 'react';
import { Eye, EyeOff, Layers, Loader2, Search, Sparkles, X } from 'lucide-react';
import type { PokemonLookupEntry, PokemonApiResponse } from '@/utils/api/apiTypes';
import type { CustomPokemon } from '@/store/storeTypes';
import { getPokemonStatLimits, RANK_ORDER } from '@/components/modals/pokemonLookup/pokemonLookupUtils';
import { LookupCompareLearnset } from '@/components/modals/gmScreen/LookupCompareLearnset';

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

export interface LookupComparePokemonProps {
    items: PokemonLookupEntry[];
    allTypeColors: Record<string, string>;
    fullDataCache: Record<string, PokemonApiResponse | CustomPokemon>;
    localPokemonCache: Record<string, PokemonApiResponse>;
    loadingPokemon: Record<string, boolean>;
    onRemovePin: (name: string) => void;
    onSelectMove?: (moveName: string) => void;
}

export function LookupComparePokemon({
    items,
    allTypeColors,
    fullDataCache,
    localPokemonCache,
    loadingPokemon,
    onRemovePin,
    onSelectMove
}: LookupComparePokemonProps) {
    const [showLearnsets, setShowLearnsets] = useState<boolean>(true);
    const [rankFilter, setRankFilter] = useState<string>('');
    const [moveSearch, setMoveSearch] = useState<string>('');
    const [sharedOnly, setSharedOnly] = useState<boolean>(false);

    const canHighlightShared = items.length >= 2;

    const sharedMoveKeys = useMemo(() => {
        const shared = new Set<string>();
        if (items.length < 2) return shared;

        const counts = new Map<string, number>();
        items.forEach((p) => {
            const seenInPokemon = new Set<string>();
            p.moves.forEach(([mName]) => {
                const key = mName.trim().toLowerCase();
                if (key && !seenInPokemon.has(key)) {
                    seenInPokemon.add(key);
                    counts.set(key, (counts.get(key) ?? 0) + 1);
                }
            });
        });

        counts.forEach((count, key) => {
            if (count >= 2) {
                shared.add(key);
            }
        });
        return shared;
    }, [items]);

    return (
        <div className="gm-lookup-compare__pokemon-wrap">
            <div className="gm-lookup-compare__learnset-controls">
                <button
                    type="button"
                    className={`action-button ${showLearnsets ? 'action-button--theme' : 'action-button--dark'}`}
                    onClick={() => setShowLearnsets((prev) => !prev)}
                    aria-pressed={showLearnsets}
                    title={showLearnsets ? 'Hide learnsets in comparison' : 'Show learnsets in comparison'}
                >
                    {showLearnsets ? <EyeOff size={14} /> : <Eye size={14} />}
                    {showLearnsets ? 'Hide Learnsets' : 'Show Learnsets'}
                </button>

                <select
                    className="gm-lookup-compare__rank-select"
                    value={rankFilter}
                    onChange={(e) => setRankFilter(e.target.value)}
                    aria-label="Filter learnsets by rank"
                    disabled={!showLearnsets}
                >
                    <option value="">All Ranks</option>
                    {RANK_ORDER.map((rank) => (
                        <option key={`cmp-rank-opt-${rank}`} value={rank}>
                            {rank}
                        </option>
                    ))}
                </select>

                <div className="gm-lookup-compare__search-wrap">
                    <Search size={13} className="gm-lookup-compare__search-icon" />
                    <input
                        type="text"
                        className="gm-lookup-compare__search-input"
                        placeholder="Filter moves..."
                        value={moveSearch}
                        onChange={(e) => setMoveSearch(e.target.value)}
                        aria-label="Filter moves by name"
                        disabled={!showLearnsets}
                    />
                    {moveSearch && (
                        <button
                            type="button"
                            className="gm-lookup-compare__search-clear"
                            onClick={() => setMoveSearch('')}
                            aria-label="Clear move filter"
                            title="Clear move filter"
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>

                <button
                    type="button"
                    className={`action-button ${
                        sharedOnly && canHighlightShared ? 'action-button--theme' : 'action-button--dark'
                    }`}
                    onClick={() => setSharedOnly((prev) => !prev)}
                    aria-pressed={sharedOnly && canHighlightShared}
                    disabled={!showLearnsets || !canHighlightShared}
                    title={
                        canHighlightShared
                            ? 'Show only moves learned by 2 or more pinned Pokémon'
                            : 'Pin 2 or more Pokémon to filter shared moves'
                    }
                >
                    <Layers size={14} />
                    Shared Only
                </button>
            </div>

            <div className="gm-lookup-compare__scroll">
                <div className="gm-lookup-compare__grid">
                    {items.map((p) => {
                        const fullData = fullDataCache[p.name] ?? localPokemonCache[p.name];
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
                                        onClick={() => onRemovePin(p.name)}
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
                                            style={{ backgroundColor: allTypeColors[p.type1] || '#888' }}
                                        >
                                            {p.type1}
                                        </span>
                                        {p.type2 && (
                                            <span
                                                className="gm-pokemon-lookup__type-badge"
                                                style={{ backgroundColor: allTypeColors[p.type2] || '#888' }}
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

                                <LookupCompareLearnset
                                    pokemonName={p.name}
                                    moves={p.moves}
                                    showLearnsets={showLearnsets}
                                    rankFilter={rankFilter}
                                    moveSearch={moveSearch}
                                    sharedOnly={sharedOnly}
                                    canHighlightShared={canHighlightShared}
                                    sharedMoveKeys={sharedMoveKeys}
                                    onSelectMove={onSelectMove}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
