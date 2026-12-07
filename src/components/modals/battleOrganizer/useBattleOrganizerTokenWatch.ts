import { useCallback, useEffect } from 'react';
import OBR, { type Image, type Item } from '@owlbear-rodeo/sdk';
import { isStandaloneMode, storageAdapter } from '../../../utils/sync/storageAdapter';
import { useCharacterStore } from '../../../store/useCharacterStore';
import {
    extractTokenImage,
    extractCharacterName,
    extractIsNpc,
    calculateBaseInitFromCharacterData,
    formatInitiativeDisplay
} from '../../../utils/combat/initiativeHelpers';
import { assignInitiative } from '../../../utils/combat/diceRoller';
import { getBattleOrganizerSettings } from './battleOrganizerSettingsHelper';
import type { BattleOrganizerState, BattleRoundData } from '../../../types/battleOrganizerTypes';
import {
    parseStatusesFromMetadata,
    parseHealthAndWillFromMetadata,
    parseTokenPrivacyFlags,
    resolveCombatantLiveTokenSync,
    parseCombatantInitiativeHierarchy,
    parseHeldItemsFromMetadata
} from './battleOrganizerUtils';

export interface UseBattleOrganizerTokenWatchProps {
    updateState: (
        updater: (prev: BattleOrganizerState) => BattleOrganizerState,
        immediate?: boolean,
        skipBroadcast?: boolean
    ) => void;
    lastTokenFingerprintsRef: React.MutableRefObject<Map<string, string>>;
    pendingTokenSyncRef: React.MutableRefObject<
        Map<string, { statusText: string; hpCurr?: number; willCurr?: number; until: number }>
    >;
}

