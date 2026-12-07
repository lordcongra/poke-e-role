import { useState, useEffect, useCallback } from 'react';
import OBR, { type Item } from '@owlbear-rodeo/sdk';
import { useCharacterStore } from '../../../store/useCharacterStore';
import type { PcStorageData } from '../../../types/pcStorageTypes';
import { sanitizePcData, savePcStorage } from '../../../utils/pc/pcStorageAdapter';
import { refreshSummariesFromLocalStorage, isEntityLockedByGm } from '../../../utils/pc/pcCandidateMatching';
import { setCachedObrPlayerId } from '../../../utils/pc/pcCampaignTrainerOps';
import { isStandaloneMode } from '../../../utils/sync/storageAdapter';

export function usePcStorageModalSetup(
    _pcData: PcStorageData,
    activeTokenId: string | null | undefined,
    role?: 'PLAYER' | 'GM'
) {
    const isInitialized = useCharacterStore((state) => state.isInitialized);
    const [myPlayerId, setMyPlayerId] = useState<string | undefined>();
    const [currentRole, setCurrentRole] = useState<'PLAYER' | 'GM' | undefined>(role);
    const [isActiveTokenLocked, setIsActiveTokenLocked] = useState(false);
    const [activeTokenItem, setActiveTokenItem] = useState<Item | null>(null);
    const [dismissBackupWarning, setDismissBackupWarning] = useState(
        () => typeof localStorage !== 'undefined' && localStorage.getItem('pkr_pc_backup_warn_dismissed_v2') === 'true'
    );
    const [desktopPartyLayout, setDesktopPartyLayout] = useState<'vertical' | 'horizontal'>(() => {
        try {
            return (localStorage.getItem('pkr_pc_party_layout') as 'vertical' | 'horizontal') || 'horizontal';
        } catch {
            return 'horizontal';
        }
    });

    const handleTogglePartyLayout = useCallback(() => {
        setDesktopPartyLayout((prev) => {
            const next = prev === 'vertical' ? 'horizontal' : 'vertical';
            try {
                localStorage.setItem('pkr_pc_party_layout', next);
            } catch {}
            return next;
        });
    }, []);

    const handleDismissWarning = useCallback(() => {
        setDismissBackupWarning(true);
        try {
            localStorage.setItem('pkr_pc_backup_warn_dismissed_v2', 'true');
        } catch {}
    }, []);

    useEffect(() => {
        if (role && role !== currentRole) {
            setCurrentRole(role);
        }
    }, [role, currentRole]);

    // Lock page scrolling & cache player ID / role
    useEffect(() => {
        document.body.classList.add('pc-modal-open');
        document.documentElement.classList.add('pc-modal-open');
        const [prevBodyOverflow, prevHtmlOverflow] = [
            document.body.style.overflow,
            document.documentElement.style.overflow
        ];
        document.body.style.overflow = document.documentElement.style.overflow = 'hidden';
        if (OBR.isAvailable) {
            Promise.all([OBR.player.getId(), OBR.player.getRole()])
                .then(([id, playerRole]) => {
                    setMyPlayerId(id);
                    setCachedObrPlayerId(id);
                    setCurrentRole(playerRole);
                    const storeRole = useCharacterStore.getState().role;
                    if (storeRole !== playerRole) {
                        useCharacterStore
                            .getState()
                            .setTokenData(useCharacterStore.getState().tokenId || '', playerRole);
                    }
                })
                .catch(() => {});
        }
        return () => {
            document.body.classList.remove('pc-modal-open');
            document.documentElement.classList.remove('pc-modal-open');
            document.body.style.overflow = prevBodyOverflow;
            document.documentElement.style.overflow = prevHtmlOverflow;
        };
    }, []);

    const effectiveIsGm = role === 'GM' || currentRole === 'GM' || isStandaloneMode;

    // Token lock & scene item check
    useEffect(() => {
        if (!OBR.isAvailable) {
            setIsActiveTokenLocked(false);
            setActiveTokenItem(null);
            return;
        }
        if (activeTokenId) {
            OBR.scene.items
                .getItems([activeTokenId])
                .then((items) => {
                    const item = items[0] || null;
                    setActiveTokenItem(item);
                    setIsActiveTokenLocked(!effectiveIsGm && item ? isEntityLockedByGm(item) : false);
                })
                .catch(() => {
                    setActiveTokenItem(null);
                    setIsActiveTokenLocked(false);
                });
        } else {
            setActiveTokenItem(null);
            setIsActiveTokenLocked(false);
        }
    }, [activeTokenId, effectiveIsGm]);

    // Sanitize PC data on mount once initialized
    useEffect(() => {
        if (!isInitialized) return;
        let cancelled = false;
        (async () => {
            const currentPcData = useCharacterStore.getState().pcData;
            const sanitized = sanitizePcData(currentPcData);
            const { updated, hasChanges } = await refreshSummariesFromLocalStorage(sanitized.pokemonSummaries || {});
            if (cancelled) return;
            if (hasChanges || JSON.stringify(sanitized) !== JSON.stringify(currentPcData)) {
                const nextData = { ...sanitized, pokemonSummaries: updated };
                useCharacterStore.setState({ pcData: nextData });
                savePcStorage(nextData).catch(console.warn);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isInitialized]);

    return {
        myPlayerId,
        isActiveTokenLocked,
        activeTokenItem,
        dismissBackupWarning,
        handleDismissWarning,
        desktopPartyLayout,
        handleTogglePartyLayout,
        effectiveIsGm
    };
}
