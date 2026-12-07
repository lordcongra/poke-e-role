/**
 * Pokerole GM Screen - Battle Gimmicks Data
 * Covers Dynamax & Gigamax, Max Moves, Mega-Evolution, Terastallization, and Z-Moves.
 */

export interface GimmickRuleSection {
    id: string;
    title: string;
    badge?: string;
    rules: string[];
}

export interface MaxFormStatRow {
    form: string;
    extraHp: string;
    statBuffs: string;
    duration: string;
}

export interface ZMoveRankBudgetRow {
    rank: string;
    effects: string;
}

export interface GimmickCardData {
    id: string;
    title: string;
    badge: string;
    appNote?: string;
    sections: GimmickRuleSection[];
}

export const MAX_FORMS_TABLE: MaxFormStatRow[] = [
    {
        form: 'Dynamax',
        extraHp: '+6 Extra HP',
        statBuffs: 'None',
        duration: '3 Rounds (from Round of transformation)'
    },
    {
        form: 'Gigantamax',
        extraHp: '+12 Extra HP',
        statBuffs: '+2 Strength, Special, Dexterity, Defense, Sp. Defense (buff stacking rules apply)',
        duration: '3 Rounds (from Round of transformation)'
    }
];

export const Z_MOVE_RANK_BUDGET_TABLE: ZMoveRankBudgetRow[] = [
    { rank: 'Rookie', effects: '1 Effect' },
    { rank: 'Standard', effects: '2 Effects' },
    { rank: 'Advanced', effects: '3 Effects' },
    { rank: 'Expert', effects: '4 Effects' },
    { rank: 'Ace', effects: '5 Effects' },
    { rank: 'Master+', effects: '6 Effects' }
];

export const DYNAMAX_GIGAMAX_DATA: GimmickCardData = {
    id: 'gimmick-dynamax-gigamax',
    title: 'Dynamax & Gigantamax',
    badge: '3 Rounds • +Extra HP',
    appNote: 'Supported in this app via the Formshift functions on a Pokémon sheet.',
    sections: [
        {
            id: 'dynamax-setup',
            title: 'Setup & Rules',
            badge: 'Requirements',
            rules: [
                'Trainer must wear a Dynamax Band and own a Dynamax Ball.',
                'Max transformation happens at the beginning of a Round.',
                'Any Pokémon can be Dynamaxed; only certain Pokémon may be Gigantamaxed at Storyteller’s discretion.',
                'Mostly restricted to Stadiums / certain league facilities (wild occurrence at Storyteller’s discretion).',
                'Only 1 Pokémon may be Maxed per Trainer each battle.',
                'All Moves become Max Moves sharing Type & Category with existing Moves (all Support Moves become "Max Guard").'
            ]
        },
        {
            id: 'dynamax-battle',
            title: 'In-Battle',
            badge: 'Combat Rules',
            rules: [
                'Active for 3 Rounds starting from the Round of transformation (fainting or switching out removes effects).',
                'Immune to Flinch, In-Love, weight-based Moves, OHKO Moves (Guillotine, Sheer Cold, Fissure, etc.), Destiny Bond, Switcher Moves, & Ability change/removal.',
                'Other Pokémon cannot transform into a Max Pokémon via Moves or Abilities.',
                'Considered Full-Body Cover for everyone on their side of the field except other Max Pokémon.',
                'When able, all foe Moves target the Max Pokémon until transformation ends.',
                'Cannot Evade or Clash.',
                'Gain Extra HP on top of regular HP (once Extra HP is depleted while transformed, damage hits regular HP): Dynamax = +6 Extra HP; Gigantamax = +12 Extra HP and +2 to Strength, Special, Dexterity, Defense, and Sp. Defense (buff stacking rules apply).',
                'Extra HP and buffs disappear when Max transformation ends.'
            ]
        }
    ]
};

export const MAX_MOVES_DATA: GimmickCardData = {
    id: 'gimmick-max-moves',
    title: 'Max Moves',
    badge: '1 / Round • No Clash',
    sections: [
        {
            id: 'max-moves-rules',
            title: 'Max Move Rules',
            badge: 'Combat Rules',
            rules: [
                'Usable only while under Dynamax or Gigantamax transformation.',
                'Must take a Move of the same Type already in the Pokémon’s Move set as a Base (e.g., Ember or Flamethrower -> Max Flare based on player’s choice).',
                'Category matches the Base Move; all Support Moves become "Max Guard".',
                'Targets all Foes in Range by default, unless another Max Pokémon is on the opposing side (in which case Max Moves only target another Max Pokémon).',
                'If Base Move is an Area Move, it remains an Area Move.',
                'Added Effects of Base Move are replaced by those on the Max Move.',
                'Usable only once per Round.',
                'Cannot be Clashed or used to Clash.',
                'Cannot be copied.'
            ]
        }
    ]
};