export function useBattleOrganizerTokenWatch({
    updateState,
    lastTokenFingerprintsRef,
    pendingTokenSyncRef
}: UseBattleOrganizerTokenWatchProps) {
    // 1. On-Demand & Gentle Token Stats Soft-Sync
    const refreshTokenStats = useCallback(
        async (silent = false): Promise<boolean> => {
            let changesFound = false;
            try {
                const settings = getBattleOrganizerSettings();
                let candidateItems: Array<Item> = [];

                if (OBR.isAvailable && !isStandaloneMode) {
                    const isReady = await OBR.scene.isReady();
                    if (!isReady) return false;
                    candidateItems = await OBR.scene.items.getItems((i) => i.layer === 'CHARACTER');
                } else {
                    const localChars = await storageAdapter.getLocalCharacters();
                    candidateItems = localChars.map((c) => ({
                        id: c.id,
                        name: c.name,
                        layer: 'CHARACTER' as const,
                        metadata: c.metadata
                    })) as unknown as Item[];
                }

                if (candidateItems.length === 0) return false;

                let standaloneInitMap: Map<string, { total: number; baseInit: number; tiebreaker: number }> | null =
                    null;
                if (isStandaloneMode) {
                    try {
                        const raw = localStorage.getItem('pkr_standalone_init_list');
                        if (raw) {
                            const list = JSON.parse(raw);
                            if (Array.isArray(list)) {
                                standaloneInitMap = new Map();
                                for (const entry of list) {
                                    if (entry && entry.id) {
                                        standaloneInitMap.set(String(entry.id), {
                                            total: typeof entry.total === 'number' ? entry.total : 0,
                                            baseInit: typeof entry.baseInit === 'number' ? entry.baseInit : 0,
                                            tiebreaker: typeof entry.tiebreaker === 'number' ? entry.tiebreaker : 0
                                        });
                                    }
                                }
                            }
                        }
                    } catch (e) {
                        console.warn('[BattleOrganizerTokenWatch] Failed to parse pkr_standalone_init_list:', e);
                    }
                }

                updateState(
                    (prev) => {
                        const currentRound = prev.rounds[prev.activeRoundIndex];
                        if (!currentRound) return prev;

                        let hasChanges = false;
                        const newCombatants = currentRound.combatants.map((combatant) => {
                            const resolved = resolveCombatantLiveTokenSync(combatant, candidateItems);
                            const matchingItem = resolved.tokenItem;

                            if (!matchingItem) return combatant;

                            const isReboundToken = Boolean(combatant.tokenId && combatant.tokenId !== matchingItem.id);
                            if (isReboundToken && OBR.isAvailable && !isStandaloneMode) {
                                if (
                                    matchingItem.metadata['pokerole-pmd-extension/initiative'] === undefined &&
                                    combatant.initiative
                                ) {
                                    const { total, baseInit: parsedBase } = parseCombatantInitiativeHierarchy(
                                        combatant.initiative,
                                        combatant.baseInit
                                    );
                                    const effectiveBase = combatant.baseInit ?? parsedBase;
                                    assignInitiative(matchingItem.id, total, effectiveBase).catch(() => {});
                                }
                            }

                            const pending = pendingTokenSyncRef.current.get(matchingItem.id);
                            if (pending) {
                                if (Date.now() < pending.until) {
                                    return combatant;
                                }
                                pendingTokenSyncRef.current.delete(matchingItem.id);
                            }

                            const meta = (matchingItem.metadata['pokerole-extension/stats'] ||
                                matchingItem.metadata['pokerole-pmd-extension/stats'] ||
                                matchingItem.metadata) as Record<string, unknown>;
                            if (!meta) return combatant;

                            let tokenInitDisplay: string | undefined = undefined;
                            let tokenBaseInit: number | undefined = undefined;

                            if (isStandaloneMode) {
                                const standaloneInit = standaloneInitMap?.get(matchingItem.id);
                                if (standaloneInit) {
                                    tokenInitDisplay = formatInitiativeDisplay(
                                        standaloneInit.total,
                                        standaloneInit.baseInit,
                                        standaloneInit.tiebreaker
                                    );
                                    tokenBaseInit = standaloneInit.baseInit;
                                }
                            } else {
                                const initMeta = matchingItem.metadata?.['pokerole-pmd-extension/initiative'] as
                                    | { value?: number; base?: number; tiebreaker?: number }
                                    | undefined;
                                if (initMeta && typeof initMeta.value !== 'number') {
                                    // initiative not set
                                } else if (initMeta && typeof initMeta.value === 'number') {
                                    const integerTotal = Math.floor(initMeta.value);
                                    const itemBase =
                                        typeof initMeta.base === 'number'
                                            ? initMeta.base
                                            : calculateBaseInitFromCharacterData(
                                                  matchingItem.metadata,
                                                  useCharacterStore.getState()
                                              );
                                    const tie = typeof initMeta.tiebreaker === 'number' ? initMeta.tiebreaker : 0;
                                    tokenInitDisplay = formatInitiativeDisplay(integerTotal, itemBase, tie);
                                    tokenBaseInit = itemBase;
                                }
                            }

                            const resolvedName = extractCharacterName(meta, matchingItem.name);
                            const imgItem = matchingItem as Image;
                            const resolvedImg = imgItem.image?.url || extractTokenImage(meta) || combatant.image;
                            const { statusText, isFainted: statusFainted } = parseStatusesFromMetadata(meta);
                            const { hpCurr, hpMax, willCurr, willMax, tempHp, tempWill, activeTransformation } =
                                parseHealthAndWillFromMetadata(meta);
                            const isNPC = extractIsNpc(matchingItem.metadata);

                            const { gmHpBar, gmHpText, gmWillBar, gmWillText } = parseTokenPrivacyFlags(
                                meta,
                                matchingItem.metadata
                            );

                            const stateObj = (meta.state || meta) as Record<string, unknown>;
                            const identityObj = (stateObj?.identity || meta.identity || {}) as Record<string, unknown>;
                            const metaAbility = String(
                                identityObj.ability || meta.ability || matchingItem.metadata?.ability || ''
                            );
                            const metaAbilityActive =
                                meta['ability-active'] !== undefined
                                    ? Boolean(meta['ability-active'])
                                    : matchingItem.metadata?.['ability-active'] !== undefined
                                      ? Boolean(matchingItem.metadata['ability-active'])
                                      : identityObj.abilityActive !== false;
                            const metaSpecies = String(
                                identityObj.species || meta.species || matchingItem.metadata?.species || ''
                            );
                            const metaAbilityBoostLevel =
                                meta['ability-boost-level'] !== undefined
                                    ? Number(meta['ability-boost-level'])
                                    : typeof identityObj.abilityBoostLevel === 'number'
                                      ? identityObj.abilityBoostLevel
                                      : undefined;
                            const metaAbilityBoostActive =
                                meta['ability-boost-active'] !== undefined
                                    ? Boolean(meta['ability-boost-active'])
                                    : typeof identityObj.abilityBoostActive === 'boolean'
                                      ? identityObj.abilityBoostActive
                                      : undefined;
                            const metaAbilityChoiceIndex =
                                meta['ability-choice-index'] !== undefined
                                    ? Number(meta['ability-choice-index'])
                                    : typeof identityObj.abilityChoiceIndex === 'number'
                                      ? identityObj.abilityChoiceIndex
                                      : undefined;

                            const heldItemText = parseHeldItemsFromMetadata(meta);

                            const fingerprint = `${matchingItem.id}|${hpCurr}|${hpMax}|${willCurr}|${willMax}|${tempHp}|${tempWill}|${statusText}|${statusFainted}|${activeTransformation}|${resolvedName}|${resolvedImg}|${isNPC}|${gmHpBar}|${gmHpText}|${gmWillBar}|${gmWillText}|${metaAbility}|${metaAbilityActive}|${metaSpecies}|${tokenInitDisplay ?? ''}|${tokenBaseInit ?? ''}|${metaAbilityBoostLevel ?? ''}|${metaAbilityBoostActive ?? ''}|${metaAbilityChoiceIndex ?? ''}|${heldItemText}`;
                            const lastFingerprint = lastTokenFingerprintsRef.current.get(matchingItem.id);
                            if (
                                !isReboundToken &&
                                lastFingerprint === fingerprint &&
                                combatant.hpCurr === hpCurr &&
                                combatant.hpMax === hpMax &&
                                combatant.willCurr === willCurr &&
                                combatant.willMax === willMax &&
                                combatant.status === statusText &&
                                combatant.name === (resolvedName || combatant.name) &&
                                combatant.activeTransformation === activeTransformation &&
                                combatant.image === (resolvedImg || combatant.image) &&
                                combatant.isNPC === isNPC &&
                                combatant.gmHpBar === gmHpBar &&
                                combatant.gmHpText === gmHpText &&
                                combatant.gmWillBar === gmWillBar &&
                                combatant.gmWillText === gmWillText &&
                                combatant.ability === metaAbility &&
                                combatant.abilityActive === metaAbilityActive &&
                                combatant.species === metaSpecies &&
                                combatant.abilityBoostLevel === metaAbilityBoostLevel &&
                                combatant.abilityBoostActive === metaAbilityBoostActive &&
                                combatant.abilityChoiceIndex === metaAbilityChoiceIndex &&
                                combatant.heldItem === heldItemText &&
                                (tokenInitDisplay === undefined ||
                                    (combatant.initiative === tokenInitDisplay &&
                                        (tokenBaseInit === undefined || combatant.baseInit === tokenBaseInit)))
                            ) {
                                return combatant;
                            }
                            lastTokenFingerprintsRef.current.set(matchingItem.id, fingerprint);

                            let updated = isReboundToken;

                            let nextInitiative = combatant.initiative;
                            let nextBaseInit = combatant.baseInit;
                            if (
                                tokenInitDisplay !== undefined &&
                                (combatant.initiative !== tokenInitDisplay ||
                                    (tokenBaseInit !== undefined && combatant.baseInit !== tokenBaseInit))
                            ) {
                                nextInitiative = tokenInitDisplay;
                                if (tokenBaseInit !== undefined) {
                                    nextBaseInit = tokenBaseInit;
                                }
                                updated = true;
                            }

                            let nextName = combatant.name;
                            if (resolvedName && resolvedName !== combatant.name && resolvedName !== matchingItem.name) {
                                nextName = resolvedName;
                                updated = true;
                            }

                            let nextImage = combatant.image;
                            if (resolvedImg && resolvedImg !== combatant.image) {
                                nextImage = resolvedImg;
                                updated = true;
                            }

                            let nextStatus = combatant.status;
                            if (statusText && statusText !== combatant.status) {
                                nextStatus = statusText;
                                updated = true;
                            }

                            let nextIsFainted = combatant.isFainted;
                            if (statusFainted || (hpCurr <= 0 && hpMax > 0)) {
                                if (!nextIsFainted) {
                                    nextIsFainted = true;
                                    updated = true;
                                }
                            } else if (hpCurr > 0 && !statusFainted && nextIsFainted) {
                                nextIsFainted = false;
                                updated = true;
                            }

                            let nextHpCurr = combatant.hpCurr;
                            let nextHpMax = combatant.hpMax;
                            if (hpCurr !== combatant.hpCurr || hpMax !== combatant.hpMax) {
                                nextHpCurr = hpCurr;
                                nextHpMax = hpMax;
                                updated = true;
                            }

                            let nextWillCurr = combatant.willCurr;
                            let nextWillMax = combatant.willMax;
                            if (willCurr !== combatant.willCurr || willMax !== combatant.willMax) {
                                nextWillCurr = willCurr;
                                nextWillMax = willMax;
                                updated = true;
                            }

                            let nextTrans = combatant.activeTransformation;
                            if (activeTransformation !== combatant.activeTransformation) {
                                nextTrans = activeTransformation;
                                updated = true;
                            }

                            let nextEvade = combatant.evadeUsed;
                            let nextClash = combatant.clashUsed;

                            // Reaction sync (only if autoSyncActions is enabled)
                            if (settings.autoSyncActions) {
                                const evadeUsed = meta['evasions-used'] === true || meta['evasions-used'] === 'true';
                                const clashUsed = meta['clashes-used'] === true || meta['clashes-used'] === 'true';

                                if (combatant.evadeUsed !== evadeUsed || combatant.clashUsed !== clashUsed) {
                                    nextEvade = evadeUsed;
                                    nextClash = clashUsed;
                                    updated = true;
                                }
                            }

                            let nextIsNPC = combatant.isNPC;
                            if (isNPC !== combatant.isNPC) {
                                nextIsNPC = isNPC;
                                updated = true;
                            }

                            let nextGmHpBar = combatant.gmHpBar;
                            let nextGmHpText = combatant.gmHpText;
                            let nextGmWillBar = combatant.gmWillBar;
                            let nextGmWillText = combatant.gmWillText;
                            if (
                                gmHpBar !== combatant.gmHpBar ||
                                gmHpText !== combatant.gmHpText ||
                                gmWillBar !== combatant.gmWillBar ||
                                gmWillText !== combatant.gmWillText
                            ) {
                                nextGmHpBar = gmHpBar;
                                nextGmHpText = gmHpText;
                                nextGmWillBar = gmWillBar;
                                nextGmWillText = gmWillText;
                                updated = true;
                            }

                            let nextAbility = combatant.ability;
                            if (metaAbility && metaAbility !== combatant.ability) {
                                nextAbility = metaAbility;
                                updated = true;
                            }

                            let nextAbilityActive = combatant.abilityActive;
                            if (metaAbilityActive !== combatant.abilityActive) {
                                nextAbilityActive = metaAbilityActive;
                                updated = true;
                            }

                            let nextSpecies = combatant.species;
                            if (metaSpecies && metaSpecies !== combatant.species) {
                                nextSpecies = metaSpecies;
                                updated = true;
                            }

                            let nextAbilityBoostLevel = combatant.abilityBoostLevel;
                            if (
                                metaAbilityBoostLevel !== undefined &&
                                metaAbilityBoostLevel !== combatant.abilityBoostLevel
                            ) {
                                nextAbilityBoostLevel = metaAbilityBoostLevel;
                                updated = true;
                            }

                            let nextAbilityBoostActive = combatant.abilityBoostActive;
                            if (
                                metaAbilityBoostActive !== undefined &&
                                metaAbilityBoostActive !== combatant.abilityBoostActive
                            ) {
                                nextAbilityBoostActive = metaAbilityBoostActive;
                                updated = true;
                            }

                            let nextAbilityChoiceIndex = combatant.abilityChoiceIndex;
                            if (
                                metaAbilityChoiceIndex !== undefined &&
                                metaAbilityChoiceIndex !== combatant.abilityChoiceIndex
                            ) {
                                nextAbilityChoiceIndex = metaAbilityChoiceIndex;
                                updated = true;
                            }

                            let nextHeldItem = combatant.heldItem;
                            if (heldItemText !== combatant.heldItem) {
                                nextHeldItem = heldItemText;
                                updated = true;
                            }

                            if (combatant.isInPc) {
                                updated = true;
                            }

                            if (updated || (!combatant.tokenId && matchingItem.id)) {
                                hasChanges = true;
                                changesFound = true;
                                return {
                                    ...combatant,
                                    isInPc: false,
                                    initiative: nextInitiative,
                                    baseInit: nextBaseInit,
                                    name: nextName,
                                    image: nextImage,
                                    heldItem: nextHeldItem,
                                    status: nextStatus,
                                    isFainted: nextIsFainted,
                                    hpCurr: nextHpCurr,
                                    hpMax: nextHpMax,
                                    willCurr: nextWillCurr,
                                    willMax: nextWillMax,
                                    tempHp,
                                    tempWill,
                                    activeTransformation: nextTrans,
                                    ability: nextAbility,
                                    abilityActive: nextAbilityActive,
                                    abilityBoostLevel: nextAbilityBoostLevel,
                                    abilityBoostActive: nextAbilityBoostActive,
                                    abilityChoiceIndex: nextAbilityChoiceIndex,
                                    species: nextSpecies,
                                    tokenId: matchingItem.id,
                                    entityId: resolved.entityId || combatant.entityId,
                                    evadeUsed: nextEvade,
                                    clashUsed: nextClash,
                                    isNPC: nextIsNPC,
                                    gmHpBar: nextGmHpBar,
                                    gmHpText: nextGmHpText,
                                    gmWillBar: nextGmWillBar,
                                    gmWillText: nextGmWillText
                                };
                            }

                            return combatant;
                        });

                        if (!hasChanges) return prev;

                        const updatedRound: BattleRoundData = {
                            ...currentRound,
                            combatants: newCombatants
                        };
                        return {
                            ...prev,
                            rounds: prev.rounds.map((r, idx) => (idx === prev.activeRoundIndex ? updatedRound : r))
                        };
                    },
                    false,
                    true
                );

                if (!silent && OBR.isAvailable) {
                    if (changesFound) {
                        OBR.notification.show('Combatant stats synchronized with character tokens.', 'SUCCESS');
                    } else {
                        OBR.notification.show('Combatants are already up-to-date with character tokens.', 'INFO');
                    }
                }
            } catch (err) {
                console.warn('[BattleOrganizer] Soft-sync error:', err);
            }
            return changesFound;
        },
        [lastTokenFingerprintsRef, pendingTokenSyncRef, updateState]
    );

    // 2. Real-time Reactive Sync: OBR Scene Tokens, Character Store & Standalone changes
    useEffect(() => {
        let isMounted = true;
        let debounceTimer: ReturnType<typeof setTimeout> | null = null;

        const triggerRefresh = (delay = 120) => {
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                if (isMounted) {
                    refreshTokenStats(true);
                }
            }, delay);
        };

        // Initial sync on mount
        const initialTimer = setTimeout(() => {
            if (isMounted) refreshTokenStats(true);
        }, 300);

        // 1. OBR scene items change listener (when tokens are updated by sheets, other players, or GM)
        let unsubObr: (() => void) | null = null;
        if (OBR.isAvailable && !isStandaloneMode) {
            OBR.onReady(() => {
                if (!isMounted) return;
                try {
                    unsubObr = OBR.scene.items.onChange((items) => {
                        const hasCharChange = items.some((i) => i.layer === 'CHARACTER');
                        if (hasCharChange) {
                            triggerRefresh(150);
                        }
                    });
                } catch (e) {
                    console.warn('[BattleOrganizer] Failed to subscribe to OBR.scene.items.onChange:', e);
                }
            });
        }

        // 2. Standalone / cross-tab events
        const handleLocalChange = () => triggerRefresh(100);
        const handleStorageChange = (e: StorageEvent) => {
            if (
                e.key === null ||
                e.key === 'pkr_standalone_init_list' ||
                e.key === 'pkr_standalone_init_turn' ||
                e.key.startsWith('pkr_char_') ||
                e.key === 'pkr_folders' ||
                e.key.includes('pkr_pc_storage')
            ) {
                triggerRefresh(100);
            }
        };
        window.addEventListener('pkr-local-data-changed', handleLocalChange);
        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('pkr-standalone-init-update', handleLocalChange);

        // 3. In-memory useCharacterStore changes (when user edits a sheet in the same window)
        const unsubStore = useCharacterStore.subscribe((currState, prevState) => {
            const statusChanged = currState.statuses !== prevState.statuses;
            const hpChanged =
                currState.health.hpCurr !== prevState.health.hpCurr ||
                currState.health.hpMax !== prevState.health.hpMax;
            const willChanged =
                currState.will.willCurr !== prevState.will.willCurr ||
                currState.will.willMax !== prevState.will.willMax;
            const evadeChanged = currState.trackers.evade !== prevState.trackers.evade;
            const clashChanged = currState.trackers.clash !== prevState.trackers.clash;
            const gmPrivacyChanged =
                currState.identity.gmHpBar !== prevState.identity.gmHpBar ||
                currState.identity.gmHpText !== prevState.identity.gmHpText ||
                currState.identity.gmWillBar !== prevState.identity.gmWillBar ||
                currState.identity.gmWillText !== prevState.identity.gmWillText;
            const abilityChanged =
                currState.identity.ability !== prevState.identity.ability ||
                currState.identity.abilityActive !== prevState.identity.abilityActive ||
                currState.identity.species !== prevState.identity.species ||
                currState.identity.abilityBoostLevel !== prevState.identity.abilityBoostLevel ||
                currState.identity.abilityBoostActive !== prevState.identity.abilityBoostActive ||
                currState.identity.abilityChoiceIndex !== prevState.identity.abilityChoiceIndex;
            const heldItemChanged =
                currState.inventory !== prevState.inventory ||
                currState.identity.combat !== prevState.identity.combat ||
                currState.identity.social !== prevState.identity.social ||
                currState.identity.hand !== prevState.identity.hand;
            if (
                statusChanged ||
                hpChanged ||
                willChanged ||
                evadeChanged ||
                clashChanged ||
                gmPrivacyChanged ||
                abilityChanged ||
                heldItemChanged
            ) {
                const targetTokenId = currState.tokenId;
                const charName = (currState.identity.nickname || currState.identity.species || '').toLowerCase().trim();
                if (targetTokenId || charName) {
                    if (targetTokenId) {
                        const { statusText } = parseStatusesFromMetadata({
                            'status-list': JSON.stringify(currState.statuses)
                        });
                        pendingTokenSyncRef.current.set(targetTokenId, {
                            statusText,
                            hpCurr: currState.health.hpCurr,
                            willCurr: currState.will.willCurr,
                            until: Date.now() + 2500
                        });
                    }
                    updateState(
                        (prev) => {
                            const currentRound = prev.rounds[prev.activeRoundIndex];
                            if (!currentRound) return prev;

                            const targetCombatant = currentRound.combatants.find((c) => {
                                if (targetTokenId && c.tokenId === targetTokenId) return true;
                                if (currState.identity.entityId && c.entityId === currState.identity.entityId)
                                    return true;
                                if (
                                    !targetTokenId &&
                                    !currState.identity.entityId &&
                                    charName &&
                                    c.name.toLowerCase().trim() === charName
                                )
                                    return true;
                                return false;
                            });
                            if (!targetCombatant) return prev;

                            const { statusText, isFainted } = parseStatusesFromMetadata({
                                'status-list': JSON.stringify(currState.statuses)
                            });

                            let updated = false;
                            let nextStatus = targetCombatant.status;
                            if (statusText !== targetCombatant.status) {
                                nextStatus = statusText;
                                updated = true;
                            }

                            let nextFainted = targetCombatant.isFainted;
                            if (isFainted || (currState.health.hpCurr <= 0 && currState.health.hpMax > 0)) {
                                if (!nextFainted) {
                                    nextFainted = true;
                                    updated = true;
                                }
                            } else if (currState.health.hpCurr > 0 && !isFainted && nextFainted) {
                                nextFainted = false;
                                updated = true;
                            }

                            let nextHpCurr = targetCombatant.hpCurr;
                            let nextHpMax = targetCombatant.hpMax;
                            if (
                                currState.health.hpCurr !== targetCombatant.hpCurr ||
                                currState.health.hpMax !== targetCombatant.hpMax
                            ) {
                                nextHpCurr = currState.health.hpCurr;
                                nextHpMax = currState.health.hpMax;
                                updated = true;
                            }

                            let nextWillCurr = targetCombatant.willCurr;
                            let nextWillMax = targetCombatant.willMax;
                            if (
                                currState.will.willCurr !== targetCombatant.willCurr ||
                                currState.will.willMax !== targetCombatant.willMax
                            ) {
                                nextWillCurr = currState.will.willCurr;
                                nextWillMax = currState.will.willMax;
                                updated = true;
                            }

                            let nextEvade = targetCombatant.evadeUsed;
                            let nextClash = targetCombatant.clashUsed;
                            if (currState.trackers.evade !== targetCombatant.evadeUsed) {
                                nextEvade = currState.trackers.evade;
                                updated = true;
                            }
                            if (currState.trackers.clash !== targetCombatant.clashUsed) {
                                nextClash = currState.trackers.clash;
                                updated = true;
                            }

                            let nextGmHpBar = targetCombatant.gmHpBar;
                            let nextGmHpText = targetCombatant.gmHpText;
                            let nextGmWillBar = targetCombatant.gmWillBar;
                            let nextGmWillText = targetCombatant.gmWillText;
                            if (
                                currState.identity.gmHpBar !== targetCombatant.gmHpBar ||
                                currState.identity.gmHpText !== targetCombatant.gmHpText ||
                                currState.identity.gmWillBar !== targetCombatant.gmWillBar ||
                                currState.identity.gmWillText !== targetCombatant.gmWillText
                            ) {
                                nextGmHpBar = currState.identity.gmHpBar;
                                nextGmHpText = currState.identity.gmHpText;
                                nextGmWillBar = currState.identity.gmWillBar;
                                nextGmWillText = currState.identity.gmWillText;
                                updated = true;
                            }

                            let nextAbility = targetCombatant.ability;
                            let nextAbilityActive = targetCombatant.abilityActive;
                            let nextSpecies = targetCombatant.species;
                            let nextAbilityBoostLevel = targetCombatant.abilityBoostLevel;
                            let nextAbilityBoostActive = targetCombatant.abilityBoostActive;
                            let nextAbilityChoiceIndex = targetCombatant.abilityChoiceIndex;
                            if (currState.identity.ability !== targetCombatant.ability) {
                                nextAbility = currState.identity.ability;
                                updated = true;
                            }
                            if (currState.identity.abilityActive !== targetCombatant.abilityActive) {
                                nextAbilityActive = currState.identity.abilityActive;
                                updated = true;
                            }
                            if (currState.identity.species !== targetCombatant.species) {
                                nextSpecies = currState.identity.species;
                                updated = true;
                            }
                            if (currState.identity.abilityBoostLevel !== targetCombatant.abilityBoostLevel) {
                                nextAbilityBoostLevel = currState.identity.abilityBoostLevel;
                                updated = true;
                            }
                            if (currState.identity.abilityBoostActive !== targetCombatant.abilityBoostActive) {
                                nextAbilityBoostActive = currState.identity.abilityBoostActive;
                                updated = true;
                            }
                            if (currState.identity.abilityChoiceIndex !== targetCombatant.abilityChoiceIndex) {
                                nextAbilityChoiceIndex = currState.identity.abilityChoiceIndex;
                                updated = true;
                            }

                            let nextHeldItem = targetCombatant.heldItem;
                            if (heldItemChanged) {
                                const heldText = parseHeldItemsFromMetadata({
                                    combat: currState.identity.combat,
                                    social: currState.identity.social,
                                    hand: currState.identity.hand,
                                    'inv-data': JSON.stringify(currState.inventory)
                                });
                                if (heldText !== targetCombatant.heldItem) {
                                    nextHeldItem = heldText;
                                    updated = true;
                                }
                            }

                            if (!updated) return prev;

                            const newCombatants = currentRound.combatants.map((c) =>
                                c.id === targetCombatant.id
                                    ? {
                                          ...c,
                                          status: nextStatus,
                                          isFainted: nextFainted,
                                          hpCurr: nextHpCurr,
                                          hpMax: nextHpMax,
                                          willCurr: nextWillCurr,
                                          willMax: nextWillMax,
                                          heldItem: nextHeldItem,
                                          evadeUsed: nextEvade,
                                          clashUsed: nextClash,
                                          ability: nextAbility,
                                          abilityActive: nextAbilityActive,
                                          abilityBoostLevel: nextAbilityBoostLevel,
                                          abilityBoostActive: nextAbilityBoostActive,
                                          abilityChoiceIndex: nextAbilityChoiceIndex,
                                          species: nextSpecies,
                                          gmHpBar: nextGmHpBar,
                                          gmHpText: nextGmHpText,
                                          gmWillBar: nextGmWillBar,
                                          gmWillText: nextGmWillText
                                      }
                                    : c
                            );

                            const updatedRound: BattleRoundData = {
                                ...currentRound,
                                combatants: newCombatants
                            };
                            return {
                                ...prev,
                                rounds: prev.rounds.map((r, idx) => (idx === prev.activeRoundIndex ? updatedRound : r))
                            };
                        },
                        false,
                        true
                    );
                }
            }
        });

        // Periodic gentle fallback heartbeat (every 15s when tab is active)
        const intervalId = setInterval(() => {
            if (typeof document !== 'undefined' && !document.hidden) {
                refreshTokenStats(true);
            }
        }, 15000);

        return () => {
            isMounted = false;
            clearTimeout(initialTimer);
            if (debounceTimer) clearTimeout(debounceTimer);
            clearInterval(intervalId);
            if (unsubObr) unsubObr();
            window.removeEventListener('pkr-local-data-changed', handleLocalChange);
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('pkr-standalone-init-update', handleLocalChange);
            unsubStore();
        };
    }, [refreshTokenStats, updateState, pendingTokenSyncRef]);

    return {
        refreshTokenStats
    };
}
