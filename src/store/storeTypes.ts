import type { StateCreator } from 'zustand';
import type { CombatStat, SocialStat, Skill } from '../types/enums';
import type { PcSlice } from '../types/pcStorageTypes';
import type { BattlefieldData } from '../types/battleOrganizerTypes';
import type {
    Rank,
    StatData,
    SkillData,
    SkillCheck,
    MoveData,
    ItemAttackAction,
    StatusItem,
    EffectItem,
    InventoryItem,
    PassiveItem,
    CustomInfo,
    Badge,
    Trackers,
    ActiveCombatBoost,
    ExtraSkill,
    ExtraCategory,
    TempBuild,
    GeneratorConfig,
    CustomAbility,
    CustomItem,
    CustomMove,
    CustomPokemon,
    CustomStatus,
    CustomFieldEffect,
    PendingDemoRoll,
    CharacterHealth,
    CharacterWill,
    CustomType as BaseCustomType,
    TrainerPokedexData,
    TrainerPokedexEntry
} from './entityTypes';

export * from './entityTypes';

export type TransformationType = 'None' | 'Mega' | 'Dynamax' | 'Gigantamax' | 'Terastallize' | 'Custom';

export interface CustomType extends BaseCustomType {
    maxMoveName?: string;
    maxMoveEffect?: string;
}

export interface CustomForm {
    id: string;
    name: string;
    description: string;

    swapBaseStats: boolean;
    swapStatLimits: boolean;
    swapStatRanks: boolean;
    swapSkills: boolean;
    swapMoves: boolean;
    swapTyping: boolean;
    swapAbilities: boolean;

    swapBuffs: boolean;
    swapDebuffs: boolean;
    freshBuffs: boolean;
    freshDebuffs: boolean;
    wipeBuffs: boolean;
    wipeDebuffs: boolean;
    swapStatuses: boolean;
    freshStatuses: boolean;
    wipeStatuses: boolean;

    restoreHp: boolean;
    restoreWill: boolean;
    shareHighestHp?: boolean;
    shareHighestWill?: boolean;
    healHp: boolean;
    healWill: boolean;

    activationCostHp: number;
    activationCostWill: number;

    grantedMoves: string[];
    tags: string;
    targetSpecies?: string;
    tempHp: number;
    tempWill: number;

    gmOnly?: boolean;
}

export interface PendingDualScale {
    moveId: string;
    moveName: string;
    acc1Options?: string[];
    acc2Options?: string[];
    dmg1Options?: string[];
    categoryOptions?: ('Physical' | 'Special' | 'Status')[];
}

export interface TeraBlastConfig {
    category: 'Physical' | 'Special';
    acc1: string;
    acc2: string;
    dmg1: string;
}

export interface PrintConfig {
    blankName: boolean;
    blankSpecies: boolean;
    blankType: boolean;
    blankNature: boolean;
    blankRank: boolean;
    blankAgeGender: boolean;
    blankStats: boolean;
    blankSocials: boolean;
    blankSkills: boolean;
    blankAbilities: boolean;
    blankMoves: boolean;
    blankItems?: boolean;
    blankPassives?: boolean;

    // Section Visibility Toggles
    hidePortrait?: boolean;
    hideCoreStats?: boolean;
    hideSocialStats?: boolean;
    hideCombatVitals?: boolean;
    hideSkills?: boolean;
    hideAbilities?: boolean;
    hideMoves?: boolean;
    hideItems?: boolean;
    hidePassives?: boolean;
    hideNotes?: boolean;
    showLearnset?: boolean;
    autoHideEmptySections?: boolean;

    // Content Details
    hideMoveDesc: boolean;
    hideKnowledgeSkills: boolean;
    hideCustomSkills: boolean;
    hideAge: boolean;
    coreSkillsOnly: boolean;
    showOnlyActiveAbility: boolean;
    compactMode: boolean;
    statStyle: 'dots' | 'numbers' | 'both';
    abilityDescStyle: 'all' | 'selected' | 'none';
}

export interface CoreSlice {
    health: CharacterHealth;
    will: CharacterWill;
    derived: {
        defBuff: number;
        defDebuff: number;
        sdefBuff: number;
        sdefDebuff: number;
        happy: number;
        loyal: number;
    };
    extras: { core: number; social: number; skill: number };
    stats: Record<CombatStat, StatData>;
    socials: Record<SocialStat, StatData>;
    skills: Record<Skill, SkillData>;

