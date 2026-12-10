import React from 'react';
import { Swords, Shield, ArrowUp, ArrowRight, Check, Zap, Megaphone, Users } from 'lucide-react';
import { SUCCESSIVE_ACTIONS_GUIDE } from '@/data/gmScreenData';
import { broadcastInfo } from '@/utils/combat/diceRoller';
import './GmSuccessiveActionsCard.css';

interface HitSlot {
    hitNumber: number;
    difficulty: string;
    reactionActor?: string;
    reactionName?: string;
    reactionDetail?: string;
    icon?: 'shield' | 'megaphone' | 'users';
}

const HIT_SLOTS: HitSlot[] = [
    { hitNumber: 1, difficulty: '1 Success' },
    {
        hitNumber: 2,
        difficulty: '2 Successes',
        reactionActor: 'Foe',
        reactionName: 'Evaded',
        reactionDetail: 'e.g. dodges Crit (1/turn)',
        icon: 'shield'
    },
    {
        hitNumber: 3,
        difficulty: '3 Successes',
        reactionActor: 'Ally 1',
        reactionName: 'Follow Me',
        reactionDetail: 'Redirected to Ally 1',
        icon: 'megaphone'
    },
    {
        hitNumber: 4,
        difficulty: '4 Successes',
        reactionActor: 'Ally 2',
        reactionName: 'Cover an Ally',
        reactionDetail: 'Intercepted by Ally 2',
        icon: 'users'
    },
    { hitNumber: 5, difficulty: '5 Successes' }
];

const renderReactionIcon = (icon?: HitSlot['icon']) => {
    switch (icon) {
        case 'shield':
            return <Shield size={11} />;
        case 'megaphone':
            return <Megaphone size={11} />;
        case 'users':
            return <Users size={11} />;
        default:
            return null;
    }
};

