import { useCallback, useMemo, useState } from 'react';
import { Search, Loader2, AlertCircle, XCircle, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import type { PokemonLookupEntry } from '@/utils/api/apiTypes';
import { LookupPinnedTray, type CompareViewMode } from '@/components/modals/gmScreen/LookupPinnedTray';
import { LookupCompareGrid } from '@/components/modals/gmScreen/LookupCompareGrid';
import { useCharacterStore } from '../../../store/useCharacterStore';
import { TYPE_COLORS } from '../../../data/constants';
import { isStandaloneMode } from '../../../utils/sync/storageAdapter';
import { usePokemonLookup } from './usePokemonLookup';
import { PokemonLookupFilterPanel } from './PokemonLookupFilterPanel';
import { PokemonLookupCard } from './PokemonLookupCard';

export interface PokemonLookupTabProps {
    initialPokemonName?: string;
    initialMoveFilter?: string;
    initialAbilityFilter?: string;
    onSelectMove?: (moveName: string) => void;
    onSelectAbility?: (abilityName: string) => void;
    pinnedPokemon?: PokemonLookupEntry[];
    isPinnedPokemon?: (name: string) => boolean;
    onTogglePinPokemon?: (pokemon: PokemonLookupEntry) => void;
    onRemovePinPokemon?: (name: string) => void;
    onClearPinsPokemon?: () => void;
}

export function PokemonLookupTab({
    initialPokemonName,
    initialMoveFilter,
    initialAbilityFilter,
    onSelectMove,
    onSelectAbility,
    pinnedPokemon = [],
    isPinnedPokemon,
    onTogglePinPokemon,
    onRemovePinPokemon,
    onClearPinsPokemon
}: PokemonLookupTabProps) {
    const [pinnedViewMode, setPinnedViewMode] = useState<CompareViewMode>('stacked');
    const [expandedPinned, setExpandedPinned] = useState<Record<string, boolean>>({});
    const roomCustomTypes = useCharacterStore((state) => state.roomCustomTypes);
    const role = useCharacterStore((state) => state.role);

    const allTypeColors: Record<string, string> = useMemo(() => {
        const visibleTypes = roomCustomTypes.filter((t) => isStandaloneMode || role === 'GM' || !t.gmOnly);
        const customTypeMap = Object.fromEntries(visibleTypes.map((t) => [t.name, t.color]));
        return { ...TYPE_COLORS, ...customTypeMap };
    }, [roomCustomTypes, role]);

    const {
        lookupData,
        filteredPokemon,
        isLoading,
        loadError,
        displayLimit,
        setDisplayLimit,
        expandedPokemon,
        fullDataCache,
        loadingDetailsMap,
        ensureFullData,
        copiedName,
        copiedLookupLink,
        copiedCardLink,
        tooltipInfo,
        setTooltipInfo,
        nameInput,
        setNameInput,
        abilityInput,
        setAbilityInput,
        moveInput,
        setMoveInput,
        appliedAbility,
        appliedMove,
        type1,
        setType1,
        type2,
        setType2,
        typeMatchMode,
        setTypeMatchMode,
        abilitySlot,
        setAbilitySlot,
        moveRank,
        setMoveRank,
        onlyStarters,
        setOnlyStarters,
        onlyLegendary,
        setOnlyLegendary,
        hasActiveFilters,
        availablePokemonNames,
        availableAbilities,
        availableMoves,
        handleApplySearch,
        handleClearName,
        handleClearAbility,
        handleClearMove,
        handleResetFilters,
        handleToggleExpand,
        handleCopyDiscord,
        handleDownloadMarkdown,
        handleBroadcast,
        handleCopyLookupLink,
        handleCopyCardLink,
        handleOpenTooltip
    } = usePokemonLookup(initialPokemonName, initialMoveFilter, initialAbilityFilter);

    const handleTogglePinnedExpand = useCallback(
        (pokemonName: string) => {
            setExpandedPinned((prev) => {
                const nextExpanded = !prev[pokemonName];
                if (nextExpanded) {
                    void ensureFullData(pokemonName);
                }
                return { ...prev, [pokemonName]: nextExpanded };
            });
        },
        [ensureFullData]
    );

    const allPinnedExpanded = useMemo(
        () => pinnedPokemon.length > 0 && pinnedPokemon.every((p) => Boolean(expandedPinned[p.name])),
        [pinnedPokemon, expandedPinned]
    );

    const handleToggleAllPinned = useCallback(() => {
        if (allPinnedExpanded) {
            setExpandedPinned({});
            return;
        }
        const next: Record<string, boolean> = {};
        pinnedPokemon.forEach((p) => {
            next[p.name] = true;
            void ensureFullData(p.name);
        });
        setExpandedPinned(next);
    }, [allPinnedExpanded, pinnedPokemon, ensureFullData]);

    if (isLoading) {
        return (
            <div className="gm-pokemon-lookup__loading">
                <Loader2 size={32} className="animate-spin" />
                <p className="text-subtext">Loading Pokédex Lookup Index...</p>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="gm-pokemon-lookup__empty">
                <AlertCircle size={32} color="var(--semantic-danger)" />
                <p className="text-subtext">{loadError}</p>
                <button
                    type="button"
                    className="action-button action-button--theme"
                    onClick={() => window.location.reload()}
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="gm-pokemon-lookup-tab">
            <PokemonLookupFilterPanel
                nameInput={nameInput}
                setNameInput={setNameInput}
                abilityInput={abilityInput}
                setAbilityInput={setAbilityInput}
                moveInput={moveInput}
                setMoveInput={setMoveInput}
                type1={type1}
                setType1={setType1}
                type2={type2}
                setType2={setType2}
                typeMatchMode={typeMatchMode}
                setTypeMatchMode={setTypeMatchMode}
                abilitySlot={abilitySlot}
                setAbilitySlot={setAbilitySlot}
                moveRank={moveRank}
                setMoveRank={setMoveRank}
                onlyStarters={onlyStarters}
                setOnlyStarters={setOnlyStarters}
                onlyLegendary={onlyLegendary}
                setOnlyLegendary={setOnlyLegendary}
                hasActiveFilters={hasActiveFilters}
                availablePokemonNames={availablePokemonNames}
                availableAbilities={availableAbilities}
                availableMoves={availableMoves}
                copiedLookupLink={copiedLookupLink}
                onApplySearch={handleApplySearch}
                onResetFilters={handleResetFilters}
                onClearName={handleClearName}
                onClearAbility={handleClearAbility}
                onClearMove={handleClearMove}
                onCopyLookupLink={handleCopyLookupLink}
                onOpenTooltip={handleOpenTooltip}
            />

            {pinnedPokemon.length > 0 && onRemovePinPokemon && onClearPinsPokemon && (
                <LookupPinnedTray
                    title="Pinned Pokémon"
                    pinnedNames={pinnedPokemon.map((p) => p.name)}
                    viewMode={pinnedViewMode}
                    onChangeViewMode={setPinnedViewMode}
                    onRemovePin={onRemovePinPokemon}
                    onClearAll={onClearPinsPokemon}
                    headerExtra={
                        pinnedViewMode === 'stacked' ? (
                            <button
                                type="button"
                                className="action-button action-button--dark"
                                onClick={handleToggleAllPinned}
                                title={allPinnedExpanded ? 'Collapse all pinned Pokémon' : 'Expand all pinned Pokémon'}
                            >
                                {allPinnedExpanded ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
                                {allPinnedExpanded ? 'Collapse All' : 'Expand All'}
                            </button>
                        ) : undefined
                    }
                >
                    {pinnedViewMode === 'compare' ? (
                        <LookupCompareGrid
                            mode="pokemon"
                            items={pinnedPokemon}
                            allTypeColors={allTypeColors}
                            fullDataCache={fullDataCache}
                            onRemovePin={onRemovePinPokemon}
                            onSelectMove={onSelectMove}
                        />
                    ) : (
                        <div className="gm-pokemon-lookup__results-list">
                            {pinnedPokemon.map((p) => (
                                <PokemonLookupCard
                                    key={`pinned-poke-${p.name}`}
                                    pokemon={p}
                                    isExpanded={Boolean(expandedPinned[p.name])}
                                    fullData={fullDataCache[p.name]}
                                    isLoadingFull={Boolean(loadingDetailsMap[p.name])}
                                    copiedName={copiedName}
                                    copiedCardLink={copiedCardLink}
                                    allTypeColors={allTypeColors}
                                    appliedAbility={appliedAbility}
                                    appliedMove={appliedMove}
                                    moveRank={moveRank}
                                    isPinned={true}
                                    onTogglePin={onTogglePinPokemon}
                                    onToggleExpand={handleTogglePinnedExpand}
                                    onCopyDiscord={handleCopyDiscord}
                                    onDownloadMarkdown={handleDownloadMarkdown}
                                    onCopyCardLink={handleCopyCardLink}
                                    onBroadcast={handleBroadcast}
                                    onOpenTooltip={handleOpenTooltip}
                                    onSelectMove={onSelectMove}
                                    onSelectAbility={onSelectAbility}
                                />
                            ))}
                        </div>
                    )}
                </LookupPinnedTray>
            )}

            {/* --- Results Header Meta --- */}
            {hasActiveFilters && (
                <div className="gm-pokemon-lookup__results-meta">
                    <span>
                        Found <strong className="text-value-highlight">{filteredPokemon.length}</strong> Pokémon
                        {filteredPokemon.length > displayLimit && ` (showing first ${displayLimit})`}
                    </span>
                </div>
            )}

            {/* --- Results List --- */}
            {!hasActiveFilters ? (
                <div className="gm-pokemon-lookup__empty">
                    <Search size={32} style={{ opacity: 0.6 }} />
                    <p className="text-subtext">
                        Enter a search term or select filter criteria above to look up Pokémon ({lookupData.length}{' '}
                        available).
                    </p>
                </div>
            ) : filteredPokemon.length === 0 ? (
                <div className="gm-pokemon-lookup__empty">
                    <Search size={32} />
                    <p className="text-subtext">No Pokémon match the current filter criteria.</p>
                    <button type="button" className="action-button action-button--dark" onClick={handleResetFilters}>
                        Clear All Filters
                    </button>
                </div>
            ) : (
                <div className="gm-pokemon-lookup__results-list">
                    {filteredPokemon.slice(0, displayLimit).map((p) => (
                        <PokemonLookupCard
                            key={`lookup-poke-${p.name}`}
                            pokemon={p}
                            isExpanded={expandedPokemon === p.name}
                            fullData={fullDataCache[p.name]}
                            isLoadingFull={Boolean(loadingDetailsMap[p.name])}
                            copiedName={copiedName}
                            copiedCardLink={copiedCardLink}
                            allTypeColors={allTypeColors}
                            appliedAbility={appliedAbility}
                            appliedMove={appliedMove}
                            moveRank={moveRank}
                            isPinned={isPinnedPokemon ? isPinnedPokemon(p.name) : false}
                            onTogglePin={onTogglePinPokemon}
                            onToggleExpand={handleToggleExpand}
                            onCopyDiscord={handleCopyDiscord}
                            onDownloadMarkdown={handleDownloadMarkdown}
                            onCopyCardLink={handleCopyCardLink}
                            onBroadcast={handleBroadcast}
                            onOpenTooltip={handleOpenTooltip}
                            onSelectMove={onSelectMove}
                            onSelectAbility={onSelectAbility}
                        />
                    ))}

                    {/* Pagination / Show More */}
                    {filteredPokemon.length > displayLimit && (
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0' }}>
                            <button
                                type="button"
                                className="action-button action-button--dark"
                                onClick={() => setDisplayLimit((prev) => prev + 50)}
                            >
                                Show More (+50 of {filteredPokemon.length - displayLimit} remaining)
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Standardized Tooltip Modal Overlay */}
            {tooltipInfo && (
                <div className="gm-pokemon-lookup__modal-overlay" onClick={() => setTooltipInfo(null)}>
                    <div className="gm-pokemon-lookup__modal-content" onClick={(e) => e.stopPropagation()}>
                        <h3 className="gm-pokemon-lookup__modal-title text-title-primary">{tooltipInfo.title}</h3>
                        <p className="gm-pokemon-lookup__modal-desc text-subtext">{tooltipInfo.desc}</p>
                        <div className="gm-pokemon-lookup__modal-btn-container">
                            <button
                                type="button"
                                className="action-button action-button--dark gm-pokemon-lookup__modal-btn"
                                onClick={() => setTooltipInfo(null)}
                            >
                                <XCircle size={16} /> Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
