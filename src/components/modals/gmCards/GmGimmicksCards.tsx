import React from 'react';
import { Flame, Zap, Shield, Gem, Sparkles, Heart, Megaphone, Info } from 'lucide-react';
import {
    BATTLE_BOND_DATA,
    DYNAMAX_GIGAMAX_DATA,
    MAX_MOVES_DATA,
    MEGA_EVOLUTION_DATA,
    TERASTALLIZATION_DATA,
    Z_MOVES_DATA,
    BATTLE_BOND_LEVELS_TABLE,
    MAX_FORMS_TABLE,
    Z_MOVE_RANK_BUDGET_TABLE,
    type GimmickCardData,
    type GimmickRuleSection
} from '@/data/gmScreenData';
import { broadcastInfo } from '@/utils/combat/diceRoller';

interface GmGimmicksCardsProps {
    itemId: string;
}

const GIMMICK_CARDS_BY_ID: Record<string, GimmickCardData> = {
    'gimmick-battle-bond': BATTLE_BOND_DATA,
    'gimmick-dynamax-gigamax': DYNAMAX_GIGAMAX_DATA,
    'gimmick-max-moves': MAX_MOVES_DATA,
    'gimmick-mega-evolution': MEGA_EVOLUTION_DATA,
    'gimmick-terastallization': TERASTALLIZATION_DATA,
    'gimmick-z-moves': Z_MOVES_DATA
};

function getGimmickIcon(itemId: string): React.ReactNode {
    switch (itemId) {
        case 'gimmick-battle-bond':
            return <Heart size={16} color="var(--primary)" />;
        case 'gimmick-dynamax-gigamax':
            return <Flame size={16} color="var(--primary)" />;
        case 'gimmick-max-moves':
            return <Zap size={16} color="var(--primary)" />;
        case 'gimmick-mega-evolution':
            return <Shield size={16} color="var(--primary)" />;
        case 'gimmick-terastallization':
            return <Gem size={16} color="var(--primary)" />;
        case 'gimmick-z-moves':
            return <Sparkles size={16} color="var(--primary)" />;
        default:
            return <Gem size={16} color="var(--primary)" />;
    }
}

export const GmGimmicksCards: React.FC<GmGimmicksCardsProps> = ({ itemId }) => {
    const cardData = GIMMICK_CARDS_BY_ID[itemId];
    if (!cardData) return null;

    const handleBroadcastSection = (section: GimmickRuleSection) => {
        broadcastInfo(
            `GM Screen: ${cardData.title} — ${section.title}`,
            `**${cardData.title}: ${section.title}**\n` + section.rules.map((r) => `• ${r}`).join('\n')
        );
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {cardData.appNote && (
                <div
                    style={{
                        fontSize: '0.82rem',
                        padding: '8px 12px',
                        backgroundColor: 'var(--row-even)',
                        borderRadius: '6px',
                        border: '1px solid var(--primary)',
                        color: 'var(--text-main)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <Info size={15} color="var(--primary)" style={{ flexShrink: 0 }} />
                    <span>{cardData.appNote}</span>
                </div>
            )}

            {itemId === 'gimmick-battle-bond' && (
                <div className="gm-table-wrapper">
                    <table className="gm-table">
                        <thead>
                            <tr>
                                <th>Level</th>
                                <th>Title</th>
                                <th>Min Scores</th>
                                <th>Effect</th>
                            </tr>
                        </thead>
                        <tbody>
                            {BATTLE_BOND_LEVELS_TABLE.map((row) => (
                                <tr key={row.level}>
                                    <td style={{ whiteSpace: 'nowrap' }}>
                                        <strong>{row.level}</strong>
                                    </td>
                                    <td>
                                        <strong>{row.title}</strong>
                                    </td>
                                    <td style={{ whiteSpace: 'nowrap' }}>{row.minScores}</td>
                                    <td>{row.effects}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {itemId === 'gimmick-dynamax-gigamax' && (
                <div className="gm-table-wrapper">
                    <table className="gm-table">
                        <thead>
                            <tr>
                                <th>Form</th>
                                <th>Extra HP</th>
                                <th>Stat Buffs</th>
                                <th>Duration</th>
                            </tr>
                        </thead>
                        <tbody>
                            {MAX_FORMS_TABLE.map((row) => (
                                <tr key={row.form}>
                                    <td>
                                        <strong>{row.form}</strong>
                                    </td>
                                    <td>{row.extraHp}</td>
                                    <td>{row.statBuffs}</td>
                                    <td>{row.duration}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {itemId === 'gimmick-z-moves' && (
                <div className="gm-table-wrapper">
                    <table className="gm-table">
                        <thead>
                            <tr>
                                <th>Pokémon Rank</th>
                                <th>Z-Move Effect Budget</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Z_MOVE_RANK_BUDGET_TABLE.map((row) => (
                                <tr key={row.rank}>
                                    <td>
                                        <strong>{row.rank}</strong>
                                    </td>
                                    <td>{row.effects}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {cardData.sections.map((section) => (
                <div
                    key={section.id}
                    style={{
                        fontSize: '0.85rem',
                        padding: '12px 14px',
                        backgroundColor: 'var(--panel-alt)',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        color: 'var(--text-main)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            flexWrap: 'wrap'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {getGimmickIcon(itemId)}
                            <strong style={{ color: 'var(--primary)', fontSize: '0.95rem' }}>{section.title}</strong>
                            {section.badge && (
                                <span
                                    className="gm-card-badge"
                                    style={{
                                        fontSize: '0.7rem',
                                        padding: '1px 6px',
                                        borderRadius: '4px',
                                        backgroundColor: 'var(--row-even)',
                                        border: '1px solid var(--border)',
                                        color: 'var(--text-sub)'
                                    }}
                                >
                                    {section.badge}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            className="action-button action-button--dark gm-card-item-broadcast-btn"
                            onClick={() => handleBroadcastSection(section)}
                            title={`Broadcast ${cardData.title}: ${section.title}`}
                            aria-label={`Broadcast ${cardData.title} ${section.title}`}
                        >
                            <Megaphone size={12} /> Broadcast
                        </button>
                    </div>

                    <ul style={{ margin: 0, paddingLeft: '20px', lineHeight: '1.5' }}>
                        {section.rules.map((rule, idx) => (
                            <li key={idx} style={{ marginBottom: '6px' }}>
                                {rule}
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
};