    setDerived: <K extends keyof CoreSlice['derived']>(field: K, value: CoreSlice['derived'][K]) => void;
    updateHealth: <K extends 'hpCurr' | 'hpMax' | 'hpBase' | 'temporaryHitPoints' | 'temporaryHitPointsMax'>(
        field: K,
        value: CoreSlice['health'][K]
    ) => void;
    updateWill: <K extends 'willCurr' | 'willMax' | 'willBase' | 'temporaryWill' | 'temporaryWillMax'>(
        field: K,
        value: CoreSlice['will'][K]
    ) => void;
    setExtra: <K extends keyof CoreSlice['extras']>(category: K, value: CoreSlice['extras'][K]) => void;
    setStat: <K extends keyof StatData>(stat: CombatStat, field: K, value: StatData[K]) => void;
    setSocialStat: <K extends keyof StatData>(stat: SocialStat, field: K, value: StatData[K]) => void;
    setSkill: <K extends keyof SkillData>(skill: Skill, field: K, value: SkillData[K]) => void;
}

export interface MovesSlice {
    moves: MoveData[];
    skillChecks: SkillCheck[];
    pendingDualScale: PendingDualScale | null;
    wishlist: string[];

    setPendingDualScale: (data: PendingDualScale | null) => void;
    resolveDualScale: (
        moveId: string,
        acc1?: string,
        acc2?: string,
        dmg1?: string,
        category?: 'Physical' | 'Special' | 'Status'
    ) => void;
    addMove: () => void;
    updateMove: <K extends keyof MoveData>(id: string, field: K, value: MoveData[K]) => void;
    removeMove: (id: string) => void;
    moveUpMove: (id: string) => void;
    moveDownMove: (id: string) => void;
    applyMoveData: (id: string, data: Record<string, unknown>, mimicBackup?: MoveData) => void;
    revertMimicMove: (id: string) => void;
    revertAllMimicMoves: () => void;
    addSkillCheck: () => void;
    updateSkillCheck: <K extends keyof SkillCheck>(id: string, field: K, value: SkillCheck[K]) => void;
    removeSkillCheck: (id: string) => void;
    addToWishlist: (moveName: string) => void;
    removeFromWishlist: (moveName: string) => void;
    toggleWishlist: (moveName: string) => void;
}

export interface InventorySlice {
    inventory: InventoryItem[];
    notes: string;
    customInfo: CustomInfo[];
    tp: number;
    currency: number;
    addInventoryItem: () => void;
    addSpecificInventoryItem: (item: {
        name: string;
        description: string;
        quantity?: number;
        active?: boolean;
        tags?: string;
        imageUrl?: string;
        charges?: number;
        maxCharges?: number;
        destroyOnDepletion?: boolean;
        healHp?: number;
        healWill?: number;
        cures?: string[];
        permanentStatBoost?: {
            stat: string;
            value: number;
        };
        permanentStatBoosts?: Array<{
            stat: string;
            value: number;
        }>;
        statBuff?: { stat: string; value: number };
        statDebuff?: { stat: string; value: number };
        gainTempHp?: number;
        gainTempWill?: number;
        dungeonPassive?: string;
        inflictsStatus?: string[];
        attackAction?: ItemAttackAction;
    }) => void;
    updateInventoryItem: <K extends keyof InventoryItem>(id: string, field: K, value: InventoryItem[K]) => void;
    updateInventoryItemMultiple: (id: string, updates: Partial<InventoryItem>) => void;
    removeInventoryItem: (id: string) => void;
    moveUpInventoryItem: (id: string) => void;
    moveDownInventoryItem: (id: string) => void;
    setNotes: (text: string) => void;
    setTp: (val: number) => void;
    setCurrency: (val: number) => void;
    addCustomInfo: () => void;
    updateCustomInfo: (id: string, field: keyof CustomInfo, value: string) => void;
    removeCustomInfo: (id: string) => void;
    useInventoryItem: (id: string, options?: { chosenStat?: string }) => void;
    consumeItemCharge: (id: string) => void;
}

