const iconNames = [
  'ArrowLeft', 'ArrowRight', 'Armchair', 'Bell',
  'Building2', 'CalendarDays', 'ChartNoAxesColumn',
  'Check', 'ChevronDown', 'ChevronLeft', 'ChevronRight',
  'CircleAlert', 'CircleCheck', 'ClipboardList',
  'Clock', 'Dumbbell', 'Gift', 'Heart', 'House',
  'ImageOff', 'Info', 'Laptop', 'List', 'LocateFixed',
  'LogOut', 'Map', 'MapPin', 'Minus', 'Navigation',
  'Package', 'Plus', 'QrCode', 'RefreshCw', 'ScanQrCode',
  'Search', 'Settings', 'Share2', 'Shirt', 'ShoppingBag',
  'ShoppingBasket', 'SlidersHorizontal', 'Sparkles',
  'Store', 'Tag', 'Tags', 'Ticket', 'UserRound',
  'Users', 'Utensils', 'X',
];

function MockIcon() {
  return null;
}

module.exports = Object.fromEntries(
  iconNames.map(name => [name, MockIcon])
);