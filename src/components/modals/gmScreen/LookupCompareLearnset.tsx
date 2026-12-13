import { useMemo } from 'react';
import { groupMovesByRank } from '@/components/modals/pokemonLookup/pokemonLookupUtils';

export interface LookupCompareLearnsetProps {
    pokemonName: string;
    moves: [string, string][];
    showLearnsets: boolean;
    rankFilter: string;
    moveSearch: string;
    sharedOnly: boolean;
    canHighlightShared: boolean;
    sharedMoveKeys: Set<string>;
    onSelectMove?: (moveName: string) => void;
}

export function LookupCompareLearnset({
    pokemonName,
    moves,
    showLearnsets,
    rankFilter,
    moveSearch,
    sharedOnly,
    canHighlightShared,
    sharedMoveKeys,
    onSelectMove
}: LookupCompareLearnsetProps) {
    const normalizedSearch = moveSearch.trim().toLowerCase();
    const isFiltered = Boolean(rankFilter || normalizedSearch || (sharedOnly && canHighlightShared));

    const filteredMoves = useMemo(() => {
        if (!isFiltered) return moves;

        return moves.filter(([mName, mRank]) => {
            if (rankFilter && (mRank || 'Other') !== rankFilter) {
                return false;
            }
            if (normalizedSearch && !mName.toLowerCase().includes(normalizedSearch)) {
                return false;
            }
            if (sharedOnly && canHighlightShared && !sharedMoveKeys.has(mName.trim().toLowerCase())) {
                return false;
            }
            return true;
        });
    }, [moves, isFiltered, rankFilter, normalizedSearch, sharedOnly, canHighlightShared, sharedMoveKeys]);

    const groupedMoves = useMemo(() => groupMovesByRank(filteredMoves), [filteredMoves]);

    return (
        <div className="gm-lookup-compare__row">
            <div className="gm-lookup-compare__learnset-header">
                <span className="text-label">Learnset</span>
                <span className="text-value-highlight">
                    {isFiltered ? `${filteredMoves.length} / ${moves.length} Moves` : `${moves.length} Moves`}
                </span>
            </div>

            {showLearnsets && (
                <div className="gm-lookup-compare__learnset-scroll">
                    {groupedMoves.length === 0 ? (
                        <span className="text-subtext">No moves match the current filters.</span>
                    ) : (
                        <div className="gm-pokemon-lookup__rank-groups-container">
                            {groupedMoves.map(({ rank, moves: rankMoves }) => (
                                <div
                                    key={`cmp-rank-${pokemonName}-${rank}`}
                                    className="gm-pokemon-lookup__rank-group gm-lookup-compare__rank-group"
                                >
                                    <div className="gm-pokemon-lookup__rank-group-title text-label">
                                        {rank} ({rankMoves.length})
                                    </div>
                                    <div className="gm-pokemon-lookup__rank-moves-list">
                                        {rankMoves.map((mName, idx) => {
                                            const isShared =
                                                canHighlightShared && sharedMoveKeys.has(mName.trim().toLowerCase());
                                            return (
                                                <button
                                                    key={`cmp-move-${pokemonName}-${mName}-${idx}`}
                                                    type="button"
                                                    className={`gm-pokemon-lookup__move-pill ${
                                                        isShared ? 'gm-pokemon-lookup__move-pill--highlight' : ''
                                                    } ${onSelectMove ? 'gm-pokemon-lookup__move-pill--clickable' : ''}`}
                                                    onClick={() => onSelectMove?.(mName)}
                                                    title={
                                                        onSelectMove
                                                            ? `Look up ${mName} in Move Lookup`
                                                            : isShared
                                                              ? 'Shared by 2+ pinned Pokémon'
                                                              : undefined
                                                    }
                                                >
                                                    {mName}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
