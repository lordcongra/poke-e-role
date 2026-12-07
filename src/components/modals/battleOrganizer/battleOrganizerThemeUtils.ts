export function applyDynamicColors(primary?: string | null, secondary?: string | null) {
    if (primary && primary.trim()) {
        const p = primary.trim();
        document.body.style.setProperty('--dynamic-type-color', p);
        document.documentElement.style.setProperty('--dynamic-type-color', p);
    } else {
        document.body.style.removeProperty('--dynamic-type-color');
        document.documentElement.style.removeProperty('--dynamic-type-color');
    }

    if (secondary && secondary.trim()) {
        const s = secondary.trim();
        document.body.style.setProperty('--dynamic-secondary-color', s);
        document.documentElement.style.setProperty('--dynamic-secondary-color', s);
    } else {
        document.body.style.removeProperty('--dynamic-secondary-color');
        document.documentElement.style.removeProperty('--dynamic-secondary-color');
    }
}

export function resolveThemeColors(): { primary: string; secondary: string } {
    try {
        const params = new URLSearchParams(window.location.search);
        const urlPrimary = params.get('primary');
        const urlSecondary = params.get('secondary');
        if (urlPrimary && urlPrimary.trim()) {
            return {
                primary: urlPrimary.trim(),
                secondary: urlSecondary ? urlSecondary.trim() : ''
            };
        }
    } catch {
        // ignore
    }

    try {
        const sheetColors = localStorage.getItem('pkr_sheet_theme_colors');
        if (sheetColors) {
            const parsed = JSON.parse(sheetColors);
            if (parsed?.primary) {
                return {
                    primary: parsed.primary,
                    secondary: parsed.secondary || ''
                };
            }
        }
    } catch {
        // ignore
    }

    try {
        const activeColors = localStorage.getItem('pkr_active_theme_colors');
        if (activeColors) {
            const parsed = JSON.parse(activeColors);
            if (parsed?.primary) {
                return {
                    primary: parsed.primary,
                    secondary: parsed.secondary || ''
                };
            }
        }
    } catch {
        // ignore
    }

    return { primary: '', secondary: '' };
}
