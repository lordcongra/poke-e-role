import { Swords } from 'lucide-react';
import type { GeneratorConfig } from '../../../store/storeTypes';
import { GeneratorDrawer } from './GeneratorDrawer';
import { GeneratorCombatRulesSection } from './GeneratorCombatRulesSection';
import { GeneratorThresholdsSection } from './GeneratorThresholdsSection';
import { getCombatOverridesSummary } from './generatorDrawerUtils';

export interface GeneratorCombatDrawerProps {
    isOpen: boolean;
    onToggle: () => void;
    config: GeneratorConfig;
    onUpdateConfig: (partial: Partial<GeneratorConfig>) => void;
    type1Label?: string;
    type2Label?: string;
    hasType2?: boolean;
    onOpenTooltip: (info: { title: string; desc: string }) => void;
}

export function GeneratorCombatDrawer({
    isOpen,
    onToggle,
    config,
    onUpdateConfig,
    type1Label,
    type2Label,
    hasType2,
    onOpenTooltip
}: GeneratorCombatDrawerProps) {
    const summary = getCombatOverridesSummary(config);

    return (
        <GeneratorDrawer
            isOpen={isOpen}
            onToggle={onToggle}
            title="Advanced Combat Overrides"
            icon={<Swords size={16} />}
            summary={summary.text}
            summaryVariant={summary.isActive ? 'active' : 'default'}
        >
            {/* Stat & Skill Rules + Move Rules */}
            <GeneratorCombatRulesSection
                config={config}
                onUpdateConfig={onUpdateConfig}
                onOpenTooltip={onOpenTooltip}
            />

            {/* Guaranteed Minimums, Move Composition & STAB / Coverage */}
            <GeneratorThresholdsSection
                config={config}
                onUpdateConfig={onUpdateConfig}
                type1Label={type1Label}
                type2Label={type2Label}
                hasType2={hasType2}
                onOpenTooltip={onOpenTooltip}
            />
        </GeneratorDrawer>
    );
}
