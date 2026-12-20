import { useState } from 'react';
import { Pencil, Megaphone, Trash2, RotateCcw, Check, X } from 'lucide-react';
import { NumberSpinner } from '@/components/ui/NumberSpinner';
import {
    getEffectiveEntryValues,
    isBattleBondUnlocked,
    isBattleBondPartyCapped,
    type BattleBondEntry,
    type BattleBondOverride
} from '@/utils/combat/battleBondUtils';

interface BattleBondEntryRowProps {
    entry: BattleBondEntry;
    happy: number;
    loyal: number;
    partyCap: number | null;
    isUsed: boolean;
    overrides: Record<string, BattleBondOverride>;
    onToggleUsed: (id: string) => void;
    onBroadcast: (entry: BattleBondEntry) => void;
    onSaveEdit: (
        entry: BattleBondEntry,
        next: { title: string; description: string; minHappy: number; minLoyal: number }
    ) => void;
    onResetOverride: (id: string) => void;
    onDeleteCustom: (id: string) => void;
}

export function BattleBondEntryRow({
    entry,
    happy,
    loyal,
    partyCap,
    isUsed,
    overrides,
    onToggleUsed,
    onBroadcast,
    onSaveEdit,
    onResetOverride,
    onDeleteCustom
}: BattleBondEntryRowProps) {
    const eff = getEffectiveEntryValues(entry, overrides);
    const unlocked = isBattleBondUnlocked(entry, happy, loyal, overrides);
    const capped = isBattleBondPartyCapped(entry, partyCap);

    const [editing, setEditing] = useState(false);
    const [draftTitle, setDraftTitle] = useState(eff.title);
    const [draftDesc, setDraftDesc] = useState(eff.description);
    const [draftHappy, setDraftHappy] = useState(eff.minHappy);
    const [draftLoyal, setDraftLoyal] = useState(eff.minLoyal);

    const openEditor = () => {
        setDraftTitle(eff.title);
        setDraftDesc(eff.description);
        setDraftHappy(eff.minHappy);
        setDraftLoyal(eff.minLoyal);
        setEditing(true);
    };

    const handleSave = () => {
        onSaveEdit(entry, {
            title: draftTitle.trim() || entry.title,
            description: draftDesc.trim(),
            minHappy: Math.max(0, draftHappy),
            minLoyal: Math.max(0, draftLoyal)
        });
        setEditing(false);
    };

    const rowClasses = [
        'battle-bond-entry',
        unlocked ? 'battle-bond-entry--unlocked' : 'battle-bond-entry--locked',
        capped ? 'battle-bond-entry--capped' : '',
        isUsed ? 'battle-bond-entry--used' : ''
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div className={rowClasses}>
            <div className="battle-bond-entry__top">
                <div className="battle-bond-entry__info">
                    <div className="battle-bond-entry__title-row">
                        <span className="battle-bond-entry__title">{eff.title}</span>
                        {unlocked ? (
                            <span className="battle-bond-entry__badge battle-bond-entry__badge--unlocked">
                                Unlocked
                            </span>
                        ) : (
                            <span className="battle-bond-entry__badge">Locked</span>
                        )}
                        {capped && (
                            <span
                                className="battle-bond-entry__badge battle-bond-entry__badge--capped"
                                title="Above current Party Cap (soft dim — still usable if GM allows)"
                            >
                                Party Cap
                            </span>
                        )}
                        {entry.isCustom && (
                            <span className="battle-bond-entry__badge battle-bond-entry__badge--custom">Custom</span>
                        )}
                        {!entry.isCustom && eff.hasOverride && (
                            <span className="battle-bond-entry__badge battle-bond-entry__badge--custom">Edited</span>
                        )}
                    </div>
                    <span className="battle-bond-entry__reqs">
                        Req: Happy {eff.minHappy} / Loyal {eff.minLoyal}
                    </span>
                </div>

                <div className="battle-bond-entry__actions">
                    <label
                        className="battle-bond-entry__used-label"
                        title="Each level can only be used once per battle across your party. One Pokémon may use multiple different levels, consuming them for the party (tracked per sheet; resets manually or on Rest)."
                    >
                        <input type="checkbox" checked={isUsed} onChange={() => onToggleUsed(entry.id)} />
                        Used
                    </label>
                    <button
                        type="button"
                        className="action-button action-button--secondary battle-bond-entry__icon-btn"
                        onClick={() => onBroadcast(entry)}
                        title="Broadcast to roll log"
                        aria-label={`Broadcast ${eff.title}`}
                    >
                        <Megaphone size={13} />
                    </button>
                    <button
                        type="button"
                        className="action-button action-button--dark battle-bond-entry__icon-btn"
                        onClick={() => (editing ? setEditing(false) : openEditor())}
                        title="Edit entry"
                        aria-label={`Edit ${eff.title}`}
                    >
                        <Pencil size={13} />
                    </button>
                    {!entry.isCustom && eff.hasOverride && (
                        <button
                            type="button"
                            className="action-button action-button--dark battle-bond-entry__icon-btn"
                            onClick={() => onResetOverride(entry.id)}
                            title="Reset to official text"
                            aria-label={`Reset ${eff.title} to official`}
                        >
                            <RotateCcw size={13} />
                        </button>
                    )}
                    {entry.isCustom && (
                        <button
                            type="button"
                            className="action-button action-button--red battle-bond-entry__icon-btn"
                            onClick={() => onDeleteCustom(entry.id)}
                            title="Delete custom bond"
                            aria-label={`Delete ${eff.title}`}
                        >
                            <Trash2 size={13} />
                        </button>
                    )}
                </div>
            </div>

            {!editing && <p className="battle-bond-entry__desc">{eff.description || 'No description.'}</p>}

            {editing && (
                <div className="battle-bond-entry__editor">
                    <div className="battle-bond-entry__editor-row">
                        <input
                            type="text"
                            className="battle-bond-entry__input"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            placeholder="Bond title"
                        />
                        <span className="text-label">Happy:</span>
                        <NumberSpinner value={draftHappy} onChange={setDraftHappy} min={0} compact />
                        <span className="text-label">Loyal:</span>
                        <NumberSpinner value={draftLoyal} onChange={setDraftLoyal} min={0} compact />
                    </div>
                    <textarea
                        className="battle-bond-entry__textarea"
                        value={draftDesc}
                        onChange={(e) => setDraftDesc(e.target.value)}
                        placeholder="Bond effect / options description"
                    />
                    <div className="battle-bond-entry__editor-row">
                        <button
                            type="button"
                            className="action-button action-button--theme battle-bond-entry__icon-btn"
                            onClick={handleSave}
                        >
                            <Check size={13} /> Save
                        </button>
                        <button
                            type="button"
                            className="action-button action-button--dark battle-bond-entry__icon-btn"
                            onClick={() => setEditing(false)}
                        >
                            <X size={13} /> Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
