import type { ReactNode } from 'react';
import { Pin, Columns2, LayoutList, X, Trash2 } from 'lucide-react';
import { CollapsingSection } from '@/components/ui/CollapsingSection';

export type CompareViewMode = 'stacked' | 'compare';

export interface LookupPinnedTrayProps {
    title: string;
    pinnedNames: string[];
    viewMode: CompareViewMode;
    onChangeViewMode: (mode: CompareViewMode) => void;
    onRemovePin: (name: string) => void;
    onClearAll: () => void;
    headerExtra?: ReactNode;
    children: ReactNode;
}

export function LookupPinnedTray({
    title,
    pinnedNames,
    viewMode,
    onChangeViewMode,
    onRemovePin,
    onClearAll,
    headerExtra,
    children
}: LookupPinnedTrayProps) {
    if (pinnedNames.length === 0) {
        return null;
    }

    const headerTitle = (
        <span className="gm-lookup-pinned__title">
            <Pin size={15} color="var(--primary)" />
            <span>{title}</span>
            <span className="gm-lookup-pinned__count-badge">{pinnedNames.length}</span>
        </span>
    );

    const headerElements = (
        <div className="gm-lookup-pinned__header-actions">
            {headerExtra}
            <div className="gm-lookup-pinned__mode-toggle" role="group" aria-label="Pinned view mode">
                <button
                    type="button"
                    className={`action-button ${viewMode === 'stacked' ? 'action-button--theme' : 'action-button--dark'}`}
                    onClick={() => onChangeViewMode('stacked')}
                    aria-pressed={viewMode === 'stacked'}
                    title="Show pinned items as stacked cards"
                >
                    <LayoutList size={14} /> Stacked
                </button>
                <button
                    type="button"
                    className={`action-button ${viewMode === 'compare' ? 'action-button--theme' : 'action-button--dark'}`}
                    onClick={() => onChangeViewMode('compare')}
                    aria-pressed={viewMode === 'compare'}
                    title="Compare pinned items side-by-side"
                >
                    <Columns2 size={14} /> Compare
                </button>
            </div>

            <button
                type="button"
                className="action-button action-button--red"
                onClick={onClearAll}
                title="Unpin all items in this tab"
            >
                <Trash2 size={14} /> Clear All
            </button>
        </div>
    );

    return (
        <CollapsingSection title={headerTitle} headerElements={headerElements} className="gm-lookup-pinned">
            <div className="gm-lookup-pinned__pills">
                {pinnedNames.map((name) => (
                    <span key={`pinned-pill-${name}`} className="gm-lookup-pinned__pill">
                        <span className="gm-lookup-pinned__pill-name">{name}</span>
                        <button
                            type="button"
                            className="gm-lookup-pinned__pill-remove"
                            onClick={() => onRemovePin(name)}
                            aria-label={`Unpin ${name}`}
                            title={`Unpin ${name}`}
                        >
                            <X size={12} />
                        </button>
                    </span>
                ))}
            </div>

            <div className="gm-lookup-pinned__body">{children}</div>
        </CollapsingSection>
    );
}