export const MEGA_EVOLUTION_DATA: GimmickCardData = {
    id: 'gimmick-mega-evolution',
    title: 'Mega-Evolution',
    badge: 'Key Stone • 1 Will',
    appNote: 'Supported in this app via the Formshift functions on a Pokémon sheet.',
    sections: [
        {
            id: 'mega-setup',
            title: 'Setup & Rules',
            badge: 'Requirements',
            rules: [
                'Pokémon must hold a Mega-Stone in Held Item slot and Trainer must wear a Key Stone (10 Mega charges; recharges fully each day).',
                'Mega-Evolving costs 1 Mega charge; happens during Pokémon’s Turn and does NOT cost an action.',
                'Same Rank as original form, but all Points may be redistributed at Trainer’s convenience.',
                'Can have a different Move-Set than original form.',
                'Only Final Stage Pokémon can Mega-Evolve (save for a few specific exceptions).',
                'At the beginning of a new Round, spend 1 Mega Charge to keep the transformation for another Round (effects don’t end upon being recalled).',
                'Several Pokémon may Mega-Evolve and remain transformed as long as Key Stone has charges.',
                'May lose control if battle bond is not high enough at Storyteller’s discretion.'
            ]
        },
        {
            id: 'mega-battle',
            title: 'In-Battle',
            badge: 'Combat Rules',
            rules: [
                'Costs 1 Will Point.',
                'Mega-Evolved form restores Full HP, all spent Will Points, and heals all Status Ailments/Conditions (original form is unaffected and retains its Damage, spent Will, and Status Ailments/Conditions when transformation ends).',
                'Vitamin effects, Buffs, and Debuffs on Original Form remain on Mega-Evolved Form.',
                'Attributes may be buffed beyond the limit of 10.',
                'Mega-Stones cannot be stolen, switched, destroyed, or removed during battle.',
                'If Mega-Evolved Pokémon faints, it retains its Mega-Evolved state for the rest of the scene; if battle/scene ends while fainted, it returns to original form unconscious regardless of current HP.',
                'Lethal Damage dealt to a Mega-Evolution does not pass to original form after transformation ends.'
            ]
        }
    ]
};

export const TERASTALLIZATION_DATA: GimmickCardData = {
    id: 'gimmick-terastallization',
    title: 'Terastallization',
    badge: 'Tera Orb • 1 Will',
    appNote: 'Supported in this app via the Formshift functions on a Pokémon sheet.',
    sections: [
        {
            id: 'tera-setup',
            title: 'Setup & Rules',
            badge: 'Requirements',
            rules: [
                'Pokémon must hold a Tera Jewel/Shard in Held Item slot and Trainer must own and use a Tera Orb.',
                'Transformation can be triggered at any point during battle.',
                'Type changes to Stellar-Type, allowing selection of affinity to any of the 18 known Energy Types.',
                'Once affinity Type is selected, Tera Pokémon is considered that Type (removing Dual-Type).',
                'Gains access to "Tera Blast" while Terastallized.',
                'Lasts for a whole scene or one battle (effects don’t end after being recalled).',
                'Only 1 Pokémon may be Terastallized per Trainer each battle.',
                'Crown design is decorative/customizable.'
            ]
        },
        {
            id: 'tera-battle',
            title: 'In-Battle',
            badge: 'Combat Rules',
            rules: [
                'Costs 1 Will Point.',
                'Selected affinity Type remains for the rest of the Tera transformation (no mid-battle changes).',
                'Tera Crystals cannot be stolen, switched, destroyed, or removed during battle.',
                'Stellar-Type cannot be copied or changed by Moves or Abilities.',
                'Considered the chosen affinity Type for Weaknesses, Resistances, and S.T.A.B.; keeps adding S.T.A.B. dice to Moves of its original Type(s).',
                'First Move bonus: +5 Extra Damage Dice if affinity Type matches one of original types (on first Move of that Type), or +3 Extra Damage Dice if affinity Type differs from original types (on first Move used).',
                'After that first-Move effect is used, add +2 Damage Dice to all Moves used.',
                'Always receives Super-Effective Damage from other Tera-Pokémon regardless of weaknesses/resistances.'
            ]
        }
    ]
};

export const Z_MOVES_DATA: GimmickCardData = {
    id: 'gimmick-z-moves',
    title: 'Z-Moves',
    badge: 'Z-Ring • 1 / Day',
    sections: [
        {
            id: 'zmoves-setup',
            title: 'Setup & Rules',
            badge: 'Requirements',
            rules: [
                'Pokémon must hold a Z-Crystal in Held Item slot and Trainer must wear a Z-Ring.',
                'Takes one of the user’s Moves as a Base.',
                'Z-Crystals have an Energy Type — Pokémon can only use a Z-Move matching the Z-Crystal’s Type and based on a Move already in its Move set of that Type.',
                'Both Trainer & Pokémon must perform a ritual dance to activate.',
                'Only 1 Z-Crystal resonates with the Trainer’s Z-Ring per battle (even if multiple party Pokémon hold one).',
                'Usable once per day (using again costs 3 Will Points for both Trainer and Pokémon).',
                'Customizable and re-namable.'
            ]
        },
        {
            id: 'zmoves-customizing',
            title: 'Customizing Z-Moves',
            badge: 'Effect Budget',
            rules: [
                'Effect budget by Rank: Rookie (1), Standard (2), Advanced (3), Expert (4), Ace (5), Master+ (6 Effects).',
                'Single Target only (Foe, User, or one Ally — does not cost an Effect).',
                'Attribute Increase/Reduction counts as 1 Effect per Point.',
                'Status Ailments/Conditions are recommended via Chance Dice (e.g., Burn 1 / 3 Chance Dice, Flinch / 3 Chance Dice, Sleep / 3 Chance Dice) rather than direct infliction unless justified at Storyteller’s discretion (p. 452 for Added Effects).'
            ]
        },
        {
            id: 'zmoves-battle',
            title: 'In-Battle',
            badge: 'Combat Rules',
            rules: [
                'Usable only through a Move on its Move set matching the Z-Crystal’s Type.',
                'Z-Crystals cannot be stolen, switched, destroyed, or removed during battle.',
                'Category (Physical, Special, Support) matches Base Move (can be changed via customization for 1 Effect).',
                'Physical/Special Power = Base Move Power + total Happiness + Loyalty on the Pokémon.',
                'Added Effects of Base Move are replaced by those on the Z-Move.',
                'Counts as the use of the Base Move for the Round.',
                'Cannot be Evaded, Clashed, or used to Clash.',
                'Cannot deal Lethal Damage.'
            ]
        }
    ]
};
