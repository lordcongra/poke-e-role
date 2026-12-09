import { useState } from 'react';
import { User, Shield, Dices, XCircle, CheckCircle } from 'lucide-react';
import type { Rank, TempMove } from '../../../store/storeTypes';
import { Skill } from '../../../types/enums';
import { NATURES } from '../../../data/constants';
import {
    type GeneratedTrainerResult,
    type TrainerGeneratorConfig,
    type PokedexLookupItem,
    pickAndGenerateTeamMember,
    allocateTrainerStats,
    getEligibleTeamPool,
    resolveSlotRank
} from '../../../utils/generators/trainerGeneratorLogic';
import { spawnTrainerAndTeam, type TrainerSpawnImageOptions } from '../../../utils/generators/trainerTokenSpawner';
import { buildTokenMetadataFromBuild } from '../../../utils/generators/generatorUtils';
import { useCharacterStore } from '../../../store/useCharacterStore';
import { isStandaloneMode } from '../../../utils/sync/storageAdapter';
import { TrainerSheetPreview } from './TrainerSheetPreview';
import { PokemonBuildPreview } from '../pokemonGenerator';
import './TrainerPreviewModal.css';

interface TrainerPreviewModalProps {
    result: GeneratedTrainerResult;
    config: TrainerGeneratorConfig;
    pokedexLookup: PokedexLookupItem[];
    destination: 'new' | 'overwrite';
    imageOptions: TrainerSpawnImageOptions;
    onClose: () => void;
}

