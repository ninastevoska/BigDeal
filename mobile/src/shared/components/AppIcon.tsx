import {
    ArrowLeft,
    ArrowRight,
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CircleAlert,
    CircleCheck,
    Clock,
    Heart,
    House,
    ImageOff,
    Info,
    List,
    LocateFixed,
    Map,
    MapPin,
    Minus,
    Navigation,
    Package,
    Plus,
    QrCode,
    RefreshCw,
    Search,
    Settings,
    Share2,
    ShoppingBag,
    SlidersHorizontal,
    Store,
    Tag,
    Ticket,
    UserRound,
    X,
    Armchair,
    Building2,
    ChartNoAxesColumn,
    ClipboardList,
    Dumbbell,
    Gift,
    Laptop,
    LogOut,
    ScanQrCode,
    Shirt,
    ShoppingBasket,
    Sparkles,
    Tags,
    Users,
    Utensils,
    Bell,
} from 'lucide-react-native';

import { colors } from '@/theme/colors';

const icons = {
    'arrow-left': ArrowLeft,
    'arrow-right': ArrowRight,
    'calendar-days': CalendarDays,
    'check': Check,
    'chevron-down': ChevronDown,
    'chevron-left': ChevronLeft,
    'chevron-right': ChevronRight,
    'circle-alert': CircleAlert,
    'circle-check': CircleCheck,
    'clock': Clock,
    'heart': Heart,
    'house': House,
    'image-off': ImageOff,
    'info': Info,
    'list': List,
    'locate-fixed': LocateFixed,
    'map': Map,
    'map-pin': MapPin,
    'minus': Minus,
    'navigation': Navigation,
    'package': Package,
    'plus': Plus,
    'qr-code': QrCode,
    'refresh-cw': RefreshCw,
    'search': Search,
    'settings': Settings,
    'share': Share2,
    'shopping-bag': ShoppingBag,
    'sliders-horizontal': SlidersHorizontal,
    'store': Store,
    'tag': Tag,
    'ticket': Ticket,
    'user-round': UserRound,
    'x': X,
    'armchair': Armchair,
    'building-2': Building2,
    'chart': ChartNoAxesColumn,
    'clipboard-list': ClipboardList,
    'dumbbell': Dumbbell,
    'gift': Gift,
    'laptop': Laptop,
    'log-out': LogOut,
    'scan-qr-code': ScanQrCode,
    'shirt': Shirt,
    'shopping-basket': ShoppingBasket,
    'sparkles': Sparkles,
    'tags': Tags,
    'users': Users,
    'utensils': Utensils,
    'bell': Bell,
} as const;

export type AppIconName = keyof typeof icons;

type Props = {
    name: AppIconName;
    size?: number;
    color?: string;
    strokeWidth?: number;
    fill?: string;
};

export function AppIcon({
    name,
    size = 24,
    color = colors.text,
    strokeWidth = 1.8,
    fill = 'none',
}: Props) {
    const Icon = icons[name];

    return (
        <Icon
            size={size}
            color={color}
            strokeWidth={strokeWidth}
            aria-hidden={true}
            fill={fill}
        />
    );
}
