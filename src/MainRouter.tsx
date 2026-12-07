import { lazy, Suspense } from 'react';
import App from '@/App.tsx';

const RollLog = lazy(() => import('@/roll-log.tsx').then((m) => ({ default: m.RollLog })));
const InitiativeTracker = lazy(() =>
    import('@/components/initiative/InitiativeTracker').then((m) => ({ default: m.InitiativeTracker }))
);
const BattleOrganizerApp = lazy(() =>
    import('@/battle-organizer.tsx').then((m) => ({ default: m.BattleOrganizerApp }))
);

export function MainRouter() {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';

    if (pathname.includes('roll-log.html')) {
        return (
            <Suspense fallback={null}>
                <RollLog />
            </Suspense>
        );
    }
    if (pathname.includes('initiative-tracker.html')) {
        return (
            <Suspense fallback={null}>
                <InitiativeTracker />
            </Suspense>
        );
    }
    if (pathname.includes('battle-organizer.html')) {
        return (
            <Suspense fallback={null}>
                <BattleOrganizerApp />
            </Suspense>
        );
    }
    return <App />;
}
