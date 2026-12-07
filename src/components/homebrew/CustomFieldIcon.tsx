import { AVAILABLE_FIELD_ICONS } from './homebrewFieldEffectUtils';

interface CustomFieldIconProps {
    iconKey: string;
    size?: number;
    className?: string;
}

export function CustomFieldIcon({ iconKey, size = 16, className }: CustomFieldIconProps) {
    const found = AVAILABLE_FIELD_ICONS.find((item) => item.key === iconKey);
    const Component = found ? found.Icon : AVAILABLE_FIELD_ICONS[0].Icon;
    return <Component size={size} className={className} />;
}