export interface PassivesSlice {
    passives: PassiveItem[];
    addPassive: () => void;
    addSpecificPassive: (passive: { name: string; desc: string; active?: boolean; showInConditions?: boolean }) => void;
    updatePassive: <K extends keyof PassiveItem>(id: string, field: K, value: PassiveItem[K]) => void;
    removePassive: (id: string) => void;
    moveUpPassive: (id: string) => void;
    moveDownPassive: (id: string) => void;
}

export interface TrackerSlice {
    statuses: StatusItem[];
    effects: EffectItem[];
    trackers: Trackers;
    addStatus: () => void;
    updateStatus: <K extends keyof StatusItem>(id: string, field: K, value: StatusItem[K]) => void;
    removeStatus: (id: string) => void;
    addEffect: () => void;
    updateEffect: <K extends keyof EffectItem>(id: string, field: K, value: EffectItem[K]) => void;
    removeEffect: (id: string) => void;
    updateTracker: <K extends keyof Trackers>(field: K, value: Trackers[K]) => void;
    incrementAction: () => void;
    resetRound: (skipAutoMods?: boolean) => void;
    longRest: (resetBuffs?: boolean) => void;
    activeBattlefield: BattlefieldData | null;
    setActiveBattlefield: (battlefield: BattlefieldData | null) => void;
    setActiveCombatBoost: (boost: ActiveCombatBoost | null) => void;
    clearActiveCombatBoost: () => void;
}

export interface HomebrewPayload {
    customTypes: CustomType[];
    customAbilities: CustomAbility[];
    customMoves: CustomMove[];
    customPokemon: CustomPokemon[];
    customItems: CustomItem[];
    customForms: CustomForm[];
    customStatuses: CustomStatus[];
    customFieldEffects?: CustomFieldEffect[];
}

export interface HomebrewSlice {
    isHomebrewInitialized: boolean;
    roomCustomTypes: CustomType[];
    roomCustomAbilities: CustomAbility[];
    roomCustomMoves: CustomMove[];
    roomCustomPokemon: CustomPokemon[];
    roomCustomItems: CustomItem[];
    roomCustomForms: CustomForm[];
    roomCustomStatuses: CustomStatus[];
    roomCustomFieldEffects: CustomFieldEffect[];
    needsBackup: boolean;

    loadHomebrewLocal: () => Promise<void>;
    applyHomebrewSync: (payload: HomebrewPayload & { needsBackup?: boolean }) => void;
    getHomebrewPayload: () => HomebrewPayload;
    markHomebrewBackedUp: () => void;
    processHomebrewPayload: (payload: HomebrewPayload) => void;

    setRoomCustomTypes: (types: CustomType[]) => void;
    setRoomCustomAbilities: (abilities: CustomAbility[]) => void;
    setRoomCustomMoves: (moves: CustomMove[]) => void;
    setRoomCustomPokemon: (pokemon: CustomPokemon[]) => void;
    setRoomCustomItems: (items: CustomItem[]) => void;
    setRoomCustomForms: (forms: CustomForm[]) => void;
    setRoomCustomStatuses: (statuses: CustomStatus[]) => void;
    setRoomCustomFieldEffects: (effects: CustomFieldEffect[]) => void;

    addCustomType: (type: CustomType) => void;
    updateCustomType: (oldName: string, newType: CustomType) => void;
    removeCustomType: (name: string) => void;
    duplicateCustomType: (name: string) => void;

    addCustomAbility: () => void;
    updateCustomAbility: <K extends keyof CustomAbility>(id: string, field: K, value: CustomAbility[K]) => void;
    removeCustomAbility: (id: string) => void;
    duplicateCustomAbility: (id: string) => void;

    addCustomMove: () => void;
    updateCustomMove: <K extends keyof CustomMove>(id: string, field: K, value: CustomMove[K]) => void;
    removeCustomMove: (id: string) => void;
    duplicateCustomMove: (id: string) => void;

    addCustomPokemon: (initialData?: Partial<CustomPokemon>) => void;
    updateCustomPokemon: <K extends keyof CustomPokemon>(id: string, field: K, value: CustomPokemon[K]) => void;
    removeCustomPokemon: (id: string) => void;
    duplicateCustomPokemon: (id: string) => void;

    addCustomItem: () => void;
    updateCustomItem: <K extends keyof CustomItem>(id: string, field: K, value: CustomItem[K]) => void;
    removeCustomItem: (id: string) => void;
    duplicateCustomItem: (id: string) => void;