export const GmSuccessiveActionsCard: React.FC = () => {
    const handleBroadcast = () => {
        broadcastInfo(SUCCESSIVE_ACTIONS_GUIDE.title, SUCCESSIVE_ACTIONS_GUIDE.discordMarkdown);
    };

    return (
        <div className="gm-sa-card">
            <div className="gm-sa-header">
                <span className="gm-sa-title">
                    <Zap size={15} />
                    {SUCCESSIVE_ACTIONS_GUIDE.title}
                </span>
                <button
                    type="button"
                    className="action-button action-button--dark gm-card-item-broadcast-btn"
                    onClick={handleBroadcast}
                    title="Broadcast Successive Actions visual guide to chat/roll log"
                    aria-label="Broadcast Successive Actions Guide"
                >
                    <Megaphone size={12} /> Broadcast Guide
                </button>
            </div>

            {/* Panel 1: Turn Compression */}
            <div className="gm-sa-panel">
                <div className="gm-sa-panel-header">
                    <span className="gm-sa-panel-title">
                        <Swords size={14} /> 1. Turn Compression &amp; Voluntary Progression
                    </span>
                    <span className="gm-sa-panel-badge">Double 2x &bull; Triple 3x &bull; Successive 5x</span>
                </div>

                <div className="gm-sa-flow-row">
                    <span className="gm-sa-flow-label">Normal Round:</span>
                    <span className="gm-sa-box gm-sa-box--attacker">Player</span>
                    <ArrowRight size={13} color="var(--text-muted)" />
                    <span className="gm-sa-box gm-sa-box--defender">Foe</span>
                    <ArrowRight size={13} color="var(--text-muted)" />
                    <span className="gm-sa-box gm-sa-box--attacker">Player</span>
                    <ArrowRight size={13} color="var(--text-muted)" />
                    <span className="gm-sa-box gm-sa-box--defender">Foe</span>
                </div>

                <div className="gm-sa-turn-container">
                    <span className="gm-sa-turn-container-label">
                        <Zap size={13} /> Single [Player&apos;s Turn] &mdash; Same Target
                    </span>
                    <div className="gm-sa-flow-row">
                        {HIT_SLOTS.map((slot, idx) => (
                            <React.Fragment key={slot.hitNumber}>
                                <span className="gm-sa-box gm-sa-box--attacker">
                                    Hit {slot.hitNumber}
                                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                                        ({slot.difficulty})
                                    </span>
                                </span>
                                {idx < HIT_SLOTS.length - 1 && <ArrowRight size={12} color="var(--text-muted)" />}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                <ul className="gm-sa-notes">
                    <li>
                        <strong>Max 5 Actions/Round:</strong> Double Action (up to 2x), Triple Action (up to 3x), and
                        Successive Actions (up to 5x) compress multiple attacks into one turn.
                    </li>
                    <li>
                        <strong>One-at-a-Time Progression:</strong> Do not declare total hits upfront. Resolve each hit
                        individually, then choose whether to stop or continue.
                    </li>
                    <li>
                        <strong>Difficulty Scaling:</strong> Standard Multiple Action rules apply to each hit (1st: 1,
                        2nd: 2, 3rd: 3, 4th: 4, 5th: 5 successes).
                    </li>
                </ul>
            </div>

            {/* Panel 2: Reactions & Ally Support */}
            <div className="gm-sa-panel">
                <div className="gm-sa-panel-header">
                    <span className="gm-sa-panel-title">
                        <Shield size={14} /> 2. Per-Hit Reactions &amp; Ally Support
                    </span>
                    <span className="gm-sa-panel-badge">Max 1 Reaction per Pok&eacute;mon per Turn</span>
                </div>

                <div className="gm-sa-turn-container">
                    <span className="gm-sa-turn-container-label">
                        <Swords size={13} /> [Player&apos;s Turn] &mdash; Individual Hit Resolution
                    </span>
                    <div className="gm-sa-hits-grid">
                        {HIT_SLOTS.map((slot) => {
                            const hasReaction = Boolean(slot.reactionActor);
                            return (
                                <div key={slot.hitNumber} className="gm-sa-hit-col">
                                    <div
                                        className={`gm-sa-hit-chip ${
                                            hasReaction ? 'gm-sa-hit-chip--intercepted' : 'gm-sa-hit-chip--landed'
                                        }`}
                                    >
                                        <span className="gm-sa-hit-title">Hit {slot.hitNumber}</span>
                                        <span className="gm-sa-hit-sub">{slot.difficulty}</span>
                                    </div>

                                    {hasReaction ? (
                                        <>
                                            <div className="gm-sa-connector" aria-hidden="true">
                                                <ArrowUp size={14} />
                                            </div>
                                            <div className="gm-sa-reaction-box">
                                                <span className="gm-sa-reaction-actor">
                                                    {renderReactionIcon(slot.icon)}
                                                    {slot.reactionActor}
                                                </span>
                                                <span className="gm-sa-reaction-effect">{slot.reactionName}</span>
                                                <span className="gm-sa-reaction-detail">{slot.reactionDetail}</span>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="gm-sa-landed-tag">
                                            <Check size={11} /> Hits Target
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="gm-sa-result-banner">
                    <Check size={14} color="#16a34a" style={{ flexShrink: 0 }} />
                    <span>
                        <strong>Result:</strong> Hit 2 is Evaded by the Foe (max 1 reaction/turn), Hit 3 is redirected
                        by Ally 1 (<em>Follow Me</em>), and Hit 4 is intercepted by Ally 2 (<em>Cover an Ally</em>).{' '}
                        <strong>Hits 1 &amp; 5 still land on the target.</strong>
                    </span>
                </div>
            </div>

            {/* Panel 3: Round Aftermath */}
            <div className="gm-sa-panel">
                <div className="gm-sa-panel-header">
                    <span className="gm-sa-panel-title">
                        <ArrowRight size={14} /> 3. Round Aftermath (0 Actions Left)
                    </span>
                    <span className="gm-sa-panel-badge">No Defense Remaining</span>
                </div>

                <div className="gm-sa-flow-row">
                    <span className="gm-sa-box gm-sa-box--spent">Player: Over / 0 Actions Left</span>
                    <ArrowRight size={13} color="var(--text-muted)" />
                    <span className="gm-sa-box gm-sa-box--defender">
                        <Shield size={12} /> Foe&apos;s Turn &times;5
                    </span>
                </div>

                <ul className="gm-sa-notes">
                    <li>
                        <strong>Exposed for the Round:</strong> After spending all 5 actions in one burst, the Player
                        has <strong>0 Actions Left</strong> and <strong>cannot Evade, Clash, or React</strong> for the
                        rest of the round.
                    </li>
                </ul>
            </div>
        </div>
    );
};