export function TrainerPreviewModal({
    result,
    config,
    pokedexLookup,
    destination,
    imageOptions,
    onClose
}: TrainerPreviewModalProps) {
    // Active tab: 'trainer' or team member index (0..N-1)
    const [activeTab, setActiveTab] = useState<'trainer' | number>('trainer');
    const [generatePcEntry, setGeneratePcEntry] = useState(true);

    // Trainer Form State
    const [trainerName, setTrainerName] = useState<string>(result.trainerName);
    const [trainerRank, setTrainerRank] = useState<Rank>(result.resolvedRank);
    const [trainerAge, setTrainerAge] = useState<string>(String(result.trainerMetadata['age'] || 'Adult'));
    const [trainerGender, setTrainerGender] = useState<string>(String(result.trainerMetadata['gender'] || 'Male'));
    const [trainerNature, setTrainerNature] = useState<string>(String(result.trainerMetadata['nature'] || 'Hardy'));

    const initialAttr: Record<string, number> = {
        str: Number(result.trainerMetadata['str-rank'] || 0),
        dex: Number(result.trainerMetadata['dex-rank'] || 0),
        vit: Number(result.trainerMetadata['vit-rank'] || 0),
        spe: Number(result.trainerMetadata['spe-rank'] || 0),
        ins: Number(result.trainerMetadata['ins-rank'] || 0)
    };
    const [trainerAttr, setTrainerAttr] = useState<Record<string, number>>(initialAttr);

    const initialSoc: Record<string, number> = {
        tou: Number(result.trainerMetadata['tou-rank'] || 0),
        coo: Number(result.trainerMetadata['coo-rank'] || 0),
        bea: Number(result.trainerMetadata['bea-rank'] || 0),
        cut: Number(result.trainerMetadata['cut-rank'] || 0),
        cle: Number(result.trainerMetadata['cle-rank'] || 0)
    };
    const [trainerSoc, setTrainerSoc] = useState<Record<string, number>>(initialSoc);

    const [trainerSkills, setTrainerSkills] = useState<Record<string, number>>(() => {
        const skillsFromObj = (result.trainerMetadata['skills-ranks'] as Record<string, number>) || {};
        const extracted: Record<string, number> = {};
        Object.values(Skill).forEach((s) => {
            extracted[s] =
                skillsFromObj[s] !== undefined
                    ? Number(skillsFromObj[s])
                    : Number(result.trainerMetadata[`${s}-base`] || 0);
        });
        return extracted;
    });

    // Pokémon Team State
    const [teamMembers, setTeamMembers] = useState(result.teamMembers);
    const [tooltipInfo, setTooltipInfo] = useState<{ title: string; desc: string } | null>(null);
    const [isSpawning, setIsSpawning] = useState(false);

    const isSpecialTrainer =
        String(result.trainerMetadata['mode'] || '').includes('Special') || config.isSpecialTrainer;

    // --- Trainer Tinker Handlers ---
    const updateTrainerAttr = (attr: string, val: number) => {
        setTrainerAttr((prev) => ({ ...prev, [attr]: Math.max(0, val) }));
    };

    const updateTrainerSoc = (soc: string, val: number) => {
        setTrainerSoc((prev) => ({ ...prev, [soc]: Math.max(0, val) }));
    };

    const updateTrainerSkill = (skill: string, val: number) => {
        setTrainerSkills((prev) => ({ ...prev, [skill]: Math.max(0, val) }));
    };

    // --- Reroll Trainer Logic ---
    const handleRerollTrainer = () => {
        const validNatures = NATURES.filter((n) => n && n.trim() !== '');
        const newNature = validNatures[Math.floor(Math.random() * validNatures.length)];
        const profile = config.profile === 'auto' ? result.concept?.suggestedProfile || 'battler' : config.profile;
        const { attr, soc, skills } = allocateTrainerStats(trainerRank, trainerAge, profile, isSpecialTrainer);

        setTrainerNature(newNature);
        setTrainerAttr(attr);
        setTrainerSoc(soc);
        setTrainerSkills(skills);
    };

    // --- Reroll Team Member Logic ---
    const activeConfig = result.config || config;

    const handleRerollMember = async (slotIdx: number) => {
        const usedSpecies = new Set(
            teamMembers.filter((_, idx) => idx !== slotIdx).map((m) => m.species.toLowerCase())
        );
        const slotRank =
            (teamMembers[slotIdx]?.build?.rank as Rank) || resolveSlotRank(activeConfig, trainerRank, slotIdx);
        const slotPool = getEligibleTeamPool(activeConfig, pokedexLookup, result.concept, slotIdx, slotRank);
        const newMember = await pickAndGenerateTeamMember(
            slotIdx,
            activeConfig,
            trainerRank,
            useCharacterStore.getState(),
            slotPool,
            usedSpecies,
            slotRank
        );
        if (newMember) {
            setTeamMembers((prev) => {
                const next = [...prev];
                next[slotIdx] = newMember;
                return next;
            });
        }
    };

    // --- Reroll All Team Members Logic ---
    const handleRerollAllMembers = async () => {
        const usedSpecies = new Set<string>();
        const nextMembers = [];
        for (let i = 0; i < teamMembers.length; i++) {
            const slotRank = (teamMembers[i]?.build?.rank as Rank) || resolveSlotRank(activeConfig, trainerRank, i);
            const slotPool = getEligibleTeamPool(activeConfig, pokedexLookup, result.concept, i, slotRank);
            const member = await pickAndGenerateTeamMember(
                i,
                activeConfig,
                trainerRank,
                useCharacterStore.getState(),
                slotPool,
                usedSpecies,
                slotRank
            );
            if (member) {
                usedSpecies.add(member.species.toLowerCase());
                nextMembers.push(member);
            }
        }
        if (nextMembers.length > 0) {
            setTeamMembers(nextMembers);
        }
    };

    // --- Pokémon Member Tinker Handlers ---
    const updateActiveMemberAttr = (attr: string, val: number) => {
        if (typeof activeTab !== 'number') return;
        setTeamMembers((prev) => {
            const next = [...prev];
            const current = next[activeTab];
            if (!current) return prev;
            next[activeTab] = {
                ...current,
                build: {
                    ...current.build,
                    attr: { ...current.build.attr, [attr]: Math.max(0, val) }
                }
            };
            return next;
        });
    };

    const updateActiveMemberSoc = (soc: string, val: number) => {
        if (typeof activeTab !== 'number') return;
        setTeamMembers((prev) => {
            const next = [...prev];
            const current = next[activeTab];
            if (!current) return prev;
            next[activeTab] = {
                ...current,
                build: {
                    ...current.build,
                    soc: { ...current.build.soc, [soc]: Math.max(0, val) }
                }
            };
            return next;
        });
    };

    const updateActiveMemberSkill = (skill: string, val: number) => {
        if (typeof activeTab !== 'number') return;
        setTeamMembers((prev) => {
            const next = [...prev];
            const current = next[activeTab];
            if (!current) return prev;
            next[activeTab] = {
                ...current,
                build: {
                    ...current.build,
                    skills: { ...current.build.skills, [skill]: Math.max(0, val) }
                }
            };
            return next;
        });
    };

    const updateActiveMemberMove = async (moveIndex: number, updates: Partial<TempMove>) => {
        if (typeof activeTab !== 'number') return;
        const current = teamMembers[activeTab];
        if (!current || !current.build.moves[moveIndex]) return;
        const updatedMoves = current.build.moves.map((m, i) => (i === moveIndex ? { ...m, ...updates } : m));
        const updatedBuild = { ...current.build, moves: updatedMoves };
        const tokenImgUrl = String(
            current.metadata['token-image-url'] || `${import.meta.env.BASE_URL || '/'}pokeball-token.svg`
        );
        const freshMeta = await buildTokenMetadataFromBuild(
            updatedBuild,
            String(current.metadata.nickname || ''),
            tokenImgUrl
        );
        freshMeta['age'] = '';
        if (current.metadata['loyalty-curr'] !== undefined) {
            freshMeta['loyalty-curr'] = current.metadata['loyalty-curr'];
            freshMeta['happiness-curr'] = current.metadata['happiness-curr'];
        }
        if (current.metadata['token-image-url']) freshMeta['token-image-url'] = current.metadata['token-image-url'];
        setTeamMembers((prev) => {
            const next = [...prev];
            if (!next[activeTab]) return prev;
            next[activeTab] = { ...next[activeTab], build: updatedBuild, metadata: freshMeta };
            return next;
        });
    };

    // --- Final Spawn / Apply ---
    const handleApply = async () => {
        setIsSpawning(true);
        try {
            const vitTotal = 1 + (trainerAttr['vit'] || 0);
            const insTotal = 1 + (trainerAttr['ins'] || 0);
            const hpBase = 4;
            const willBase = 3;
            const maxHp = hpBase + vitTotal;
            const maxWill = willBase + insTotal;

            const updatedTrainerMetadata: Record<string, unknown> = {
                ...result.trainerMetadata,
                nickname: trainerName.trim() || 'Trainer',
                rank: trainerRank,
                age: trainerAge,
                gender: trainerGender,
                nature: trainerNature,
                'str-rank': trainerAttr['str'] || 0,
                'dex-rank': trainerAttr['dex'] || 0,
                'vit-rank': trainerAttr['vit'] || 0,
                'spe-rank': trainerAttr['spe'] || 0,
                'ins-rank': trainerAttr['ins'] || 0,
                'tou-rank': trainerSoc['tou'] || 0,
                'coo-rank': trainerSoc['coo'] || 0,
                'bea-rank': trainerSoc['bea'] || 0,
                'cut-rank': trainerSoc['cut'] || 0,
                'cle-rank': trainerSoc['cle'] || 0,
                'skills-ranks': trainerSkills,
                'hp-base': hpBase,
                'hp-curr': maxHp,
                'hp-max': maxHp,
                'hp-max-display': maxHp,
                'will-base': willBase,
                'will-curr': maxWill,
                'will-max': maxWill,
                'will-max-display': maxWill
            };

            Object.entries(trainerSkills).forEach(([s, val]) => {
                updatedTrainerMetadata[`${s}-base`] = val;
            });

            const updatedTeamMembers = await Promise.all(
                teamMembers.map(async (member) => {
                    const freshMeta = await buildTokenMetadataFromBuild(
                        member.build,
                        '',
                        String(
                            member.metadata['token-image-url'] || `${import.meta.env.BASE_URL || '/'}pokeball-token.svg`
                        )
                    );
                    freshMeta['age'] = '';
                    if (member.metadata['loyalty-curr'] !== undefined) {
                        freshMeta['loyalty-curr'] = member.metadata['loyalty-curr'];
                        freshMeta['happiness-curr'] = member.metadata['happiness-curr'];
                    }
                    return {
                        species: member.species,
                        build: member.build,
                        metadata: freshMeta
                    };
                })
            );

            const finalResult: GeneratedTrainerResult = {
                trainerName: trainerName.trim() || 'Trainer',
                resolvedRank: trainerRank,
                concept: result.concept,
                trainerMetadata: updatedTrainerMetadata,
                teamMembers: updatedTeamMembers
            };

            await spawnTrainerAndTeam(finalResult, destination, imageOptions, { generatePcEntry });
            onClose();
        } catch (err) {
            console.error('[TrainerPreviewModal] Failed to spawn:', err);
            setTooltipInfo({
                title: 'Spawning Failed',
                desc: 'An error occurred while spawning the Trainer & team. Check browser console for details.'
            });
        } finally {
            setIsSpawning(false);
        }
    };

    const activeMember = typeof activeTab === 'number' ? teamMembers[activeTab] : null;

    return (
        <div className="trainer-preview__overlay">
            <div className="trainer-preview__content">
                {/* Header */}
                <h3 className="trainer-preview__title text-title-primary">
                    <Shield size={20} color="var(--primary)" /> Trainer & Team Preview
                </h3>

                {/* Tabs */}
                <div className="trainer-preview__tabs">
                    <button
                        type="button"
                        className={`trainer-preview__tab-btn ${activeTab === 'trainer' ? 'trainer-preview__tab-btn--active' : ''}`}
                        onClick={() => setActiveTab('trainer')}
                    >
                        <User size={14} /> Trainer: {trainerName || 'Trainer'}
                    </button>
                    {teamMembers.map((member, idx) => (
                        <button
                            key={idx}
                            type="button"
                            className={`trainer-preview__tab-btn ${activeTab === idx ? 'trainer-preview__tab-btn--active' : ''}`}
                            onClick={() => setActiveTab(idx)}
                        >
                            #{idx + 1}: {member.species}
                        </button>
                    ))}
                </div>

                {/* Scrollable Body */}
                <div className="trainer-preview__scroll-container">
                    {/* --- TRAINER VIEW --- */}
                    {activeTab === 'trainer' && (
                        <TrainerSheetPreview
                            result={result}
                            activeConfig={activeConfig}
                            trainerName={trainerName}
                            setTrainerName={setTrainerName}
                            trainerRank={trainerRank}
                            setTrainerRank={setTrainerRank}
                            trainerAge={trainerAge}
                            setTrainerAge={setTrainerAge}
                            trainerGender={trainerGender}
                            setTrainerGender={setTrainerGender}
                            trainerNature={trainerNature}
                            setTrainerNature={setTrainerNature}
                            trainerAttr={trainerAttr}
                            updateTrainerAttr={updateTrainerAttr}
                            trainerSoc={trainerSoc}
                            updateTrainerSoc={updateTrainerSoc}
                            trainerSkills={trainerSkills}
                            updateTrainerSkill={updateTrainerSkill}
                            handleRerollTrainer={handleRerollTrainer}
                            handleRerollAllMembers={handleRerollAllMembers}
                        />
                    )}

                    {/* --- POKÉMON MEMBER VIEW --- */}
                    {activeMember && typeof activeTab === 'number' && (
                        <PokemonBuildPreview
                            build={activeMember.build}
                            metadata={activeMember.metadata}
                            pokedexLookup={pokedexLookup}
                            onUpdateAttr={updateActiveMemberAttr}
                            onUpdateSoc={updateActiveMemberSoc}
                            onUpdateSkill={updateActiveMemberSkill}
                            onUpdateMove={updateActiveMemberMove}
                            onOpenTooltip={setTooltipInfo}
                            actionSlot={
                                <button
                                    type="button"
                                    className="action-button action-button--theme"
                                    onClick={() => handleRerollMember(activeTab)}
                                >
                                    <Dices size={14} /> Reroll This Pokémon
                                </button>
                            }
                        />
                    )}
                </div>

                {/* Footer Controls */}
                <div className="trainer-preview__actions">
                    {isStandaloneMode && (
                        <label
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '0.82rem',
                                color: 'var(--text-main)',
                                cursor: 'pointer',
                                marginRight: 'auto'
                            }}
                            title="Auto-generates a PC Belt entry and nests your Pokémon into a Belt folder"
                        >
                            <input
                                type="checkbox"
                                checked={generatePcEntry}
                                onChange={(e) => setGeneratePcEntry(e.target.checked)}
                            />
                            <span>Create PC Entry & Folders</span>
                        </label>
                    )}
                    <button
                        type="button"
                        className="action-button action-button--dark"
                        onClick={onClose}
                        disabled={isSpawning}
                    >
                        <XCircle size={15} /> Cancel
                    </button>
                    <button
                        type="button"
                        className="action-button action-button--red"
                        onClick={handleApply}
                        disabled={isSpawning}
                    >
                        <CheckCircle size={15} />{' '}
                        {isSpawning ? 'Spawning...' : `Spawn Trainer & Team (${teamMembers.length} Pokémon)`}
                    </button>
                </div>

                {/* Tooltip Overlay */}
                {tooltipInfo && (
                    <div
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0,0,0,0.6)',
                            zIndex: 1100,
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center'
                        }}
                        onClick={() => setTooltipInfo(null)}
                    >
                        <div
                            style={{
                                background: 'var(--panel-bg)',
                                padding: '16px 20px',
                                borderRadius: '8px',
                                border: '2px solid var(--primary)',
                                maxWidth: '380px'
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h4 style={{ margin: '0 0 8px 0', color: 'var(--primary)' }}>{tooltipInfo.title}</h4>
                            <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', whiteSpace: 'pre-line' }}>
                                {tooltipInfo.desc}
                            </p>
                            <button
                                type="button"
                                className="action-button action-button--dark"
                                onClick={() => setTooltipInfo(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
