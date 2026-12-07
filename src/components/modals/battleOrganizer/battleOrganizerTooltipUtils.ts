import { lookupAbilityDetails } from '@/utils/common/abilityLookupUtils';
import { lookupMultipleItemDetails } from '@/utils/common/itemLookupUtils';

export interface ItemDetailEntry {
    name: string;
    desc?: string;
    tags?: string;
}

export interface BattleOrganizerTooltipInfo {
    title: string;
    desc?: string;
    effect?: string;
    summary?: string;
    tags?: string;
    type?: 'ability' | 'item' | 'info';
    broadcastText?: string;
    items?: ItemDetailEntry[];
}

export async function getAbilityTooltipInfo(
    abilityName: string,
    rank?: string,
    tags?: string
): Promise<BattleOrganizerTooltipInfo> {
    const details = await lookupAbilityDetails(abilityName, rank, tags);
    const title = details.name || abilityName;

    const broadcastParts: string[] = [];
    if (details.tags) broadcastParts.push(`Tags: ${details.tags}`);
    if (details.effect) broadcastParts.push(`Effect: ${details.effect}`);
    if (details.summary && details.summary !== details.effect) broadcastParts.push(`Summary: ${details.summary}`);
    if (details.description && details.description !== details.effect)
        broadcastParts.push(`Description: ${details.description}`);
    const broadcastText =
        broadcastParts.join('\n\n') ||
        details.description ||
        details.effect ||
        details.summary ||
        'No description available.';

    return {
        title,
        desc: details.description,
        effect: details.effect,
        summary: details.summary,
        tags: details.tags,
        type: 'ability',
        broadcastText
    };
}

export async function getItemTooltipInfo(rawHeldItem: string): Promise<BattleOrganizerTooltipInfo> {
    const items = await lookupMultipleItemDetails(rawHeldItem);

    if (items.length === 0) {
        return {
            title: rawHeldItem || 'Held Items',
            desc: 'No details found for this held item.',
            type: 'item',
            broadcastText: 'No details found for this held item.'
        };
    }

    if (items.length === 1) {
        const details = items[0];
        const title = details.name;
        const broadcastParts: string[] = [];
        if (details.tags) broadcastParts.push(`Tags: ${details.tags}`);
        if (details.description && details.description !== 'No description available.') {
            broadcastParts.push(`Description: ${details.description}`);
        }
        const broadcastText = broadcastParts.join('\n\n') || details.description || 'No description available.';

        return {
            title,
            desc: details.description,
            tags: details.tags,
            type: 'item',
            broadcastText
        };
    }

    const itemEntries: ItemDetailEntry[] = items.map((it) => ({
        name: it.name,
        desc: it.description,
        tags: it.tags
    }));

    const broadcastBlocks: string[] = [];
    for (const it of items) {
        const lines: string[] = [`* ${it.name}`];
        if (it.tags) lines.push(`  Tags: ${it.tags}`);
        if (it.description && it.description !== 'No description available.') {
            lines.push(`  Description: ${it.description}`);
        }
        broadcastBlocks.push(lines.join('\n'));
    }

    return {
        title: `Held Items (${items.length})`,
        type: 'item',
        items: itemEntries,
        broadcastText: broadcastBlocks.join('\n\n')
    };
}
