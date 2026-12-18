import type { StateCreator } from 'zustand';
import type { CharacterState, TrackerSlice } from '../storeTypes';
import { saveToOwlbear } from '../../utils/sync/obr';
import { parseCombatTags, getAbilityText, calculateMaxHp, calculateMaxWill } from '../../utils/combat/combatUtils';
import { CombatStat } from '../../types/enums';
import { createEmptyBattleBondState, normalizeBattleBondState } from '@/utils/combat/battleBondUtils';

export const createTrackerSlice: StateCreator<CharacterState, [['zustand/devtools', never]], [], TrackerSlice> = (
    set
) => ({
    statuses: [{ id: crypto.randomUUID(), name: 'Healthy', customName: '', rounds: 0 }],
    effects: [],
    trackers: {
        actions: 0,
        evade: false,
        clash: false,
        chances: 0,
        fate: 0,
        globalAcc: 0,
        globalDmg: 0,
        globalSucc: 0,
        globalChance: 0,
        ignoredPain: 0,
        firstHitAcc: false,
        firstHitDmg: false,
        megaCharges: 10,
        bankedAccDice: {},
        boostLevels: {},
        activeCombatBoost: null,
        battleBondData: createEmptyBattleBondState()
    },

    addStatus: () =>
        set((state) => {
            const newStatuses = [
                ...state.statuses,
                { id: crypto.randomUUID(), name: 'Healthy', customName: '', rounds: 0 }
            ];
            try {
                saveToOwlbear({ 'status-list': JSON.stringify(newStatuses) });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save new status to Owlbear.', e);
            }
            return { statuses: newStatuses };
        }),
    updateStatus: (id, field, value) =>
        set((state) => {
            const newStatuses = state.statuses.map((s) => (s.id === id ? { ...s, [field]: value } : s));
            try {
                saveToOwlbear({ 'status-list': JSON.stringify(newStatuses) });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save updated status to Owlbear.', e);
            }
            return { statuses: newStatuses };
        }),
    removeStatus: (id) =>
        set((state) => {
            const newStatuses = state.statuses.filter((s) => s.id !== id);
            if (newStatuses.length === 0)
                newStatuses.push({ id: crypto.randomUUID(), name: 'Healthy', customName: '', rounds: 0 });
            try {
                saveToOwlbear({ 'status-list': JSON.stringify(newStatuses) });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save removed status to Owlbear.', e);
            }
            return { statuses: newStatuses };
        }),

    addEffect: () =>
        set((state) => {
            const newEffects = [...state.effects, { id: crypto.randomUUID(), name: '', rounds: 0 }];
            try {
                saveToOwlbear({ 'effects-data': JSON.stringify(newEffects) });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save new effect to Owlbear.', e);
            }
            return { effects: newEffects };
        }),
    updateEffect: (id, field, value) =>
        set((state) => {
            const newEffects = state.effects.map((e) => (e.id === id ? { ...e, [field]: value } : e));
            try {
                saveToOwlbear({ 'effects-data': JSON.stringify(newEffects) });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save updated effect to Owlbear.', e);
            }
            return { effects: newEffects };
        }),
    removeEffect: (id) =>
        set((state) => {
            const newEffects = state.effects.filter((e) => e.id !== id);
            try {
                saveToOwlbear({ 'effects-data': JSON.stringify(newEffects) });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save removed effect to Owlbear.', e);
            }
            return { effects: newEffects };
        }),

    updateTracker: (field, value) =>
        set((state) => {
            const newTrackers = { ...state.trackers, [field]: value };

            let obrKey = String(field);
            if (field === 'actions') obrKey = 'actions-used';
            else if (field === 'evade') obrKey = 'evasions-used';
            else if (field === 'clash') obrKey = 'clashes-used';
            else if (field === 'chances') obrKey = 'chances-used';
            else if (field === 'fate') obrKey = 'fate-used';
            else if (field === 'globalAcc') obrKey = 'global-acc-mod';
            else if (field === 'globalDmg') obrKey = 'global-dmg-mod';
            else if (field === 'globalSucc') obrKey = 'global-succ-mod';
            else if (field === 'globalChance') obrKey = 'global-chance-mod';
            else if (field === 'ignoredPain') obrKey = 'ignored-pain-mod';
            else if (field === 'firstHitAcc') obrKey = 'first-hit-acc-active';
            else if (field === 'firstHitDmg') obrKey = 'first-hit-dmg-active';
            else if (field === 'megaCharges') obrKey = 'mega-charges';
            else if (field === 'bankedAccDice') obrKey = 'banked-acc-dice';
            else if (field === 'boostLevels') obrKey = 'boost-levels';
            else if (field === 'activeCombatBoost') obrKey = 'active-combat-boost';
            else if (field === 'battleBondData') obrKey = 'battle-bond-data';

            try {
                if (field === 'bankedAccDice' || field === 'boostLevels') {
                    saveToOwlbear({ [obrKey]: JSON.stringify(value) });
                } else if (field === 'battleBondData') {
                    saveToOwlbear({ [obrKey]: JSON.stringify(normalizeBattleBondState(value)) });
                } else if (field === 'activeCombatBoost') {
                    saveToOwlbear({ [obrKey]: value ? JSON.stringify(value) : '' });
                } else {
                    saveToOwlbear({ [obrKey]: value });
                }
            } catch (e) {
                console.warn(`[TrackerSlice] Failed to save tracker update (${field}) to Owlbear.`, e);
            }
            return { trackers: newTrackers };
        }),

    incrementAction: () =>
        set((state) => {
            if (state.trackers.actions >= 5) return state;
            const newActions = state.trackers.actions + 1;
            try {
                saveToOwlbear({ 'actions-used': newActions });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save incremented action to Owlbear.', e);
            }
            return { trackers: { ...state.trackers, actions: newActions } };
        }),

    resetRound: (skipAutoMods = false) =>
        set((state) => {
            const abilityText = getAbilityText(state.identity.ability, state.roomCustomAbilities);
            const invMods = parseCombatTags(
                state.inventory,
                state.extraCategories,
                undefined,
                abilityText,
                state.passives
            );

            const newHealth = { ...state.health };
            const newWill = { ...state.will };

            if (!skipAutoMods) {
                if (invMods.roundDamage > 0) {
                    let remaining = invMods.roundDamage;
                    if (newHealth.temporaryHitPoints > 0) {
                        const deduct = Math.min(newHealth.temporaryHitPoints, remaining);
                        newHealth.temporaryHitPoints -= deduct;
                        remaining -= deduct;
                    }
                    if (remaining > 0) {
                        newHealth.hpCurr = Math.max(0, newHealth.hpCurr - remaining);
                    }
                }
                if (invMods.roundHeal > 0 && newHealth.hpCurr > 0) {
                    newHealth.hpCurr = Math.min(newHealth.hpMax, newHealth.hpCurr + invMods.roundHeal);
                }

                if (invMods.roundWillDamage > 0) {
                    let remaining = invMods.roundWillDamage;
                    if (newWill.temporaryWill > 0) {
                        const deduct = Math.min(newWill.temporaryWill, remaining);
                        newWill.temporaryWill -= deduct;
                        remaining -= deduct;
                    }
                    if (remaining > 0) {
                        newWill.willCurr = Math.max(0, newWill.willCurr - remaining);
                    }
                }
                if (invMods.roundWillRestore > 0) {
                    newWill.willCurr = Math.min(newWill.willMax, newWill.willCurr + invMods.roundWillRestore);
                }
            }

            const startingActions = Math.min(5, invMods.loseAction);

            const newEffects = state.effects
                .map((e) => ({ ...e, rounds: Math.max(0, e.rounds - 1) }))
                .filter((e) => e.rounds > 0);
            const newMoves = state.moves.map((m) => ({ ...m, active: false }));

            try {
                saveToOwlbear({
                    'actions-used': startingActions,
                    'evasions-used': false,
                    'clashes-used': false,
                    'chances-used': 0,
                    'fate-used': 0,
                    'hp-curr': newHealth.hpCurr,
                    'temporary-hit-points': newHealth.temporaryHitPoints,
                    'will-curr': newWill.willCurr,
                    'temporary-will': newWill.temporaryWill,
                    'effects-data': JSON.stringify(newEffects),
                    'moves-data': JSON.stringify(newMoves),
                    'banked-acc-dice': '{}',
                    'active-combat-boost': ''
                });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save reset round state to Owlbear.', e);
            }

            return {
                health: newHealth,
                will: newWill,
                trackers: {
                    ...state.trackers,
                    actions: startingActions,
                    evade: false,
                    clash: false,
                    chances: 0,
                    fate: 0,
                    bankedAccDice: {},
                    activeCombatBoost: null
                },
                effects: newEffects,
                moves: newMoves
            };
        }),
    longRest: (resetBuffs = false) =>
        set((state) => {
            const newStatuses = state.statuses.filter((s) => s.name === 'Healthy');
            if (newStatuses.length === 0)
                newStatuses.push({ id: crypto.randomUUID(), name: 'Healthy', customName: '', rounds: 0 });

            const newMoves = state.moves.map((m) => {
                const base = m.mimicBackup ? { ...m.mimicBackup } : { ...m };
                return { ...base, active: false };
            });

            let targetHpMax = state.health.hpMax;
            let targetWillMax = state.will.willMax;
            let newStats = state.stats;
            let newDerived = state.derived;

            const currentBattleBond = normalizeBattleBondState(state.trackers.battleBondData);
            const resetBattleBond = {
                ...currentBattleBond,
                usedIds: []
            };

            const updatesToSave: Record<string, unknown> = {
                'hp-curr': targetHpMax,
                'temporary-hit-points': 0,
                'temporary-hit-points-max': 0,
                'will-curr': targetWillMax,
                'temporary-will': 0,
                'temporary-will-max': 0,
                'actions-used': 0,
                'evasions-used': false,
                'clashes-used': false,
                'chances-used': 0,
                'fate-used': 0,
                'ignored-pain-mod': 0,
                'first-hit-acc-active': false,
                'first-hit-dmg-active': false,
                'mega-charges': 10,
                'banked-acc-dice': '{}',
                'boost-levels': '{}',
                'active-combat-boost': '',
                'battle-bond-data': JSON.stringify(resetBattleBond),
                'ability-boost-active': false,
                'ability-boost-level': 0,
                'ability-target-ids': '',
                'effects-data': '[]',
                'moves-data': JSON.stringify(newMoves),
                'status-list': JSON.stringify(newStatuses)
            };

            if (resetBuffs) {
                newStats = { ...state.stats };
                const combatStats = [CombatStat.STR, CombatStat.DEX, CombatStat.VIT, CombatStat.SPE, CombatStat.INS];
                combatStats.forEach((stat) => {
                    if (newStats[stat]) {
                        newStats[stat] = {
                            ...newStats[stat],
                            buff: 0,
                            debuff: 0
                        };
                    }
                    updatesToSave[`${stat}-buff`] = 0;
                    updatesToSave[`${stat}-debuff`] = 0;
                });

                newDerived = {
                    ...state.derived,
                    defBuff: 0,
                    defDebuff: 0,
                    sdefBuff: 0,
                    sdefDebuff: 0
                };
                updatesToSave['def-buff'] = 0;
                updatesToSave['def-debuff'] = 0;
                updatesToSave['spd-buff'] = 0;
                updatesToSave['spd-debuff'] = 0;

                const abilityText = getAbilityText(state.identity.ability, state.roomCustomAbilities);
                const invMods = parseCombatTags(
                    state.inventory,
                    state.extraCategories,
                    undefined,
                    abilityText,
                    state.passives
                );
                const fakeState = {
                    ...state,
                    stats: newStats,
                    derived: newDerived
                } as CharacterState;

                targetHpMax = calculateMaxHp(fakeState, invMods);
                targetWillMax = calculateMaxWill(fakeState, invMods);

                updatesToSave['hp-curr'] = targetHpMax;
                updatesToSave['hp-max-display'] = targetHpMax;
                updatesToSave['will-curr'] = targetWillMax;
                updatesToSave['will-max-display'] = targetWillMax;
            }

            try {
                saveToOwlbear(updatesToSave);
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save long rest state to Owlbear.', e);
            }

            return {
                health: {
                    ...state.health,
                    hpCurr: targetHpMax,
                    hpMax: targetHpMax,
                    temporaryHitPoints: 0,
                    temporaryHitPointsMax: 0
                },
                will: {
                    ...state.will,
                    willCurr: targetWillMax,
                    willMax: targetWillMax,
                    temporaryWill: 0,
                    temporaryWillMax: 0
                },
                trackers: {
                    ...state.trackers,
                    actions: 0,
                    evade: false,
                    clash: false,
                    chances: 0,
                    fate: 0,
                    ignoredPain: 0,
                    firstHitAcc: false,
                    firstHitDmg: false,
                    megaCharges: 10,
                    bankedAccDice: {},
                    boostLevels: {},
                    activeCombatBoost: null,
                    battleBondData: resetBattleBond
                },
                effects: [],
                moves: newMoves,
                statuses: newStatuses,
                identity: {
                    ...state.identity,
                    abilityBoostActive: false,
                    abilityBoostLevel: 0,
                    abilityChoiceIndex: 0,
                    abilityTargetIds: []
                },
                ...(resetBuffs ? { stats: newStats, derived: newDerived } : {})
            };
        }),

    activeBattlefield: null,
    setActiveBattlefield: (battlefield) => set({ activeBattlefield: battlefield }),

    setActiveCombatBoost: (boost) =>
        set((state) => {
            try {
                saveToOwlbear({ 'active-combat-boost': boost ? JSON.stringify(boost) : '' });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to save active combat boost to Owlbear.', e);
            }
            return {
                trackers: {
                    ...state.trackers,
                    activeCombatBoost: boost
                }
            };
        }),

    clearActiveCombatBoost: () =>
        set((state) => {
            try {
                saveToOwlbear({ 'active-combat-boost': '' });
            } catch (e) {
                console.warn('[TrackerSlice] Failed to clear active combat boost from Owlbear.', e);
            }
            return {
                trackers: {
                    ...state.trackers,
                    activeCombatBoost: null
                }
            };
        })
});
