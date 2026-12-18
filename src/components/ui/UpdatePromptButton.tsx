import { ArrowUpCircle, RefreshCw } from 'lucide-react';
import { useAppUpdate } from '@/hooks/useAppUpdate';
import './UpdatePromptButton.css';

export function UpdatePromptButton() {
    const { hasUpdate, remoteVersion, isUpdating, applyUpdate } = useAppUpdate();

    if (!hasUpdate) return null;

    const label = isUpdating ? 'Updating...' : remoteVersion ? `Update v${remoteVersion}` : 'Update Ready';

    const title = remoteVersion
        ? `A new version (v${remoteVersion}) is available. Click to update and reload.`
        : 'A new version is available. Click to update and reload.';

    return (
        <button
            type="button"
            className="update-prompt-btn action-button"
            onClick={() => void applyUpdate()}
            disabled={isUpdating}
            title={title}
            aria-label={label}
        >
            {isUpdating ? <RefreshCw size={14} className="update-prompt-btn__spinner" /> : <ArrowUpCircle size={14} />}
            <span className="global-toolbar__header-btn-text">{label}</span>
        </button>
    );
}
