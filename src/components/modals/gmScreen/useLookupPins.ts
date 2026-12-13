import { useState, useCallback } from 'react';
import type { PokemonLookupEntry, MoveLookupEntry } from '@/utils/api/apiTypes';
import type { AbilityItem } from '@/components/modals/abilityLookup/abilityLookupTypes';

const STORAGE_KEYS = {
    pokemon: 'gm_lookup_pinned_pokemon',
    moves: 'gm_lookup_pinned_moves',
    abilities: 'gm_lookup_pinned_abilities'
} as const;

function loadPinnedFromStorage<T>(key: string): T[] {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch (e) {
        console.error(`[useLookupPins] Failed to load "${key}" from localStorage:`, e);
        return [];
    }
}

function savePinnedToStorage<T>(key: string, items: T[]): void {
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch (e) {
        console.error(`[useLookupPins] Failed to save "${key}" to localStorage:`, e);
    }
}

function normalizeName(name: string): string {
    return name.trim().toLowerCase();
}

function toggleNamedItem<T extends { name: string }>(items: T[], entry: T): T[] {
    const target = normalizeName(entry.name);
    const exists = items.some((item) => normalizeName(item.name) === target);
    if (exists) {
        return items.filter((item) => normalizeName(item.name) !== target);
    }
    return [...items, entry];
}

function removeNamedItem<T extends { name: string }>(items: T[], name: string): T[] {
    const target = normalizeName(name);
    return items.filter((item) => normalizeName(item.name) !== target);
}

function hasNamedItem<T extends { name: string }>(items: T[], name: string): boolean {
    const target = normalizeName(name);
    return items.some((item) => normalizeName(item.name) === target);
}

export interface LookupPinsState {
    pinnedPokemon: PokemonLookupEntry[];
    pinnedMoves: MoveLookupEntry[];
    pinnedAbilities: AbilityItem[];
    togglePinPokemon: (entry: PokemonLookupEntry) => void;
    removePinPokemon: (name: string) => void;
    clearPinsPokemon: () => void;
    isPinnedPokemon: (name: string) => boolean;
    togglePinMove: (entry: MoveLookupEntry) => void;
    removePinMove: (name: string) => void;
    clearPinsMoves: () => void;
    isPinnedMove: (name: string) => boolean;
    togglePinAbility: (entry: AbilityItem) => void;
    removePinAbility: (name: string) => void;
    clearPinsAbilities: () => void;
    isPinnedAbility: (name: string) => boolean;
}

export function useLookupPins(): LookupPinsState {
    const [pinnedPokemon, setPinnedPokemon] = useState<PokemonLookupEntry[]>(() =>
        loadPinnedFromStorage<PokemonLookupEntry>(STORAGE_KEYS.pokemon)
    );
    const [pinnedMoves, setPinnedMoves] = useState<MoveLookupEntry[]>(() =>
        loadPinnedFromStorage<MoveLookupEntry>(STORAGE_KEYS.moves)
    );
    const [pinnedAbilities, setPinnedAbilities] = useState<AbilityItem[]>(() =>
        loadPinnedFromStorage<AbilityItem>(STORAGE_KEYS.abilities)
    );

    const togglePinPokemon = useCallback((entry: PokemonLookupEntry) => {
        setPinnedPokemon((prev) => {
            const next = toggleNamedItem(prev, entry);
            savePinnedToStorage(STORAGE_KEYS.pokemon, next);
            return next;
        });
    }, []);

    const removePinPokemon = useCallback((name: string) => {
        setPinnedPokemon((prev) => {
            const next = removeNamedItem(prev, name);
            savePinnedToStorage(STORAGE_KEYS.pokemon, next);
            return next;
        });
    }, []);

    const clearPinsPokemon = useCallback(() => {
        setPinnedPokemon([]);
        savePinnedToStorage(STORAGE_KEYS.pokemon, []);
    }, []);

    const isPinnedPokemon = useCallback((name: string) => hasNamedItem(pinnedPokemon, name), [pinnedPokemon]);

    const togglePinMove = useCallback((entry: MoveLookupEntry) => {
        setPinnedMoves((prev) => {
            const next = toggleNamedItem(prev, entry);
            savePinnedToStorage(STORAGE_KEYS.moves, next);
            return next;
        });
    }, []);

    const removePinMove = useCallback((name: string) => {
        setPinnedMoves((prev) => {
            const next = removeNamedItem(prev, name);
            savePinnedToStorage(STORAGE_KEYS.moves, next);
            return next;
        });
    }, []);

    const clearPinsMoves = useCallback(() => {
        setPinnedMoves([]);
        savePinnedToStorage(STORAGE_KEYS.moves, []);
    }, []);

    const isPinnedMove = useCallback((name: string) => hasNamedItem(pinnedMoves, name), [pinnedMoves]);

    const togglePinAbility = useCallback((entry: AbilityItem) => {
        setPinnedAbilities((prev) => {
            const next = toggleNamedItem(prev, entry);
            savePinnedToStorage(STORAGE_KEYS.abilities, next);
            return next;
        });
    }, []);

    const removePinAbility = useCallback((name: string) => {
        setPinnedAbilities((prev) => {
            const next = removeNamedItem(prev, name);
            savePinnedToStorage(STORAGE_KEYS.abilities, next);
            return next;
        });
    }, []);

    const clearPinsAbilities = useCallback(() => {
        setPinnedAbilities([]);
        savePinnedToStorage(STORAGE_KEYS.abilities, []);
    }, []);

    const isPinnedAbility = useCallback((name: string) => hasNamedItem(pinnedAbilities, name), [pinnedAbilities]);

    return {
        pinnedPokemon,
        pinnedMoves,
        pinnedAbilities,
        togglePinPokemon,
        removePinPokemon,
        clearPinsPokemon,
        isPinnedPokemon,
        togglePinMove,
        removePinMove,
        clearPinsMoves,
        isPinnedMove,
        togglePinAbility,
        removePinAbility,
        clearPinsAbilities,
        isPinnedAbility
    };
}
