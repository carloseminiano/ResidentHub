// src/data/config.js

export const CLARKHUB_CONFIG = {
  appName: 'ClarkHub',
  subtitle: 'Clark • Mabalacat • Angeles',
  version: '8.2',
  // Change these before sharing publicly
  adminSearchCommand: '::admin',
  adminPin: '1115!@',
  adminPhone: '+639772807085',
  adminEmail: 'clarkhub.pampanga@gmail.com',
  qrPhAccountName: 'ClarkHub Pampanga (QR Ph / GCash)',
  pricing: {
    standardMonthly: 100,
    topPinAddOn: 50,
    standardDays: 30,
    foundingTrialDays: 30,
    freeEditsPerCycle: 3,
  },
  backupReminderDays: 7,
  initialBroadcast: {
    enabled: true,
    severity: 'info', // 'info' | 'warning' | 'urgent'
    text: 'Founding Advertisers: First 30 days FREE for Clark, Mabalacat & Angeles dorms, food, laundry, trades & fiber agents (regular ₱100/mo).',
  },
};

export const CATEGORIES = [
  {
    id: 'rentals',
    label: 'Rentals',
    shortLabel: 'Rentals',
    priceUnit: '/mo',
    description: 'Bedspaces, dorms, solo rooms, studios & apartments',
  },
  {
    id: 'laundry',
    label: 'Laundry',
    shortLabel: 'Laundry',
    priceUnit: '/load',
    description: 'Wash-dry-fold, self-service & free dorm pickup',
  },
  {
    id: 'services',
    label: 'Services',
    shortLabel: 'Services',
    priceUnit: 'base',
    description: 'Plumbing, aircon cleaning, electrical & home repair',
  },
  {
    id: 'wifi',
    label: 'Wi-Fi & Fiber',
    shortLabel: 'Wi-Fi',
    priceUnit: '/mo',
    description: 'Converge, PLDT & prepaid fiber agents around Clark',
  },
  {
    id: 'food',
    label: 'Food & Menus',
    shortLabel: 'Food',
    priceUnit: 'menu',
    description: 'Graveyard silog, lutong bahay & BPO shift meals',
  },
  {
    id: 'market',
    label: 'Marketplace',
    shortLabel: 'Market',
    priceUnit: 'item',
    description: 'BPO headsets, appliances, motorbikes & pre-loved',
  },
];

export const AREAS = [
  'All Areas',
  'Clark Main Gate',
  'Mabalacat / Dau Gate',
  'Friendship Gate',
  'Mabiga',
  'Balibago',
  'Angeles City',
];

export const STORAGE_KEYS = {
  listings: 'clarkhub_v82_listings',
  ledger: 'clarkhub_v82_ledger',
  reports: 'clarkhub_v82_reports',
  blacklist: 'clarkhub_v82_blacklist',
  saved: 'clarkhub_v82_saved',
  hotlines: 'clarkhub_v82_hotlines',
  broadcast: 'clarkhub_v82_broadcast',
  lastBackup: 'clarkhub_v82_last_backup',
};

export const INITIAL_LEDGER = [
  {
    id: 'TX-2026-001',
    date: '2026-11-28',
    adCode: 'CH-101',
    adTitle: 'MT Dorm — Smart Aircon Bedspace & Solo Rooms',
    category: 'rentals',
    type: 'Paid', // 'Paid' | 'Free Comp' | 'Void'
    daysAdded: 30,
    amountPHP: 150,
    method: 'QR Ph / GCash',
    refNumber: 'GC-884910', // Try reusing this in Admin to test duplicate blocking
    note: 'Standard ₱100 + Top Pin ₱50',
  },
  {
    id: 'TX-2026-002',
    date: '2026-11-05',
    adCode: 'CH-102',
    adTitle: 'Cozy Studio Unit w/ Own CR & Submeter',
    category: 'rentals',
    type: 'Paid',
    daysAdded: 30,
    amountPHP: 100,
    method: 'QR Ph / GCash',
    refNumber: 'GC-882301',
    note: '30-Day Standard Pass',
  },
  {
    id: 'TX-2026-003',
    date: '2026-11-04',
    adCode: 'CH-103',
    adTitle: 'SpinFresh Laundry Shop — Free Dorm Pickup',
    category: 'laundry',
    type: 'Free Comp',
    daysAdded: 30,
    amountPHP: 0,
    method: 'Admin Comp',
    refNumber: 'COMP-FOUNDING-01',
    note: 'Founding Advertiser 30-day trial',
  },
  {
    id: 'TX-2026-004',
    date: '2026-11-26',
    adCode: 'CH-104',
    adTitle: 'Kuya Jun Plumbing & Aircon Home Rescue',
    category: 'services',
    type: 'Paid',
    daysAdded: 30,
    amountPHP: 100,
    method: 'QR Ph / GCash',
    refNumber: 'QR-991042',
    note: '30-Day Standard Pass',
  },
  {
    id: 'TX-2026-005',
    date: '2026-11-30',
    adCode: 'CH-105',
    adTitle: 'Converge Super FiberX — Clark & Mabalacat Agent',
    category: 'wifi',
    type: 'Paid',
    daysAdded: 30,
    amountPHP: 150,
    method: 'QR Ph / GCash',
    refNumber: 'GC-885420',
    note: 'Standard ₱100 + Top Pin ₱50',
  },
];

export const INITIAL_REPORTS = [
  {
    id: 'REP-001',
    createdAt: '2026-12-02',
    adCode: 'CH-102',
    adTitle: 'Cozy Studio Unit w/ Own CR & Submeter',
    reason: 'Room Full / Outdated Slots',
    note: 'Texted owner yesterday, studio with aircon might already be taken.',
    status: 'Pending', // 'Pending' | 'Paused' | 'Dismissed' | 'Removed'
  },
  {
    id: 'REP-002',
    createdAt: '2026-12-03',
    adCode: 'CH-107',
    adTitle: "Ate Mel's Lutong Bahay & Graveyard Silog",
    reason: 'Wrong Hours / Closed',
    note: 'Ordered around 4:30 AM and they were already sold out of Tapsilog.',
    status: 'Pending',
  },
];

export const INITIAL_BLACKLIST = [
  {
    phone: '+639065550199',
    reason: 'Asked renters for GCash reservation fee before viewing.',
    blockedAt: '2026-11-29',
  },
];
