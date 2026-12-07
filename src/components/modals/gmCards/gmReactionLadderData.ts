export interface ReactionLadderTier {
    tier: string;
    speed: number;
    moves: string[];
}

export const REACTIONS_LADDER: ReactionLadderTier[] = [
    { tier: '↑6', speed: 6, moves: ['Evasion', 'Clash', 'Snatch', 'Sucker Punch'] },
    { tier: '↑5', speed: 5, moves: ['Protect', 'Endure', 'Helping Hand'] },
    { tier: '↑4', speed: 4, moves: ["King's Shield", 'Obstruct', 'Baneful Bunker'] },
    { tier: '↑3', speed: 3, moves: ['Encore', 'Spotlight', 'Wide Guard'] },
    { tier: '↑2', speed: 2, moves: ['Extreme Speed', 'Rage Powder', 'Zippy Zap'] },
    { tier: '↑1', speed: 1, moves: ['Quick Attack', 'Water Shuriken', 'Mach Punch'] }
];

export const LATE_REACTIONS_LADDER: ReactionLadderTier[] = [
    { tier: '↓1', speed: 1, moves: ['Circle Throw', 'Vital Throw', 'Feint'] },
    { tier: '↓2', speed: 2, moves: ['Dragon Tail'] },
    { tier: '↓3', speed: 3, moves: ['Shell Trap'] },
    { tier: '↓4', speed: 4, moves: ['Avalanche'] },
    { tier: '↓5', speed: 5, moves: ['Counter', 'Mirror Coat', 'Metal Burst'] },
    { tier: '↓6', speed: 6, moves: ['Roar', 'Whirlwind'] }
];

export const REACTION_LADDER_DISCORD_MARKDOWN = `## ⚡ **Reaction & Late Reaction Priority Ladder**
> *Official Poke-role combat timing ladder for interrupting maneuvers and delayed counter-attacks.*

### ↑ **Reactions (Resolve BEFORE Action — Higher Numbers Resolve FIRST)**
• **↑6**: Evasion, Clash, Snatch, Sucker Punch
• **↑5**: Protect, Endure, Helping Hand
• **↑4**: King's Shield, Obstruct, Baneful Bunker
• **↑3**: Encore, Spotlight, Wide Guard
• **↑2**: Extreme Speed, Rage Powder, Zippy Zap
• **↑1**: Quick Attack, Water Shuriken, Mach Punch
*Turn Flow: [Main Action Declared] ➔ [Reaction Declared] ➔ [Reaction Resolves] ➔ [Main Action Resolves]*

### ↓ **Late Reactions (Resolve AFTER Action — Lower Numbers Resolve FIRST, Higher Numbers Resolve LATER)**
• **↓1**: Circle Throw, Vital Throw, Feint
• **↓2**: Dragon Tail
• **↓3**: Shell Trap
• **↓4**: Avalanche
• **↓5**: Counter, Mirror Coat, Metal Burst
• **↓6**: Roar, Whirlwind
*Turn Flow: [Main Action Declared] ➔ [Main Action Resolves] ➔ [Late Reaction Declared] ➔ [Late Reaction Resolves]*`;
