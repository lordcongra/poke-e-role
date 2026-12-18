import { useEffect, useState } from 'react';
import { Heart, Plus, RotateCcw, X, Check } from 'lucide-react';
import { useCharacterStore } from '@/store/useCharacterStore';
import { NumberSpinner } from '@/components/ui/NumberSpinner';
import { CollapsingSection } from '@/components/ui/CollapsingSection';
import { BATTLE_BOND_DATA } from '@/data/gm/gmGimmicksData';
import { broadcastInfo } from '@/utils/combat/diceRoller';
import { getUserPreference, setUserPreference } from '@/utils/sync/userPreferences';
import {
    BATTLE_BOND_PREF_ONLY_WHEN_UNLOCKED,
    formatBattleBondBroadcast,
    getAllBattleBondEntries,
    getBattleBondSummary,
    groupBattleBondEntriesByTier,
    normalizeBattleBondState,
    type BattleBondEntry,
    type BattleBondState
} from '@/utils/combat/battleBondUtils';
import { BattleBondEntryRow } from './BattleBondEntryRow';
import './BattleBondModal.css';

interface BattleBondModalProps {
    onClose: () => void;
    onOnlyWhenUnlockedChange?: (next: boolean) => void;
}

export function BattleBondModal({ onClose, onOnlyWhenUnlockedChange }: BattleBondModalProps) {
    const rawBondData = useCharacterStore((s) => s.trackers.battleBondData);
    const updateTracker = useCharacterStore((s) => s.updateTracker);
    const happy = useCharacterStore((s) => s.derived.happy);
    const loyal = useCharacterStore((s) => s.derived.loyal);
    const nickname = useCharacterStore((s) => s.identity.nickname);
    const species = useCharacterStore((s) => s.identity.species);

    const bondState = normalizeBattleBondState(rawBondData);
    const entries = getAllBattleBondEntries(bondState);
    const grouped = groupBattleBondEntriesByTier(entries);
    const summary = getBattleBondSummary(happy, loyal, bondState);

    const [onlyWhenUnlocked, setOnlyWhenUnlocked] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    const [newTier, setNewTier] = useState(6);
    const [newTitle, setNewTitle] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newMinHappy, setNewMinHappy] = useState(6);
    const [newMinLoyal, setNewMinLoyal] = useState(6);

    useEffect(() => {
        let active = true;
        getUserPreference<boolean>(BATTLE_BOND_PREF_ONLY_WHEN_UNLOCKED, false).then((val) => {
            if (active) setOnlyWhenUnlocked(Boolean(val));
        });
        return () => {
            active = false;
        };
    }, []);

    const saveBondState = (next: BattleBondState) => {
        updateTracker('battleBondData', normalizeBattleBondState(next));
    };

    const handleToggleUsed = (id: string) => {
        const set = new Set(bondState.usedIds);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        saveBondState({ ...bondState, usedIds: Array.from(set) });
    };

    const handleResetUsed = () => {
        saveBondState({ ...bondState, usedIds: [] });
    };

    const handlePartyCapChange = (nextCap: number | null) => {
        saveBondState({ ...bondState, partyCap: nextCap });
    };

    const handleSaveEdit = (
        entry: BattleBondEntry,
        next: { title: string; description: string; minHappy: number; minLoyal: number }
    ) => {
        if (entry.isCustom) {
            saveBondState({
                ...bondState,
                customEntries: bondState.customEntries.map((ce) => (ce.id === entry.id ? { ...ce, ...next } : ce))
            });
            return;
        }
        saveBondState({
            ...bondState,
            customOverrides: {
                ...bondState.customOverrides,
                [entry.id]: next
            }
        });
    };

    const handleResetOverride = (id: string) => {
        const nextOverrides = { ...bondState.customOverrides };
        delete nextOverrides[id];
        saveBondState({ ...bondState, customOverrides: nextOverrides });
    };

    const handleDeleteCustom = (id: string) => {
        saveBondState({
            ...bondState,
            usedIds: bondState.usedIds.filter((uid) => uid !== id),
            customEntries: bondState.customEntries.filter((ce) => ce.id !== id)
        });
    };

    const handleAddCustom = () => {
        const entry: BattleBondEntry = {
            id: `bb-custom-${crypto.randomUUID()}`,
            tier: Math.max(1, newTier),
            title: newTitle.trim() || `Custom Bond Lv ${Math.max(1, newTier)}`,
            minHappy: Math.max(0, newMinHappy),
            minLoyal: Math.max(0, newMinLoyal),
            description: newDesc.trim(),
            isCustom: true
        };
        saveBondState({
            ...bondState,
            customEntries: [...bondState.customEntries, entry]
        });
        setNewTitle('');
        setNewDesc('');
        setShowAddForm(false);
    };

    const handleBroadcast = (entry: BattleBondEntry) => {
        const charName = nickname || species || 'Pokémon';
        const { title, description } = formatBattleBondBroadcast(charName, entry, bondState.customOverrides);
        void broadcastInfo(title, description);
    };

    const handlePrefToggle = async (checked: boolean) => {
        setOnlyWhenUnlocked(checked);
        onOnlyWhenUnlockedChange?.(checked);
        await setUserPreference(BATTLE_BOND_PREF_ONLY_WHEN_UNLOCKED, checked);
    };

    return (
        <div className="battle-bond-modal__overlay" onClick={onClose}>
            <div className="battle-bond-modal__content" onClick={(e) => e.stopPropagation()}>
                <div className="battle-bond-modal__header">
                    <div className="battle-bond-modal__title-wrap">
                        <Heart size={18} />
                        <h3 className="battle-bond-modal__title text-title-primary">Battle Bond</h3>
                    </div>
                    <button
                        type="button"
                        className="battle-bond-modal__close-btn"
                        onClick={onClose}
                        aria-label="Close Battle Bond modal"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="battle-bond-modal__controls">
                    <div className="battle-bond-modal__cap-group">
                        <span
                            className="text-label"
                            title="Only one Pokémon per party can use the highest Battle Bond level. Other party members are limited to lower levels; ties are chosen before battle."
                        >
                            Party Cap:
                        </span>
                        <button
                            type="button"
                            className={`action-button ${bondState.partyCap === null ? 'action-button--theme' : 'action-button--dark'} battle-bond-entry__icon-btn`}
                            onClick={() => handlePartyCapChange(null)}
                        >
                            None
                        </button>
                        {bondState.partyCap !== null ? (
                            <NumberSpinner
                                value={bondState.partyCap}
                                onChange={(v) => handlePartyCapChange(Math.max(0, v))}
                                min={0}
                                compact
                            />
                        ) : (
                            <button
                                type="button"
                                className="action-button action-button--dark battle-bond-entry__icon-btn"
                                onClick={() => handlePartyCapChange(3)}
                            >
                                Set Cap
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        className="action-button action-button--secondary battle-bond-entry__icon-btn"
                        onClick={handleResetUsed}
                        disabled={bondState.usedIds.length === 0}
                    >
                        <RotateCcw size={13} /> Reset Used Bonds
                    </button>
                </div>

                <div className="battle-bond-modal__pref-row">
                    <label className="battle-bond-modal__pref-label">
                        <input
                            type="checkbox"
                            checked={onlyWhenUnlocked}
                            onChange={(e) => void handlePrefToggle(e.target.checked)}
                        />
                        Only show Battle Bond in Round Tracker when unlocked
                    </label>
                    <div className="battle-bond-modal__stats">
                        <span>Happy {happy}</span>
                        <span>·</span>
                        <span>Loyal {loyal}</span>
                        <span>·</span>
                        <span>
                            Ready {summary.unusedUnlockedCount}/{summary.unlockedCount}
                        </span>
                    </div>
                </div>

                <div className="battle-bond-modal__body">
                    <CollapsingSection
                        title={<span className="text-label">Battle Bond Rules &amp; Usage</span>}
                        defaultCollapsed
                        className="sheet-panel battle-bond-modal__rules"
                    >
                        <ul className="battle-bond-modal__rules-list">
                            {(BATTLE_BOND_DATA.sections[0]?.rules ?? []).map((rule) => (
                                <li key={rule}>{rule}</li>
                            ))}
                        </ul>
                    </CollapsingSection>

                    {grouped.map((group) => (
                        <div key={group.tier} className="battle-bond-modal__tier-group">
                            <div className="battle-bond-modal__tier-header">
                                <span>Level {group.tier}</span>
                                {group.tier > 5 && (
                                    <span className="battle-bond-entry__badge battle-bond-entry__badge--custom">
                                        Homebrew
                                    </span>
                                )}
                            </div>
                            {group.entries.map((entry) => (
                                <BattleBondEntryRow
                                    key={entry.id}
                                    entry={entry}
                                    happy={happy}
                                    loyal={loyal}
                                    partyCap={bondState.partyCap}
                                    isUsed={bondState.usedIds.includes(entry.id)}
                                    overrides={bondState.customOverrides}
                                    onToggleUsed={handleToggleUsed}
                                    onBroadcast={handleBroadcast}
                                    onSaveEdit={handleSaveEdit}
                                    onResetOverride={handleResetOverride}
                                    onDeleteCustom={handleDeleteCustom}
                                />
                            ))}
                        </div>
                    ))}

                    {showAddForm && (
                        <div className="battle-bond-modal__add-form">
                            <div className="battle-bond-entry__editor-row">
                                <span className="text-label">Tier Lv:</span>
                                <NumberSpinner
                                    value={newTier}
                                    onChange={(v) => setNewTier(Math.max(1, v))}
                                    min={1}
                                    compact
                                />
                                <input
                                    type="text"
                                    className="battle-bond-entry__input"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    placeholder="Custom bond name"
                                />
                                <span className="text-label">Happy:</span>
                                <NumberSpinner
                                    value={newMinHappy}
                                    onChange={(v) => setNewMinHappy(Math.max(0, v))}
                                    min={0}
                                    compact
                                />
                                <span className="text-label">Loyal:</span>
                                <NumberSpinner
                                    value={newMinLoyal}
                                    onChange={(v) => setNewMinLoyal(Math.max(0, v))}
                                    min={0}
                                    compact
                                />
                            </div>
                            <textarea
                                className="battle-bond-entry__textarea"
                                value={newDesc}
                                onChange={(e) => setNewDesc(e.target.value)}
                                placeholder="Describe the custom Battle Bond effect or options..."
                            />
                            <div className="battle-bond-entry__editor-row">
                                <button
                                    type="button"
                                    className="action-button action-button--theme battle-bond-entry__icon-btn"
                                    onClick={handleAddCustom}
                                >
                                    <Check size={13} /> Add Entry
                                </button>
                                <button
                                    type="button"
                                    className="action-button action-button--dark battle-bond-entry__icon-btn"
                                    onClick={() => setShowAddForm(false)}
                                >
                                    <X size={13} /> Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="battle-bond-modal__footer">
                    <button
                        type="button"
                        className="action-button action-button--theme battle-bond-entry__icon-btn"
                        onClick={() => setShowAddForm((prev) => !prev)}
                    >
                        <Plus size={14} /> Add Bond
                    </button>
                    <button
                        type="button"
                        className="action-button action-button--dark battle-bond-entry__icon-btn"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
