import { Filter } from 'lucide-react';
import type { GeneratorConfig, Rank } from '../../../store/storeTypes';
import { GeneratorDrawer } from './GeneratorDrawer';
import { GeneratorTypeSection } from './GeneratorTypeSection';
import { GeneratorSpeciesFilterSection } from './GeneratorSpeciesFilterSection';
import { GeneratorRecommendedRankSection } from './GeneratorRecommendedRankSection';
import { getSpeciesDrawerSummary } from './generatorDrawerUtils';

export interface GeneratorSpeciesDrawerProps {
    isOpen: boolean;
    onToggle: () => void;
    config: GeneratorConfig;
    onUpdateConfig: (partial: Partial<GeneratorConfig>) => void;
    currentRank: Rank;
    batchCount: number;
    syncPresets: boolean;
    onOpenTooltip: (info: { title: string; desc: string }) => void;
}

export function GeneratorSpeciesDrawer({
    isOpen,
    onToggle,
    config,
    onUpdateConfig,
    currentRank,
    batchCount,
    syncPresets,
    onOpenTooltip
}: GeneratorSpeciesDrawerProps) {
    const summary = getSpeciesDrawerSummary(config, currentRank);

    return (
        <GeneratorDrawer
            isOpen={isOpen}
            onToggle={onToggle}
            title="Species & Encounter Filters"
            icon={<Filter size={16} />}
            summary={summary.text}
            summaryVariant={summary.isActive ? 'active' : 'default'}
        >
            {/* 1. Type Drafting */}
            <GeneratorTypeSection config={config} onUpdateConfig={onUpdateConfig} onOpenTooltip={onOpenTooltip} />

            {/* 2. Generation, Evolutionary & Special Species Filters */}
            <GeneratorSpeciesFilterSection
                config={config}
                onUpdateConfig={onUpdateConfig}
                batchCount={batchCount}
                onOpenTooltip={onOpenTooltip}
            />

            {/* 3. Recommended Rank Filter */}
            <GeneratorRecommendedRankSection
                config={config}
                onUpdateConfig={onUpdateConfig}
                currentRank={currentRank}
                batchCount={batchCount}
                syncPresets={syncPresets}
                onOpenTooltip={onOpenTooltip}
            />
        </GeneratorDrawer>
    );
}