    addCustomForm: (template?: boolean | 'mega' | 'aegislash' | 'stance') => void;
    updateCustomForm: <K extends keyof CustomForm>(id: string, field: K, value: CustomForm[K]) => void;
    removeCustomForm: (id: string) => void;
    duplicateCustomForm: (id: string) => void;

    addCustomStatus: () => void;
    updateCustomStatus: <K extends keyof CustomStatus>(id: string, field: K, value: CustomStatus[K]) => void;
    removeCustomStatus: (id: string) => void;
    duplicateCustomStatus: (id: string) => void;

    addCustomFieldEffect: (initialData?: Partial<CustomFieldEffect>) => void;
    updateCustomFieldEffect: <K extends keyof CustomFieldEffect>(
        id: string,
        field: K,
        value: CustomFieldEffect[K]
    ) => void;
    removeCustomFieldEffect: (id: string) => void;
    duplicateCustomFieldEffect: (id: string) => void;

    overwriteCustomTypeData: (types: CustomType[]) => void;
    overwriteCustomAbilityData: (abilities: CustomAbility[]) => void;
    overwriteCustomMoveData: (moves: CustomMove[]) => void;
    overwriteCustomPokemonData: (pokemon: CustomPokemon[]) => void;
    overwriteCustomItemData: (items: CustomItem[]) => void;
    overwriteCustomFormData: (forms: CustomForm[]) => void;
    overwriteCustomStatusData: (statuses: CustomStatus[]) => void;
    overwriteCustomFieldEffectData: (effects: CustomFieldEffect[]) => void;

    overwriteAllHomebrewData: (
        types: CustomType[],
        abilities: CustomAbility[],
        moves: CustomMove[],
        pokemon: CustomPokemon[],
        items: CustomItem[],
        forms: CustomForm[],
        statuses: CustomStatus[],
        fieldEffects?: CustomFieldEffect[]
    ) => void;

    mergeCustomTypeData: (types: CustomType[]) => void;
    mergeCustomAbilityData: (abilities: CustomAbility[]) => void;
    mergeCustomMoveData: (moves: CustomMove[]) => void;
    mergeCustomPokemonData: (pokemon: CustomPokemon[]) => void;
    mergeCustomItemData: (items: CustomItem[]) => void;
    mergeCustomFormData: (forms: CustomForm[]) => void;
    mergeCustomStatusData: (statuses: CustomStatus[]) => void;
    mergeCustomFieldEffectData: (effects: CustomFieldEffect[]) => void;

    mergeAllHomebrewData: (
        types: CustomType[],
        abilities: CustomAbility[],
        moves: CustomMove[],
        pokemon: CustomPokemon[],
        items: CustomItem[],
        forms: CustomForm[],
        statuses: CustomStatus[],
        silent?: boolean,
        fieldEffects?: CustomFieldEffect[]
    ) => void;
}

export interface ExtraSkillsSlice {
    extraCategories: ExtraCategory[];
    addExtraCategory: (name?: string) => void;
    addExtraSkill: (categoryId?: string) => void;
    removeExtraSkill: (categoryId: string, skillId: string) => void;
    updateExtraCategory: (id: string, name: string) => void;
    updateExtraSkill: <K extends keyof ExtraSkill>(
        categoryId: string,
        skillId: string,
        field: K,
        value: ExtraSkill[K]
    ) => void;
    removeExtraCategory: (id: string) => void;
}

export interface GeneratorSlice {
    generatorConfig: GeneratorConfig;
    setGeneratorConfig: (config: Partial<GeneratorConfig>) => void;
    applyGeneratedBuild: (build: TempBuild) => void;
}

export interface CharacterIdentity {
    entityId?: string;
    nickname: string;
    species: string;
    nature: string;
    rank: Rank;
    heldItem?: string;
    type1: string;
    type2: string;
    ability: string;
    abilityActive?: boolean;
    abilityBoostActive?: boolean;
    abilityBoostLevel?: number;
    abilityChoiceIndex?: number;
    abilityTags?: string;
    abilityTargetIds?: string[];
    availableAbilities: string[];
    preEvoAbilities?: string[];
    previousNativeAbility?: string;
    mode: string;
    age: string;
    gender: string;
    ruleset: string;
    pain: string;
    diceEngine: 'car' | 'log-only';
    rolls: string;
    homebrewAccess: string;
    combat: string;
    social: string;
    hand: string;
    isNPC: boolean;
    isPlayerSide?: boolean;
    learnset: Array<{ Learned: string; Name: string }>;
    pokemonBackup?: string;
    trainerBackup?: string;

