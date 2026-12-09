import { useState } from 'react';
import OBR from '@owlbear-rodeo/sdk';
import { useCharacterStore } from '../../store/useCharacterStore';
import { fetchPokemonData } from '../../utils/api/api';
import { extractAbilitiesWithPreEvos } from '../../utils/common/macroHelpers';
import { SpeciesChangeModal } from '../modals/species/SpeciesChangeModal';
import { BookOpen, Loader2 } from 'lucide-react';

interface SpeciesSelectorProps {
    uniqueSpecies: string[];
    onOpenPokedex: () => void;
}

export function SpeciesSelector({ uniqueSpecies, onOpenPokedex }: SpeciesSelectorProps) {
    const identityStore = useCharacterStore((state) => state.identity);
    const setIdentity = useCharacterStore((state) => state.setIdentity);
    const applySpeciesData = useCharacterStore((state) => state.applySpeciesData);

    const [isFetching, setIsFetching] = useState(false);
    const [pendingSpeciesData, setPendingSpeciesData] = useState<Record<string, unknown> | null>(null);
    const [pendingAbilitiesPromise, setPendingAbilitiesPromise] = useState<Promise<
        { abilities: string[]; preEvoAbilities: string[] } | undefined
    > | null>(null);

    const handleFetch = async () => {
        if (identityStore.mode !== 'Pokémon') return;

        const speciesName = identityStore.species || '';

        if (speciesName.trim() === '') {
            applySpeciesData({ Name: '', Moves: [] }, true, true);
            return;
        }

        setIsFetching(true);
        try {
            const data = await fetchPokemonData(speciesName);
            if (data) {
                const dataRecord = data as Record<string, unknown>;
                setPendingAbilitiesPromise(extractAbilitiesWithPreEvos(dataRecord).catch(() => undefined));
                setPendingSpeciesData(dataRecord);
            } else {
                if (OBR.isAvailable) {
                    OBR.notification.show(`Species "${speciesName}" not found.`, 'WARNING');
                }
            }
        } catch (error) {
            console.error('[SpeciesSelector] Fetch failed:', error);
        } finally {
            setIsFetching(false);
        }
    };

    return (
        <>
            <div className="identity-grid__row">
                <span className="identity-grid__label text-label">
                    {identityStore.mode === 'Pokémon' ? 'Species' : 'Concept'}
                </span>
                <div className="identity-header__species-container">
                    <input
                        type="text"
                        list={identityStore.mode === 'Pokémon' ? 'species-datalist' : undefined}
                        className="identity-grid__input identity-header__flex-input text-label"
                        placeholder={identityStore.mode === 'Pokémon' ? 'e.g. Aron' : 'e.g. Bug Catcher'}
                        value={identityStore.species || ''}
                        onChange={(event) => setIdentity('species', event.target.value)}
                        onBlur={handleFetch}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') handleFetch();
                        }}
                    />
                    {identityStore.mode === 'Pokémon' && (
                        <datalist id="species-datalist">
                            {uniqueSpecies.map((species) => (
                                <option key={species} value={species} />
                            ))}
                        </datalist>
                    )}
                    {isFetching && (
                        <span
                            className="identity-header__loading-icon"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                            <Loader2 size={14} className="spin-animation" color="var(--primary)" />
                        </span>
                    )}

                    {identityStore.mode === 'Pokémon' && (
                        <button
                            type="button"
                            className="action-button action-button--dark identity-header__species-btn"
                            onClick={onOpenPokedex}
                            title="Pokédex Info"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                            <BookOpen size={14} />
                        </button>
                    )}
                </div>
            </div>

            {pendingSpeciesData && (
                <SpeciesChangeModal
                    pendingSpeciesData={pendingSpeciesData}
                    abilitiesPromise={pendingAbilitiesPromise}
                    onClose={() => {
                        setPendingSpeciesData(null);
                        setPendingAbilitiesPromise(null);
                    }}
                />
            )}
        </>
    );
}
