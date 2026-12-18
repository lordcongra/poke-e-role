import { useState, useEffect, useRef, useCallback } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { CURRENT_VERSION } from '@/data/changelog';
import { isNewerVersion } from '@/utils/common/versionUtils';

const UPDATE_CHECK_INTERVAL_MS = 20 * 60 * 1000;
const DATASET_CACHE_NAME = 'dataset-json-cache';

interface ManifestPayload {
    version?: string;
}

export interface AppUpdateState {
    hasUpdate: boolean;
    remoteVersion: string | null;
    isUpdating: boolean;
    applyUpdate: () => Promise<void>;
}

export function useAppUpdate(): AppUpdateState {
    const [remoteVersion, setRemoteVersion] = useState<string | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
    const isMountedRef = useRef(true);

    const {
        needRefresh: [needRefresh],
        updateServiceWorker
    } = useRegisterSW({
        onRegisteredSW(_swUrl, registration) {
            if (registration) {
                registrationRef.current = registration;
                try {
                    void registration.update().catch((err) => {
                        console.warn('[AppUpdate] Initial SW update check failed:', err);
                    });
                } catch (err) {
                    console.warn('[AppUpdate] Initial SW update invocation failed:', err);
                }
            }
        },
        onRegisterError(error) {
            console.warn('[AppUpdate] Service worker registration error:', error);
        }
    });

    const checkManifestVersion = useCallback(async () => {
        try {
            const url = `${import.meta.env.BASE_URL}manifest.json?t=${Date.now()}`;
            const response = await fetch(url, { cache: 'no-store' });
            if (!response.ok) return;

            const data = (await response.json()) as ManifestPayload;
            if (typeof data.version !== 'string') return;

            if (isNewerVersion(data.version, CURRENT_VERSION) && isMountedRef.current) {
                setRemoteVersion(data.version);
            }
        } catch (err) {
            console.warn('[AppUpdate] Manifest version check failed:', err);
        }
    }, []);

    const checkForUpdates = useCallback(async () => {
        try {
            const registration = registrationRef.current;
            if (registration) {
                await registration.update();
            }
        } catch (err) {
            console.warn('[AppUpdate] SW update check failed:', err);
        }

        await checkManifestVersion();
    }, [checkManifestVersion]);

    useEffect(() => {
        isMountedRef.current = true;

        void checkForUpdates();

        const intervalId = window.setInterval(() => {
            void checkForUpdates();
        }, UPDATE_CHECK_INTERVAL_MS);

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void checkForUpdates();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            isMountedRef.current = false;
            window.clearInterval(intervalId);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [checkForUpdates]);

    const applyUpdate = useCallback(async () => {
        if (isUpdating) return;
        setIsUpdating(true);

        try {
            if (typeof caches !== 'undefined') {
                try {
                    await caches.delete(DATASET_CACHE_NAME);
                } catch (err) {
                    console.warn('[AppUpdate] Failed to delete dataset cache:', err);
                }
            }

            const registration = registrationRef.current;
            const hasWaitingSw = needRefresh || Boolean(registration?.waiting);

            if (hasWaitingSw) {
                try {
                    await updateServiceWorker(true);
                } catch (err) {
                    console.warn('[AppUpdate] updateServiceWorker failed:', err);
                }
            } else if (registration) {
                try {
                    await registration.update();
                } catch (err) {
                    console.warn('[AppUpdate] Fallback registration.update() failed:', err);
                }

                if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
                    try {
                        const registrations = await navigator.serviceWorker.getRegistrations();
                        await Promise.all(
                            registrations.map((reg) => (reg.waiting ? reg.unregister() : Promise.resolve(false)))
                        );
                    } catch (err) {
                        console.warn('[AppUpdate] Failed to unregister stale SW:', err);
                    }
                }
            }
        } catch (err) {
            console.error('[AppUpdate] Unexpected error while applying update:', err);
        } finally {
            window.location.reload();
        }
    }, [isUpdating, needRefresh, updateServiceWorker]);

    return {
        hasUpdate: needRefresh || remoteVersion !== null,
        remoteVersion,
        isUpdating,
        applyUpdate
    };
}