    activeTransformation: TransformationType;
    activeFormId: string;
    formSaves: Record<string, string>;
    customFormConfig: Record<string, boolean>;
    customFormImages: Record<string, string>;

    baseFormData?: string;
    altFormData?: string;
    maxFormData?: string;

    terastallizeAffinity: string;
    terastallizeBonusActive: boolean;
    customFormFirstHitAccActive: boolean;
    customFormFirstHitDmgActive: boolean;

    megaImageUrl?: string;
    maxImageUrl?: string;
    teraImageUrl?: string;

    badges: Badge[];

    showTrackers: boolean;
    settingHpBar: boolean;
    gmHpBar: boolean;
    settingHpText: boolean;
    gmHpText: boolean;
    settingWillBar: boolean;
    gmWillBar: boolean;
    settingWillText: boolean;
    gmWillText: boolean;
    settingDefBadge: boolean;
    gmDefBadge: boolean;
    settingEcoBadge: boolean;
    gmEcoBadge: boolean;

    gmOnlyLootGen: boolean;
    gmOnlyGenerators: boolean;
    gmOnlyMatchups: boolean;
    gmOnlyDamageOverride: boolean;
    gmOnlyTrackers?: boolean;
    gmOnlyAttributeLock?: boolean;
    gmOnlyPullEnemies?: boolean;
    defaultNpcInitiativeHidden?: boolean;
    coreLocked?: boolean;
    socialLocked?: boolean;
    hpLocked?: boolean;
    willLocked?: boolean;
    pmdSkills?: boolean;
    gmDemoMode: boolean;
    activeRoomCampaignName?: string;
    activeRoomCampaignId?: string;
    roomHideHpBar?: boolean;
    roomHideHpText?: boolean;
    roomHideWillBar?: boolean;
    roomHideWillText?: boolean;
    roomHideDef?: boolean;
    roomHideActions?: boolean;
    roomHideEvade?: boolean;
    roomHideClash?: boolean;
    roomHideHudPlayersOnly?: boolean;
    roomHideHudEnemiesOnly?: boolean;
    roomTrackersRequireInitiative?: boolean;
    isInitiativeActive?: boolean;
    ignoreRoomHudRules?: boolean;

    // Initiative HUD User Settings
    initiativeTrackerPreset: string;
    initiativeTrackerOffsetX: number;
    initiativeTrackerOffsetY: number;
    initiativeTrackerLayout: 'vertical' | 'horizontal';
    initiativeTrackerAvatarShape: 'circle' | 'square' | 'none';
    initiativeTrackerMaxWidth: number;
    initiativeTrackerMaxHeight: number;

    colorAct: string;
    colorEva: string;
    colorCla: string;

    trackerScale: number;
    trackerLayer: 'POPOVER' | 'ATTACHMENT' | 'CHARACTER' | 'MOUNT';
    roomDefaultScale: number;
    roomDefaultOffsetX: number;
    roomDefaultOffsetY: number;
    sceneDefaultScale: number | null;
    sceneDefaultOffsetX: number | null;
    sceneDefaultOffsetY: number | null;
    xOffset: number;
    yOffset: number;
    hpOffsetX: number;
    hpOffsetY: number;
    willOffsetX: number;
    willOffsetY: number;
    defOffsetX: number;
    defOffsetY: number;
    actOffsetX: number;
    actOffsetY: number;
    evaOffsetX: number;
    evaOffsetY: number;
    claOffsetX: number;
    claOffsetY: number;

    // Dynamic Theming Overrides
    themePrimaryOverride: string;
    themeSecondaryOverride: string;

    tokenImageUrl: string | null;
    printConfig: PrintConfig;
    isPrinting: boolean;

    pendingDemoRoll: PendingDemoRoll | null;

    // Pokédex Info
    dexId: string;
    dexCategory: string;
    height: string;
    weight: string;
    dexDescription: string;

    // Trainer Pokédex
    pokedex: TrainerPokedexData;
}

export interface IdentitySlice {
    tokenId: string | null;
    role: 'GM' | 'PLAYER';
    identity: CharacterIdentity;

