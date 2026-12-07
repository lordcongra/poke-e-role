import { memo } from 'react';
import type { InventoryItem, CustomItem } from '@/store/entityTypes';
import {
    isItemInInventoryCategory,
    type InventoryCategoryFilter,
    type CategoryFilterPill
} from './inventoryFilterUtils';
import './InventoryTable.css';

interface InventoryFilterBarProps {
    inventory: InventoryItem[];
    selectedCategory: InventoryCategoryFilter;
    onSelectCategory: (category: InventoryCategoryFilter) => void;
    customItems?: CustomItem[];
}

export const InventoryFilterBar = memo(function InventoryFilterBar({
    inventory,
    selectedCategory,
    onSelectCategory,
    customItems = []
}: InventoryFilterBarProps) {
    const pills: CategoryFilterPill[] = [
        { id: 'all', label: 'All', count: inventory.length },
        {
            id: 'medicine',
            label: 'Medicine',
            count: inventory.filter((item) => isItemInInventoryCategory(item, 'medicine', customItems)).length
        },
        {
            id: 'held',
            label: 'Held Items',
            count: inventory.filter((item) => isItemInInventoryCategory(item, 'held', customItems)).length
        },
        {
            id: 'charges',
            label: 'Charges / Consumables',
            count: inventory.filter((item) => isItemInInventoryCategory(item, 'charges', customItems)).length
        },
        {
            id: 'custom',
            label: 'Custom',
            count: inventory.filter((item) => isItemInInventoryCategory(item, 'custom', customItems)).length
        }
    ];

    return (
        <div className="inventory-filter-bar" role="tablist" aria-label="Inventory Bag Category Filters">
            {pills.map((pill) => {
                const isActive = selectedCategory === pill.id;
                return (
                    <button
                        key={pill.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onSelectCategory(pill.id)}
                        className={`inventory-filter-pill ${isActive ? 'inventory-filter-pill--active' : ''}`}
                    >
                        <span>{pill.label}</span>
                        <span className="inventory-filter-pill__badge">{pill.count}</span>
                    </button>
                );
            })}
        </div>
    );
});