    setIdentity: <K extends keyof IdentitySlice['identity']>(field: K, value: IdentitySlice['identity'][K]) => void;
    setPrintConfig: (config: Partial<PrintConfig>) => void;
    setTokenData: (tokenId: string, role: 'GM' | 'PLAYER') => void;
    applyLearnset: (data: Record<string, unknown>) => void;
    setPendingDemoRoll: (rollData: PendingDemoRoll | null) => void;
}

export interface PokedexSlice {
    setPokedexEntry: (name: string, entry: Partial<TrainerPokedexEntry> | null) => void;
    addPokedexEntry: (name: string, entry?: Partial<TrainerPokedexEntry>) => void;
    removePokedexEntry: (name: string) => void;
    togglePokedexSeen: (name: string) => void;
    togglePokedexCaught: (name: string) => void;
    togglePokedexShiny: (name: string) => void;
    setPokedexBall: (name: string, ball: string | undefined) => void;
}

export interface RoomSettingsSlice {
    applyRoomSettings: (settings: Partial<RoomSettings>) => void;
    updateRoomSetting: <K extends keyof RoomSettings>(field: K, value: RoomSettings[K]) => void;
    setIsInitiativeActive: (active: boolean) => void;
    setSceneScale: (scale: number | null) => void;
    updateSceneScale: (scale: number | null) => void;
    setSceneOffsets: (x: number | null, y: number | null) => void;
    updateSceneOffsets: (x: number | null, y: number | null) => void;
}

export interface RoomSettings {
    ruleset: string;
    pain: string;
    diceEngine: 'car' | 'log-only';
    homebrewAccess: string;
    gmOnlyLootGen: boolean;
    gmOnlyGenerators: boolean;
    gmOnlyMatchups: boolean;
    gmOnlyDamageOverride: boolean;
    gmOnlyTrackers?: boolean;
    gmOnlyAttributeLock?: boolean;
    gmOnlyPullEnemies?: boolean;
    defaultNpcInitiativeHidden?: boolean;
    pmdSkills?: boolean;
    gmDemoMode: boolean;
    roomDefaultScale: number;
    roomDefaultOffsetX?: number;
    roomDefaultOffsetY?: number;
    activeRoomCampaignName?: string;
    activeRoomCampaignId?: string;
    roomHideHpBar?: boolean;
    roomHideHpText?: boolean;
    roomHideWillBar?: boolean;
    roomHideWillText?: boolean;
    roomHideDef?: boolean;
    roomHideActions?: boolean;
    roomHideEvade?: boolean;
    roomHideClash?: boolean;
    roomHideHudPlayersOnly?: boolean;
    roomHideHudEnemiesOnly?: boolean;
    roomTrackersRequireInitiative?: boolean;
}

export type SheetMode = 'Pokémon' | 'Trainer' | 'Trainer (Special)';

export interface MacroSlice {
    setMode: (mode: SheetMode) => void;
    toggleTransformation: (
        targetTransformation: TransformationType,
        affinity?: string,
        autoMaxMoves?: boolean,
        teraBlastConfig?: TeraBlastConfig,
        customFormId?: string,
        spendMegaCharge?: boolean
    ) => void;
    applySpeciesData: (
        data: Record<string, unknown>,
        wipeData?: boolean,
        updateStats?: boolean,
        overrideAbilities?: string[],
        preEvoAbilities?: string[]
    ) => void;
    refreshSpeciesData: (
        data: Record<string, unknown>,
        shouldSave?: boolean,
        overrideAbilities?: string[],
        preEvoAbilities?: string[]
    ) => void;
}

export interface SyncSlice {
    loadFromOwlbear: (meta: Record<string, unknown>) => void;
}

export interface CharacterState
    extends
        CoreSlice,
        MovesSlice,
        InventorySlice,
        PassivesSlice,
        TrackerSlice,
        HomebrewSlice,
        ExtraSkillsSlice,
        GeneratorSlice,
        IdentitySlice,
        RoomSettingsSlice,
        PokedexSlice,
        MacroSlice,
        SyncSlice,
        PcSlice {}

export type CharacterSliceCreator<T> = StateCreator<CharacterState, [['zustand/devtools', never]], [], T>;

export type SliceCreator<T> = CharacterSliceCreator<T>;

declare module './entityTypes' {
    interface TempMove {
        rawAcc1?: string;
        rawAcc2?: string;
        rawDmg1?: string;
        rawDmg2?: string;
    }
}
