import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search, MapPin, Phone, MessageSquare, Shield, ShieldCheck, ShieldAlert,
  Heart, Plus, Home, Compass, LifeBuoy, User, LogOut, X, Check, CheckCircle2,
  AlertTriangle, Sparkles, SlidersHorizontal, ArrowUp, ChevronRight, ChevronDown,
  Copy, Download, Trash2, RotateCcw, Edit3, Eye, Clock, Calendar, Receipt,
  CreditCard, TrendingUp, FileText, Flag, Megaphone, Utensils, Wrench,
  ShoppingBag, Building2, Star, Info, RefreshCw, Lock, Unlock, PlusCircle,
  MinusCircle, Share2, ExternalLink, Ban, Award, Filter, Layers, Database
} from 'lucide-react';

// ============================================================================
// UTILITY HELPERS (Dates, Currency, Safe LocalStorage, Downloads)
// ============================================================================
const TODAY_STR = '2026-12-01'; // Aligned to current date context

function addDays(dateStr, days) {
  const base = dateStr ? new Date(dateStr + 'T00:00:00') : new Date(TODAY_STR + 'T00:00:00');
  base.setDate(base.getDate() + Number(days));
  return base.toISOString().split('T')[0];
}

function daysBetween(dateStrA, dateStrB) {
  const a = new Date(dateStrA + 'T00:00:00');
  const b = new Date(dateStrB + 'T00:00:00');
  return Math.ceil((b - a) / (1000 * 60 * 60 * 24));
}

function stackExpiry(currentExpiry, daysToAdd) {
  const isActive = currentExpiry && daysBetween(TODAY_STR, currentExpiry) > 0;
  const base = isActive ? currentExpiry : TODAY_STR;
  return addDays(base, daysToAdd);
}

function formatPHP(amount) {
  return `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function formatDateReadable(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function maskPhone(phone) {
  if (!phone) return '+63 9•• ••• ••••';
  const clean = phone.replace(/\s+/g, '');
  if (clean.length < 8) return phone;
  return `${clean.slice(0, 6)} ••• ${clean.slice(-3)}`;
}

function generateId(prefix = 'ID') {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (e) {
    console.error('Download failed:', e);
  }
}

// ============================================================================
// INITIAL SEED DATA (Realistic Clark, Mabalacat, Dau & Angeles Pampanga)
// ============================================================================
const STORAGE_KEY = 'clarkhub_v7_state_v1';

const INITIAL_PLANS = {
  boosts: [
    { id: 'plan-7d', title: '7-Day Spotlight', days: 7, price: 99, tag: 'Quick Boost' },
    { id: 'plan-15d', title: '15-Day Spotlight', days: 15, price: 179, tag: 'Popular' },
    { id: 'plan-30d', title: '30-Day Spotlight', days: 30, price: 299, tag: 'Best Value' },
  ],
  extensions: [
    { id: 'ext-15d', title: '+15 Days Extension', days: 15, price: 179 },
    { id: 'ext-30d', title: '+30 Days Extension', days: 30, price: 299 },
  ],
};

const INITIAL_BROADCAST = {
  enabled: true,
  severity: 'amber', // 'amber' | 'red' | 'navy'
  message: 'PELCO II Advisory: Scheduled line maintenance along Mabiga–Dau Highway tomorrow 8AM–12NN. Charge devices & powerbanks.',
};

const INITIAL_VERIFIED_SELLERS = {
  'user-landlord': true,
  'user-mel': true,
  'user-spinfresh': true,
  'user-clarkpure': true,
};

const INITIAL_LISTINGS = [
  {
    id: 'lst-mtdorm',
    category: 'Rentals',
    title: 'MT Dorm — Smart Aircon Bedspace',
    area: 'Mabiga',
    landmark: '7 mins to Clark Mabalacat Gate • Near McDo Mabiga',
    price: 4000,
    priceLabel: '₱4,000 – ₱4,500/mo',
    isFeatured: true,
    featuredExpiry: addDays(TODAY_STR, 12),
    status: 'active', // 'active' | 'under_review' | 'hidden' | 'full'
    adminNotice: '',
    ownerId: 'user-landlord',
    ownerName: 'MT Dorm Management (Kuya Mark)',
    ownerPhone: '+639175551234',
    contactPref: 'Call & SMS',
    contactHours: '7AM–10PM (Graveyard Friendly SMS)',
    views: 342,
    createdAt: addDays(TODAY_STR, -5),
    lastConfirmedAt: addDays(TODAY_STR, -1),
    description: 'Clean, modern 3-storey smart dormitory built for Clark BPO workers & students. 6 bedspaces per room with individual privacy curtains, personal locker, reading light, and universal outlet. 24/7 CCTV and biometric gate access.',
    rental: {
      propertyType: 'Bedspace / Dorm',
      hasTieredBunks: true,
      upperPrice: 4000,
      lowerPrice: 4500,
      upperSlots: 3,
      lowerSlots: 2,
      billsSetup: 'All-In / Free Bills',
      billsNote: 'Water, Electric & 300Mbps Fiber WiFi included',
      moveInTerms: '1 Mo Adv + 1 Mo Dep',
      advanceMonths: 1,
      depositMonths: 1,
      extraDeposit: 0,
      extraDepositLabel: '',
      amenities: ['24/7 No Curfew', 'Aircon', 'Fiber WiFi', 'CCTV', 'Individual Locker', 'Biometric Gate'],
      nearby: ['Clark Mabalacat Gate (7m)', 'SpinFresh Laundry (2m)', '7-Eleven Mabiga (3m)'],
    },
  },
  {
    id: 'lst-studio-dau',
    category: 'Rentals',
    title: 'Cozy Studio Type Unit w/ Own CR',
    area: 'Mabalacat / Dau Gate',
    landmark: '5 mins to Clark Mabalacat Gate • Lakandula St., Dau',
    price: 5000,
    priceLabel: '₱5,000/mo',
    isFeatured: true,
    featuredExpiry: addDays(TODAY_STR, 4),
    status: 'active',
    adminNotice: '',
    ownerId: 'user-dau-owner',
    ownerName: 'Aling Rosa Apartments',
    ownerPhone: '+639184442211',
    contactPref: 'SMS Only',
    contactHours: '8AM–8PM Daily',
    views: 218,
    createdAt: addDays(TODAY_STR, -8),
    lastConfirmedAt: addDays(TODAY_STR, -3),
    description: 'Private solo or couple studio unit with own tiled CR, kitchen sink, and secure covered motorcycle parking. Quiet compound ideal for BPO graveyard shift sleepers.',
    rental: {
      propertyType: 'Studio Unit',
      hasTieredBunks: false,
      billsSetup: 'Own Submeter / Excl. Bills',
      billsNote: 'Own AEC/PELCO submeter & water meter',
      moveInTerms: '1 Mo Adv + 1 Mo Dep',
      advanceMonths: 1,
      depositMonths: 1,
      extraDeposit: 1500,
      extraDepositLabel: 'Electric Submeter Deposit',
      amenities: ['24/7 No Curfew', 'Own CR', 'Parking', 'Kitchen Sink'],
      nearby: ['Dau Bus Terminal (4m)', 'Clark Mabalacat Gate (5m)', 'Puregold Dau (6m)'],
    },
  },
  {
    id: 'lst-1br-balibago',
    category: 'Rentals',
    title: '1BR Concrete Apartment Unit',
    area: 'Balibago',
    landmark: '6 mins to Clark Main Gate • Near SM City Clark',
    price: 8500,
    priceLabel: '₱8,500/mo',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-balibago-apt',
    ownerName: 'Santos Residences',
    ownerPhone: '+639193334455',
    contactPref: 'Call & SMS',
    contactHours: '9AM–7PM',
    views: 164,
    createdAt: addDays(TODAY_STR, -12),
    lastConfirmedAt: addDays(TODAY_STR, -4),
    description: 'Spacious 1-bedroom concrete apartment with living area, laundry area, and aircon provision. Walking distance to jeepney terminal going to Clark Main Gate & SM Clark.',
    rental: {
      propertyType: 'Apartment',
      hasTieredBunks: false,
      billsSetup: 'Own Submeter / Excl. Bills',
      billsNote: 'Direct AEC electric meter & ACWD water',
      moveInTerms: '1 Mo Adv + 1 Mo Dep',
      advanceMonths: 1,
      depositMonths: 1,
      extraDeposit: 2000,
      extraDepositLabel: 'Utility Security Deposit',
      amenities: ['24/7 No Curfew', 'Own CR', 'Parking', 'Aircon'],
      nearby: ['SM City Clark (6m)', 'Clark Main Gate (6m)', 'Ospital Ning Angeles (10m)'],
    },
  },
  {
    id: 'lst-friendship-room',
    category: 'Rentals',
    title: 'Solo Fan/AC Room near Friendship Gate',
    area: 'Friendship Gate',
    landmark: '4 mins to Clark Friendship Gate • Koreatown Strip',
    price: 4500,
    priceLabel: '₱4,500/mo',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-friend-host',
    ownerName: 'Kuya Dennis Rooms',
    ownerPhone: '+639278889900',
    contactPref: 'SMS Only',
    contactHours: '10AM–9PM',
    views: 97,
    createdAt: addDays(TODAY_STR, -22),
    lastConfirmedAt: addDays(TODAY_STR, -19), // >14 days old -> triggers "Unconfirmed — Text to verify"
    description: 'Budget-friendly solo room near Korean restaurants and Friendship Gate jeepneys. Shared clean bathroom (2 rooms per CR). Free high-speed WiFi.',
    rental: {
      propertyType: 'Solo Room',
      hasTieredBunks: false,
      billsSetup: 'All-In / Free Bills',
      billsNote: 'Free water & WiFi; +₱800 if bringing aircon',
      moveInTerms: 'No Security Deposit',
      advanceMonths: 1,
      depositMonths: 0,
      extraDeposit: 0,
      extraDepositLabel: '',
      amenities: ['24/7 No Curfew', 'Fiber WiFi'],
      nearby: ['Clark Friendship Gate (4m)', 'Koreatown Angeles (2m)'],
    },
  },
  {
    id: 'lst-condo-clark',
    category: 'Rentals',
    title: 'Fully Furnished Studio Condo — Main Gate',
    area: 'Clark Main Gate',
    landmark: '3 mins to SM Clark & Clark Main Gate',
    price: 14500,
    priceLabel: '₱14,500/mo',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-condo-mgr',
    ownerName: 'ClarkStay Units',
    ownerPhone: '+639176667788',
    contactPref: 'Call & SMS',
    contactHours: '8AM–9PM',
    views: 189,
    createdAt: addDays(TODAY_STR, -3),
    lastConfirmedAt: addDays(TODAY_STR, -1),
    description: 'Move-in ready condo studio with inverter split-type aircon, fridge, induction cooker, hot/cold shower, and 24/7 lobby security.',
    rental: {
      propertyType: 'Condo',
      hasTieredBunks: false,
      billsSetup: 'Own Submeter / Excl. Bills',
      billsNote: 'Assoc dues included; tenant pays electric & water',
      moveInTerms: '1 Mo Adv + 1 Mo Dep',
      advanceMonths: 1,
      depositMonths: 1,
      extraDeposit: 0,
      extraDepositLabel: '',
      amenities: ['24/7 No Curfew', 'Aircon', 'Fiber WiFi', 'Own CR', 'Parking'],
      nearby: ['SM City Clark (3m)', 'Clark Main Gate (3m)', 'The Medical City Clark (12m)'],
    },
  },
  {
    id: 'lst-food-mel',
    category: 'Food & Menus',
    title: "Ate Mel's Lutong Bahay & Graveyard Silog",
    area: 'Mabiga',
    landmark: 'Mabiga / Dau Delivery • Free delivery near MT Dorm',
    price: 85,
    priceLabel: 'Starts at ₱85',
    isFeatured: true,
    featuredExpiry: addDays(TODAY_STR, 9),
    status: 'active',
    adminNotice: '',
    ownerId: 'user-mel',
    ownerName: 'Ate Mel Kitchen',
    ownerPhone: '+639261112233',
    contactPref: 'SMS Only',
    contactHours: 'Graveyard Friendly 6PM–6AM',
    views: 285,
    createdAt: addDays(TODAY_STR, -6),
    lastConfirmedAt: TODAY_STR,
    description: 'Freshly cooked lutong bahay ulam and hot silog meals for Clark BPO night shift & morning out workers. Free delivery within Mabiga dorms (min ₱150) or Maxim/Grab ready.',
    food: {
      isOpen: true,
      hours: '6:00 PM – 6:00 AM Daily',
      deliveryOptions: ['24/7 / Graveyard Friendly', 'Maxim/Grab Ready', 'Free Nearby Delivery'],
      menu: [
        { id: 'm1', name: 'Tapsilog (Beef Tapa + Garlic Rice + Egg)', price: 110 },
        { id: 'm2', name: 'Pork Sisig w/ Rice & Egg', price: 120 },
        { id: 'm3', name: 'Chicken Adobo Lutong Bahay (Solo)', price: 85 },
        { id: 'm4', name: 'Longsilog Pampanga Special', price: 95 },
        { id: 'm5', name: 'Iced Brewed Coffee (16oz BPO Booster)', price: 55 },
      ],
    },
  },
  {
    id: 'lst-food-bento',
    category: 'Food & Menus',
    title: 'Clark Night Shift Bento & Wings',
    area: 'Balibago',
    landmark: 'Balibago / Main Gate • Maxim & Grab Ready',
    price: 135,
    priceLabel: 'Starts at ₱135',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-bento',
    ownerName: 'NightShift Kitchenette',
    ownerPhone: '+639159998877',
    contactPref: 'Call & SMS',
    contactHours: '5PM–4AM',
    views: 152,
    createdAt: addDays(TODAY_STR, -4),
    lastConfirmedAt: addDays(TODAY_STR, -1),
    description: 'Crispy flavored chicken wings and hearty bento rice bowls packed hot for Clark Freeport offices and Balibago dorms.',
    food: {
      isOpen: true,
      hours: '5:00 PM – 4:00 AM',
      deliveryOptions: ['24/7 / Graveyard Friendly', 'Maxim/Grab Ready', 'Pre-order / On-Demand'],
      menu: [
        { id: 'b1', name: '4pcs Garlic Parmesan Wings w/ Rice', price: 135 },
        { id: 'b2', name: '4pcs Soy Garlic Wings w/ Rice', price: 135 },
        { id: 'b3', name: 'Tonkatsu Bento Box w/ Coleslaw', price: 155 },
        { id: 'b4', name: '6pcs Wings Barkada Box (2 Flavors)', price: 199 },
      ],
    },
  },
  {
    id: 'lst-srv-laundry',
    category: 'Services',
    title: 'SpinFresh Laundry Shop — Free Dorm Pickup',
    area: 'Mabiga',
    landmark: 'Mabiga Highway • Serves Mabiga & Dau Dorms',
    price: 160,
    priceLabel: '₱160 / 7kg load',
    isFeatured: true,
    featuredExpiry: addDays(TODAY_STR, 18),
    status: 'active',
    adminNotice: '',
    ownerId: 'user-spinfresh',
    ownerName: 'SpinFresh Laundry Mabiga',
    ownerPhone: '+639172223344',
    contactPref: 'Call & SMS',
    contactHours: '7AM–8PM Daily',
    views: 198,
    createdAt: addDays(TODAY_STR, -10),
    lastConfirmedAt: addDays(TODAY_STR, -2),
    description: 'Wash, dry, and neatly folded clothes with free detergent & fabcon. Free dorm pickup and delivery around Mabiga and Dau!',
    service: {
      serviceType: 'Laundry Shop',
      turnaround: 'Same-Day (6 hrs) or Next-Day',
      options: ['Pickup & Delivery', 'Same-Day / Express'],
      rateNote: '₱160 per 7kg full service; +₱40 express 4-hr rush',
    },
  },
  {
    id: 'lst-srv-water',
    category: 'Services',
    title: 'ClarkPure Water Refilling Station',
    area: 'Mabalacat / Dau Gate',
    landmark: 'Dau & Mabiga • Free Doorstep Delivery',
    price: 30,
    priceLabel: '₱30 / 5-gal container',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-clarkpure',
    ownerName: 'ClarkPure Water Station',
    ownerPhone: '+639287776655',
    contactPref: 'Call & SMS',
    contactHours: '7AM–7PM',
    views: 134,
    createdAt: addDays(TODAY_STR, -7),
    lastConfirmedAt: addDays(TODAY_STR, -2),
    description: '21-stage purified & alkaline drinking water. DOH-tested monthly. Free delivery to dorms, apartments, and offices (min 2 containers).',
    service: {
      serviceType: 'Water Refilling',
      turnaround: '30–60 mins delivery',
      options: ['Pickup & Delivery', 'Same-Day / Express'],
      rateNote: '₱30 Purified / ₱35 Alkaline per 5-gallon round or slim',
    },
  },
  {
    id: 'lst-srv-repair',
    category: 'Services',
    title: 'Kuya Jun Aircon & Motor Rescue',
    area: 'Balibago',
    landmark: 'Home Service — Clark, Balibago, Dau & Mabiga',
    price: 450,
    priceLabel: 'Starts at ₱450',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-jun',
    ownerName: 'Kuya Jun Tech Services',
    ownerPhone: '+639065554433',
    contactPref: 'Call & SMS',
    contactHours: '8AM–6PM (Emergency Motor Rescue till 10PM)',
    views: 112,
    createdAt: addDays(TODAY_STR, -9),
    lastConfirmedAt: addDays(TODAY_STR, -3),
    description: 'Window & split-type aircon cleaning, freon recharge, plus roadside motorcycle vulcanizing / battery jumpstart around Clark gates.',
    service: {
      serviceType: 'Repair & Maintenance',
      turnaround: 'Same-Day Home Service',
      options: ['Same-Day / Express'],
      rateNote: '₱450 Window AC Cleaning • ₱850 Split-Type • ₱250 Motor Rescue',
    },
  },
  {
    id: 'lst-mkt-click',
    category: 'Marketplace',
    title: 'Honda Click 125i (2023 Model) — Complete Papers',
    area: 'Clark Main Gate',
    landmark: 'Meetup at SM City Clark Parking',
    price: 58000,
    priceLabel: '₱58,000 (Negotiable)',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-landlord',
    ownerName: 'MT Dorm Management (Kuya Mark)',
    ownerPhone: '+639175551234',
    contactPref: 'Call & SMS',
    contactHours: '9AM–8PM',
    views: 241,
    createdAt: addDays(TODAY_STR, -4),
    lastConfirmedAt: addDays(TODAY_STR, -1),
    description: 'Well-maintained daily service going to Clark Freeport. 14k odo, fresh tires, registered until 2027, original OR/CR on hand. RFS: Upgraded to ADV.',
    marketplace: {
      condition: 'Like New',
      fulfillment: ['SM Clark Meetup'],
    },
  },
  {
    id: 'lst-mkt-aircon',
    category: 'Marketplace',
    title: '0.75HP Inverter Window Aircon (TCL)',
    area: 'Mabiga',
    landmark: 'Pickup in Mabiga or Maxim Delivery',
    price: 7500,
    priceLabel: '₱7,500',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-seller-ac',
    ownerName: 'Jayson P.',
    ownerPhone: '+639179990011',
    contactPref: 'SMS Only',
    contactHours: '12NN–9PM',
    views: 129,
    createdAt: addDays(TODAY_STR, -6),
    lastConfirmedAt: addDays(TODAY_STR, -2),
    description: 'Super cold and energy-saving inverter window AC. Used for 10 months only, recently cleaned. RFS: Moving to an all-in aircon dorm.',
    marketplace: {
      condition: 'Good - Used',
      fulfillment: ['SM Clark Meetup', 'Maxim/Grab Ready'],
    },
  },
  {
    id: 'lst-mkt-headset',
    category: 'Marketplace',
    title: 'Jabra Evolve2 40 BPO Noise-Canceling Headset',
    area: 'Balibago',
    landmark: 'SM Clark Meetup or Maxim Ready',
    price: 2200,
    priceLabel: '₱2,200',
    isFeatured: false,
    featuredExpiry: null,
    status: 'active',
    adminNotice: '',
    ownerId: 'user-bpo-gear',
    ownerName: 'Carla BPO Gear',
    ownerPhone: '+639954443322',
    contactPref: 'SMS Only',
    contactHours: 'Graveyard Friendly 7PM–7AM',
    views: 88,
    createdAt: addDays(TODAY_STR, -2),
    lastConfirmedAt: TODAY_STR,
    description: 'Crystal-clear noise-canceling mic tested for WFH / hybrid Clark BPO accounts. USB-A plug & play, fresh ear cushions.',
    marketplace: {
      condition: 'Brand New',
      fulfillment: ['SM Clark Meetup', 'Maxim/Grab Ready'],
    },
  },
];

const INITIAL_HOTLINES = [
  {
    id: 'hl-911',
    title: 'National Emergency Hotline 911',
    type: 'Police',
    areas: ['Nationwide', 'Clark Freeport', 'Mabalacat / Dau', 'Angeles City'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 148,
    phones: [{ label: 'National Emergency 911 (24/7)', number: '911' }],
    details: [
      { label: 'Coverage', value: 'Police, Fire, Medical Emergency Nationwide' },
      { label: 'Quick Tip', value: 'State your exact landmark (e.g., Clark Main Gate, Mabiga Highway) immediately.' },
    ],
  },
  {
    id: 'hl-cdc',
    title: 'CDC Public Safety, Fire & Rescue',
    type: 'Ambulance & Rescue',
    areas: ['Clark Freeport'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 92,
    phones: [
      { label: 'CDC 24/7 Emergency Hotline', number: '+63455999000' },
      { label: 'CDC Fire & Rescue Direct', number: '+63455992199' },
    ],
    details: [
      { label: 'Address / Base', value: 'Bldg. 2127 C.P. Garcia St., Clark Freeport Zone' },
      { label: 'Hours', value: '24/7 Rapid Response inside Clark Freeport' },
    ],
  },
  {
    id: 'hl-pnp-mabalacat',
    title: 'Mabalacat City Police & Dau Sub-Station',
    type: 'Police',
    areas: ['Mabalacat / Dau'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 67,
    phones: [
      { label: 'Mabalacat PNP Hotline', number: '+639985985461' },
      { label: 'Dau Police Sub-Station', number: '+63453312016' },
    ],
    details: [
      { label: 'Landmark', value: 'McArthur Highway, Mabiga & Dau Terminal Area' },
      { label: 'Hours', value: '24/7 Police Assistance Desk' },
    ],
  },
  {
    id: 'hl-pnp-angeles4',
    title: 'Angeles City Police Station 4 (Balibago)',
    type: 'Police',
    areas: ['Angeles City'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 54,
    phones: [
      { label: 'Station 4 Desk Mobile', number: '+639985985449' },
      { label: 'Angeles City PNP Command', number: '+63453224567' },
    ],
    details: [
      { label: 'Coverage', value: 'Balibago, SM Clark Perimeter, Malabanias, Fields Ave' },
      { label: 'Hours', value: '24/7 Active Patrol' },
    ],
  },
  {
    id: 'hl-mcdrrmo',
    title: 'MCDRRMO Rescue & Ambulance (Mabalacat)',
    type: 'Ambulance & Rescue',
    areas: ['Mabalacat / Dau'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 81,
    phones: [
      { label: 'MCDRRMO 24/7 Rescue', number: '+639190664321' },
      { label: 'Landline Command', number: '+63456241122' },
    ],
    details: [
      { label: 'Services', value: 'Free Emergency Ambulance, Road Accident & Flood Rescue' },
      { label: 'Coverage', value: 'Mabiga, Dau, Tabun, Camachiles, Mabalacat' },
    ],
  },
  {
    id: 'hl-acdrrmo',
    title: 'Angeles City Command Center & Rescue',
    type: 'Ambulance & Rescue',
    areas: ['Angeles City'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 73,
    phones: [
      { label: 'ACDRRMO 24/7 Hotline', number: '+639178519581' },
      { label: 'Angeles Command Landline', number: '+63453227796' },
    ],
    details: [
      { label: 'Services', value: 'Emergency Medical Response, Traffic & Disaster Dispatch' },
      { label: 'Hours', value: '24/7 Operations' },
    ],
  },
  {
    id: 'hl-bfp',
    title: 'BFP Fire Stations — Mabalacat & Angeles',
    type: 'Fire Station',
    areas: ['Mabalacat / Dau', 'Angeles City'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 45,
    phones: [
      { label: 'BFP Mabalacat Fire', number: '+63453318529' },
      { label: 'BFP Angeles City Fire', number: '+63453222333' },
    ],
    details: [
      { label: 'Quick Tip', value: 'Mention nearest street corner or dorm name for faster fire truck routing.' },
    ],
  },
  {
    id: 'hl-hospitals',
    title: 'The Medical City Clark & Ospital Ning Angeles',
    type: 'Hospitals & ER',
    areas: ['Clark Freeport', 'Angeles City'],
    isEmergency: true,
    verifiedDate: 'Nov 2026',
    upvotes: 109,
    phones: [
      { label: 'The Medical City Clark ER', number: '+63453008888' },
      { label: 'Ospital Ning Angeles (ONA)', number: '+63458888688' },
    ],
    details: [
      { label: 'TMC Clark Address', value: '100 Gatwick Gateway, Clark Global City (24/7 ER & HMO)' },
      { label: 'ONA Address', value: 'Pampang, Angeles City (Public City Hospital)' },
    ],
  },
  {
    id: 'hl-utilities',
    title: 'Utilities: AEC, PELCO II, PrimeWater & ACWD',
    type: 'Utilities',
    areas: ['Mabalacat / Dau', 'Angeles City'],
    isEmergency: false,
    verifiedDate: 'Nov 2026',
    upvotes: 63,
    phones: [
      { label: 'Angeles Electric (AEC) Outage', number: '+63458882321' },
      { label: 'PELCO II (Mabalacat/Dau)', number: '+63459002471' },
      { label: 'PrimeWater Mabalacat', number: '+639178054123' },
    ],
    details: [
      { label: 'Hours', value: '24/7 Power Outage Reporting; 8AM–5PM Billing Inquiries' },
      { label: 'Tip', value: 'Keep your meter/account number ready when reporting brownouts.' },
    ],
  },
  {
    id: 'hl-commute',
    title: 'Clark Gate Commute & Shuttle Guide',
    type: 'Commute Tips',
    areas: ['Clark Freeport', 'Mabalacat / Dau', 'Angeles City'],
    isEmergency: false,
    verifiedDate: 'Dec 2026',
    upvotes: 134,
    phones: [],
    details: [
      { label: 'Clark Loop Bus (24/7)', value: 'SM City Clark ↔ Berthaphil ↔ Clark Global City ↔ Airport. Beep card / cash ₱20–₱35.' },
      { label: 'Mabiga / Dau to Mabalacat Gate', value: 'Tricycle or Jeepney to Dau/Mabalacat Gate (₱13–₱25), then Clark Loop or company shuttle.' },
      { label: 'Friendship Gate Route', value: 'Checkpoint / Holy Angel jeepney passes Koreatown & Friendship Gate (₱13–₱15).' },
      { label: 'Graveyard Shift Tip', value: 'Maxim & Grab operate 24/7 around Balibago, Dau & Mabiga.' },
    ],
  },
];

const INITIAL_SUBSCRIPTIONS = [
  {
    id: 'sub-101',
    userId: 'user-landlord',
    userName: 'MT Dorm Management (Kuya Mark)',
    userPhone: '+639175551234',
    listingId: 'lst-mtdorm',
    listingTitle: 'MT Dorm — Smart Aircon Bedspace',
    category: 'Rentals',
    planTitle: '30-Day Spotlight',
    price: 299,
    isComp: false,
    startDate: addDays(TODAY_STR, -18),
    expiryDate: addDays(TODAY_STR, 12),
    renewalIntent: 'Wants to Extend', // 'Wants to Extend' | 'Undecided' | 'Not Renewing'
    status: 'active', // 'active' | 'expired' | 'revoked'
    lastRef: 'GC-8849201',
  },
  {
    id: 'sub-102',
    userId: 'user-dau-owner',
    userName: 'Aling Rosa Apartments',
    userPhone: '+639184442211',
    listingId: 'lst-studio-dau',
    listingTitle: 'Cozy Studio Type Unit w/ Own CR',
    category: 'Rentals',
    planTitle: '15-Day Spotlight',
    price: 179,
    isComp: false,
    startDate: addDays(TODAY_STR, -11),
    expiryDate: addDays(TODAY_STR, 4), // Expiring Soon!
    renewalIntent: 'Wants to Extend',
    status: 'active',
    lastRef: 'QRPH-552109',
  },
  {
    id: 'sub-103',
    userId: 'user-mel',
    userName: 'Ate Mel Kitchen',
    userPhone: '+639261112233',
    listingId: 'lst-food-mel',
    listingTitle: "Ate Mel's Lutong Bahay & Graveyard Silog",
    category: 'Food & Menus',
    planTitle: '15-Day Spotlight (Free Comp)',
    price: 0,
    isComp: true,
    startDate: addDays(TODAY_STR, -6),
    expiryDate: addDays(TODAY_STR, 9),
    renewalIntent: 'Undecided',
    status: 'active',
    lastRef: 'ADMIN-COMP-LAUNCH',
  },
  {
    id: 'sub-104',
    userId: 'user-spinfresh',
    userName: 'SpinFresh Laundry Mabiga',
    userPhone: '+639172223344',
    listingId: 'lst-srv-laundry',
    listingTitle: 'SpinFresh Laundry Shop — Free Dorm Pickup',
    category: 'Services',
    planTitle: '30-Day Spotlight',
    price: 299,
    isComp: false,
    startDate: addDays(TODAY_STR, -12),
    expiryDate: addDays(TODAY_STR, 18),
    renewalIntent: 'Wants to Extend',
    status: 'active',
    lastRef: 'GC-7712044',
  },
  {
    id: 'sub-105',
    userId: 'user-bento',
    userName: 'NightShift Kitchenette',
    userPhone: '+639159998877',
    listingId: 'lst-food-bento',
    listingTitle: 'Clark Night Shift Bento & Wings',
    category: 'Food & Menus',
    planTitle: '7-Day Spotlight',
    price: 99,
    isComp: false,
    startDate: addDays(TODAY_STR, -15),
    expiryDate: addDays(TODAY_STR, -8),
    renewalIntent: 'Not Renewing',
    status: 'expired',
    lastRef: 'GC-6601922',
  },
  {
    id: 'sub-106',
    userId: 'user-condo-mgr',
    userName: 'ClarkStay Units',
    userPhone: '+639176667788',
    listingId: 'lst-condo-clark',
    listingTitle: 'Fully Furnished Studio Condo — Main Gate',
    category: 'Rentals',
    planTitle: '7-Day Spotlight (Free Comp)',
    price: 0,
    isComp: true,
    startDate: addDays(TODAY_STR, -10),
    expiryDate: addDays(TODAY_STR, -3),
    renewalIntent: 'Undecided',
    status: 'expired',
    lastRef: 'ADMIN-COMP-02',
  },
];

const INITIAL_TRANSACTIONS = [
  {
    id: 'CH-2026-1041',
    date: addDays(TODAY_STR, -18),
    time: '09:14 AM',
    userId: 'user-landlord',
    userName: 'MT Dorm Management (Kuya Mark)',
    userPhone: '+639175551234',
    listingId: 'lst-mtdorm',
    listingTitle: 'MT Dorm — Smart Aircon Bedspace',
    category: 'Rentals',
    planTitle: '30-Day Spotlight',
    daysAdded: 30,
    coverageStart: addDays(TODAY_STR, -18),
    coverageEnd: addDays(TODAY_STR, 12),
    method: 'GCash',
    refNo: 'GC-8849201',
    amount: 299,
    promoValue: 0,
    status: 'PAID', // 'PAID' | 'FREE COMP' | 'REFUNDED'
  },
  {
    id: 'CH-2026-1038',
    date: addDays(TODAY_STR, -35),
    time: '02:45 PM',
    userId: 'user-landlord',
    userName: 'MT Dorm Management (Kuya Mark)',
    userPhone: '+639175551234',
    listingId: 'lst-mtdorm',
    listingTitle: 'MT Dorm — Smart Aircon Bedspace',
    category: 'Rentals',
    planTitle: '+15 Days Extension (Admin Grant)',
    daysAdded: 15,
    coverageStart: addDays(TODAY_STR, -35),
    coverageEnd: addDays(TODAY_STR, -20),
    method: 'Admin Complimentary Grant',
    refNo: 'ADMIN-COMP-EARLY',
    amount: 0,
    promoValue: 179,
    status: 'FREE COMP',
  },
  {
    id: 'CH-2026-1042',
    date: addDays(TODAY_STR, -11),
    time: '04:20 PM',
    userId: 'user-dau-owner',
    userName: 'Aling Rosa Apartments',
    userPhone: '+639184442211',
    listingId: 'lst-studio-dau',
    listingTitle: 'Cozy Studio Type Unit w/ Own CR',
    category: 'Rentals',
    planTitle: '15-Day Spotlight',
    daysAdded: 15,
    coverageStart: addDays(TODAY_STR, -11),
    coverageEnd: addDays(TODAY_STR, 4),
    method: 'QRPh',
    refNo: 'QRPH-552109',
    amount: 179,
    promoValue: 0,
    status: 'PAID',
  },
  {
    id: 'CH-2026-1045',
    date: addDays(TODAY_STR, -12),
    time: '11:05 AM',
    userId: 'user-spinfresh',
    userName: 'SpinFresh Laundry Mabiga',
    userPhone: '+639172223344',
    listingId: 'lst-srv-laundry',
    listingTitle: 'SpinFresh Laundry Shop — Free Dorm Pickup',
    category: 'Services',
    planTitle: '30-Day Spotlight',
    daysAdded: 30,
    coverageStart: addDays(TODAY_STR, -12),
    coverageEnd: addDays(TODAY_STR, 18),
    method: 'GCash',
    refNo: 'GC-7712044',
    amount: 299,
    promoValue: 0,
    status: 'PAID',
  },
  {
    id: 'CH-2026-1047',
    date: addDays(TODAY_STR, -6),
    time: '06:30 PM',
    userId: 'user-mel',
    userName: 'Ate Mel Kitchen',
    userPhone: '+639261112233',
    listingId: 'lst-food-mel',
    listingTitle: "Ate Mel's Lutong Bahay & Graveyard Silog",
    category: 'Food & Menus',
    planTitle: '15-Day Spotlight (Free Comp)',
    daysAdded: 15,
    coverageStart: addDays(TODAY_STR, -6),
    coverageEnd: addDays(TODAY_STR, 9),
    method: 'Admin Complimentary Grant',
    refNo: 'ADMIN-COMP-LAUNCH',
    amount: 0,
    promoValue: 179,
    status: 'FREE COMP',
  },
  {
    id: 'CH-2026-1030',
    date: addDays(TODAY_STR, -15),
    time: '08:12 PM',
    userId: 'user-bento',
    userName: 'NightShift Kitchenette',
    userPhone: '+639159998877',
    listingId: 'lst-food-bento',
    listingTitle: 'Clark Night Shift Bento & Wings',
    category: 'Food & Menus',
    planTitle: '7-Day Spotlight',
    daysAdded: 7,
    coverageStart: addDays(TODAY_STR, -15),
    coverageEnd: addDays(TODAY_STR, -8),
    method: 'GCash',
    refNo: 'GC-6601922',
    amount: 99,
    promoValue: 0,
    status: 'PAID',
  },
];

const INITIAL_REPORTS = [
  {
    id: 'rep-201',
    listingId: 'lst-friendship-room',
    listingTitle: 'Solo Fan/AC Room near Friendship Gate',
    sellerId: 'user-friend-host',
    sellerName: 'Kuya Dennis Rooms',
    sellerPhone: '+639278889900',
    reason: 'Outdated / Already Full',
    notes: 'Texted yesterday and owner said solo room is currently occupied until next month.',
    reporterName: 'Guest Resident',
    reporterCount: 2,
    createdAt: addDays(TODAY_STR, -1),
    status: 'Pending Review', // 'Pending Review' | 'Under Review' | 'Resolved'
    internalNote: '',
  },
  {
    id: 'rep-202',
    listingId: 'lst-mkt-aircon',
    listingTitle: '0.75HP Inverter Window Aircon (TCL)',
    sellerId: 'user-seller-ac',
    sellerName: 'Jayson P.',
    sellerPhone: '+639179990011',
    reason: 'Suspicious / Deposit Requested',
    notes: 'Asked for ₱500 reservation fee via GCash before meetup. Please verify.',
    reporterName: 'Rico M. (BPO Worker)',
    reporterCount: 1,
    createdAt: TODAY_STR,
    status: 'Pending Review',
    internalNote: '',
  },
];

const INITIAL_SUGGESTIONS = [
  {
    id: 'sug-301',
    targetHotlineId: 'hl-utilities',
    targetTitle: 'Utilities: AEC, PELCO II, PrimeWater & ACWD',
    type: 'Update Existing',
    details: 'ACWD Angeles City Water District also has a new Viber/SMS textline: +639175558899.',
    submittedBy: 'Mia (Balibago Resident)',
    createdAt: addDays(TODAY_STR, -1),
    status: 'Pending',
  },
  {
    id: 'sug-302',
    targetHotlineId: null,
    targetTitle: 'Barangay Mabiga Hall & Tanod 24/7 Desk',
    type: 'New Hotline',
    details: 'Area: Mabalacat / Dau. Phone: +63453314455. Helpful for barangay clearance & noise/curfew concerns.',
    submittedBy: 'Guest Resident',
    createdAt: TODAY_STR,
    status: 'Pending',
  },
];

const INITIAL_TRASH = [
  {
    id: 'tr-401',
    itemType: 'Listing',
    title: 'Old Bedspace in Camachiles (Sold/Closed)',
    deletedAt: addDays(TODAY_STR, -4),
    reason: 'Marked closed by landlord',
    payload: {
      id: 'lst-old-camachiles',
      category: 'Rentals',
      title: 'Old Bedspace in Camachiles (Sold/Closed)',
      area: 'Mabalacat / Dau Gate',
      landmark: 'Camachiles Highway',
      price: 3500,
      priceLabel: '₱3,500/mo',
      isFeatured: false,
      featuredExpiry: null,
      status: 'active',
      adminNotice: '',
      ownerId: 'user-dau-owner',
      ownerName: 'Aling Rosa Apartments',
      ownerPhone: '+639184442211',
      contactPref: 'SMS Only',
      contactHours: '8AM–8PM',
      views: 44,
      createdAt: addDays(TODAY_STR, -25),
      lastConfirmedAt: addDays(TODAY_STR, -25),
      description: 'Budget bedspace in Camachiles.',
      rental: {
        propertyType: 'Bedspace / Dorm',
        hasTieredBunks: false,
        billsSetup: 'All-In / Free Bills',
        moveInTerms: '1 Mo Adv + 1 Mo Dep',
        advanceMonths: 1,
        depositMonths: 1,
        extraDeposit: 0,
        amenities: ['24/7 No Curfew'],
        nearby: ['Dau Gate (8m)'],
      },
    },
  },
];

const INITIAL_AUDIT_LOG = [
  { id: 'aud-1', date: addDays(TODAY_STR, -18), actor: 'System / GCash', action: 'Spotlight Activated', detail: 'MT Dorm — 30-Day Spotlight (₱299, Ref: GC-8849201)' },
  { id: 'aud-2', date: addDays(TODAY_STR, -6), actor: 'Admin', action: 'Free Comp Granted', detail: "Ate Mel's Lutong Bahay — +15 Days Free Comp (₱0.00)" },
  { id: 'aud-3', date: addDays(TODAY_STR, -4), actor: 'Admin', action: 'Moved to Trash', detail: 'Old Bedspace in Camachiles (30-day recovery vault)' },
];

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  // Load persisted state safely
  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('LocalStorage unavailable, using defaults.');
    }
    return null;
  };

  const saved = useMemo(() => loadState(), []);

  // Core Persisted States
  const [plans, setPlans] = useState(saved?.plans || INITIAL_PLANS);
  const [listings, setListings] = useState(saved?.listings || INITIAL_LISTINGS);
  const [hotlines, setHotlines] = useState(saved?.hotlines || INITIAL_HOTLINES);
  const [subscriptions, setSubscriptions] = useState(saved?.subscriptions || INITIAL_SUBSCRIPTIONS);
  const [transactions, setTransactions] = useState(saved?.transactions || INITIAL_TRANSACTIONS);
  const [reports, setReports] = useState(saved?.reports || INITIAL_REPORTS);
  const [suggestions, setSuggestions] = useState(saved?.suggestions || INITIAL_SUGGESTIONS);
  const [trash, setTrash] = useState(saved?.trash || INITIAL_TRASH);
  const [auditLog, setAuditLog] = useState(saved?.auditLog || INITIAL_AUDIT_LOG);
  const [broadcast, setBroadcast] = useState(saved?.broadcast || INITIAL_BROADCAST);
  const [bookmarks, setBookmarks] = useState(saved?.bookmarks || ['lst-mtdorm', 'lst-food-mel']);
  const [verifiedSellers, setVerifiedSellers] = useState(saved?.verifiedSellers || INITIAL_VERIFIED_SELLERS);

  // Auth / User State (Default: Guest Mode)
  const [currentUser, setCurrentUser] = useState(saved?.currentUser || null);
  // currentUser shape: { id, name, phone, role: 'resident'|'landlord'|'seller'|'admin', isVerified: true }

  // Navigation & UI State
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'saved' | 'post' | 'localhub' | 'myads' | 'admin'
  const [myAdsSubTab, setMyAdsSubTab] = useState('listings'); // 'listings' | 'receipts'
  const [adminSubTab, setAdminSubTab] = useState('overview'); // 'overview' | 'reports' | 'subscribers' | 'financials' | 'localhub' | 'vault'
  const [showBroadcast, setShowBroadcast] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const scrollContainerRef = useRef(null);

  // Explore Filter State
  const [activeCategory, setActiveCategory] = useState('Rentals');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [sortBy, setSortBy] = useState('Featured First');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [filters, setFilters] = useState({
    maxBudget: '',
    propertyType: '',
    billsSetup: '',
    moveInTerms: '',
    amenities: [],
    deliveryOption: '',
    serviceType: '',
    serviceOption: '',
    condition: '',
    fulfillment: '',
  });

  // Local Hub Filter State
  const [hlSearch, setHlSearch] = useState('');
  const [hlArea, setHlArea] = useState('All Areas');
  const [hlType, setHlType] = useState('All');

  // Modals & Drawers
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [contactSheetListing, setContactSheetListing] = useState(null);
  const [contactCartSummary, setContactCartSummary] = useState('');
  const [reportModalListing, setReportModalListing] = useState(null);
  const [receiptModalTx, setReceiptModalTx] = useState(null);
  const [suggestionModalTarget, setSuggestionModalTarget] = useState(null); // null | { targetHotlineId, targetTitle }
  const [confirmPopup, setConfirmPopup] = useState(null); // Mandatory Confirmation Pop-Up payload
  const [toast, setToast] = useState(null);

  // Persist to LocalStorage
  useEffect(() => {
    try {
      const payload = {
        plans, listings, hotlines, subscriptions, transactions,
        reports, suggestions, trash, auditLog, broadcast,
        bookmarks, verifiedSellers, currentUser,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      // ignore storage quota errors
    }
  }, [plans, listings, hotlines, subscriptions, transactions, reports, suggestions, trash, auditLog, broadcast, bookmarks, verifiedSellers, currentUser]);

  // Toast helper
  const triggerToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  // Audit Log helper
  const logAudit = (action, detail, actor = currentUser?.role === 'admin' ? 'Admin' : currentUser?.name || 'System') => {
    setAuditLog((prev) => [{ id: generateId('aud'), date: TODAY_STR, actor, action, detail }, ...prev]);
  };

  // Derived Role / Subscription Checks
  const isAdmin = currentUser?.role === 'admin';
  const userSubscriptions = useMemo(
    () => (currentUser ? subscriptions.filter((s) => s.userId === currentUser.id) : []),
    [subscriptions, currentUser]
  );
  const hasActiveSubscription = useMemo(
    () => userSubscriptions.some((s) => s.status === 'active' && daysBetween(TODAY_STR, s.expiryDate) >= 0),
    [userSubscriptions]
  );
  const userHasAdminNotice = useMemo(
    () => (currentUser ? listings.some((l) => l.ownerId === currentUser.id && (l.status === 'under_review' || l.status === 'hidden')) : false),
    [listings, currentUser]
  );

  // Admin Live Badges
  const pendingReportsCount = reports.filter((r) => r.status === 'Pending Review').length;
  const pendingSuggestionsCount = suggestions.filter((s) => s.status === 'Pending').length;
  const expiringSubsCount = subscriptions.filter((s) => s.status === 'active' && daysBetween(TODAY_STR, s.expiryDate) <= 5 && daysBetween(TODAY_STR, s.expiryDate) >= 0).length;
  const totalAdminAlerts = pendingReportsCount + pendingSuggestionsCount + expiringSubsCount;

  // Scroll handler for Back to Top
  const handleScroll = (e) => {
    setShowBackToTop(e.target.scrollTop > 280);
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reset Demo Data
  const handleResetDemo = () => {
    setPlans(INITIAL_PLANS);
    setListings(INITIAL_LISTINGS);
    setHotlines(INITIAL_HOTLINES);
    setSubscriptions(INITIAL_SUBSCRIPTIONS);
    setTransactions(INITIAL_TRANSACTIONS);
    setReports(INITIAL_REPORTS);
    setSuggestions(INITIAL_SUGGESTIONS);
    setTrash(INITIAL_TRASH);
    setAuditLog(INITIAL_AUDIT_LOG);
    setBroadcast(INITIAL_BROADCAST);
    setBookmarks(['lst-mtdorm', 'lst-food-mel']);
    setVerifiedSellers(INITIAL_VERIFIED_SELLERS);
    triggerToast('Demo data restored to fresh ClarkHub v7 defaults.');
  };

  // Export Backup JSON
  const handleExportBackup = () => {
    const data = { exportedAt: new Date().toISOString(), plans, listings, hotlines, subscriptions, transactions, reports, suggestions, trash, auditLog, broadcast };
    downloadTextFile(`clarkhub-backup-${TODAY_STR}.json`, JSON.stringify(data, null, 2), 'application/json');
    triggerToast('Backup JSON downloaded!');
  };

  // Copy helper
  const copyToClipboard = (text, label = 'Copied to clipboard!') => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    triggerToast(label);
  };

  // Bookmark toggle
  const toggleBookmark = (listingId) => {
    setBookmarks((prev) => {
      const exists = prev.includes(listingId);
      triggerToast(exists ? 'Removed from Saved' : 'Saved to bookmarks!');
      return exists ? prev.filter((id) => id !== listingId) : [...prev, listingId];
    });
  };

  // ============================================================================
  // CORE SUBSCRIPTION / BOOST EXECUTION (Always triggered AFTER Confirmation Pop-Up)
  // ============================================================================
  const executeBoostOrSubAction = (payload) => {
    const {
      mode, // 'NEW_BOOST' | 'STACK_PAID' | 'STACK_FREE' | 'ADMIN_EDIT' | 'REVOKE' | 'REFUND'
      listingId, listingTitle, category, userId, userName, userPhone,
      planTitle, daysAdded, amount, promoValue, method, refNo,
      currentExpiry, newExpiry, subId, txId, customReason
    } = payload;

    if (mode === 'REVOKE') {
      setSubscriptions((prev) => prev.map((s) => (s.id === subId ? { ...s, status: 'revoked' } : s)));
      setListings((prev) => prev.map((l) => (l.id === listingId ? { ...l, isFeatured: false, featuredExpiry: null } : l)));
      logAudit('Access Revoked', `${userName} — ${listingTitle} (${customReason || 'Admin revoked Spotlight'})`);
      triggerToast('Spotlight access revoked. Free listing remains live.');
      return;
    }

    if (mode === 'REFUND') {
      setTransactions((prev) => prev.map((t) => (t.id === txId ? { ...t, status: 'REFUNDED' } : t)));
      logAudit('Refund Issued', `Receipt ${txId} (${formatPHP(amount)}) marked REFUNDED — ${customReason || 'Admin refund'}`);
      triggerToast(`Receipt ${txId} marked REFUNDED.`);
      return;
    }

    if (mode === 'ADMIN_EDIT') {
      setSubscriptions((prev) =>
        prev.map((s) =>
          s.id === subId
            ? { ...s, planTitle, price: Number(amount), expiryDate: newExpiry, listingId, listingTitle }
            : s
        )
      );
      setListings((prev) =>
        prev.map((l) => (l.id === listingId ? { ...l, isFeatured: true, featuredExpiry: newExpiry } : l))
      );
      logAudit('Subscription Edited', `${userName} — ${planTitle} (${formatPHP(amount)}, Exp: ${newExpiry})`);
      triggerToast('Subscription details updated!');
      return;
    }

    // NEW_BOOST, STACK_PAID, or STACK_FREE
    const isComp = mode === 'STACK_FREE' || Number(amount) === 0;
    const newTxId = `CH-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    const nowTime = new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });

    // Update or create subscription
    setSubscriptions((prev) => {
      const existing = prev.find((s) => (subId ? s.id === subId : s.listingId === listingId && s.userId === userId));
      if (existing) {
        return prev.map((s) =>
          s.id === existing.id
            ? {
                ...s,
                planTitle,
                price: isComp ? 0 : Number(amount),
                isComp,
                expiryDate: newExpiry,
                status: 'active',
                lastRef: refNo || (isComp ? 'ADMIN-COMP' : 'GCASH'),
              }
            : s
        );
      }
      return [
        {
          id: generateId('sub'),
          userId,
          userName,
          userPhone,
          listingId,
          listingTitle,
          category: category || 'Rentals',
          planTitle,
          price: isComp ? 0 : Number(amount),
          isComp,
          startDate: TODAY_STR,
          expiryDate: newExpiry,
          renewalIntent: 'Undecided',
          status: 'active',
          lastRef: refNo || (isComp ? 'ADMIN-COMP' : 'GCASH'),
        },
        ...prev,
      ];
    });

    // Pin listing
    setListings((prev) =>
      prev.map((l) => (l.id === listingId ? { ...l, isFeatured: true, featuredExpiry: newExpiry } : l))
    );

    // Create Transaction & Digital Receipt
    const newTx = {
      id: newTxId,
      date: TODAY_STR,
      time: nowTime,
      userId,
      userName,
      userPhone,
      listingId,
      listingTitle,
      category: category || 'Rentals',
      planTitle,
      daysAdded: Number(daysAdded),
      coverageStart: currentExpiry && daysBetween(TODAY_STR, currentExpiry) > 0 ? currentExpiry : TODAY_STR,
      coverageEnd: newExpiry,
      method: method || (isComp ? 'Admin Complimentary Grant' : 'GCash / QRPh'),
      refNo: refNo || (isComp ? `COMP-${Math.floor(100 + Math.random() * 899)}` : `GC-${Math.floor(100000 + Math.random() * 899999)}`),
      amount: isComp ? 0 : Number(amount),
      promoValue: isComp ? Number(promoValue || 0) : 0,
      status: isComp ? 'FREE COMP' : 'PAID',
    };

    setTransactions((prev) => [newTx, ...prev]);
    logAudit(
      isComp ? 'Free Comp Granted' : 'Spotlight Paid/Extended',
      `${userName} • ${listingTitle} • ${planTitle} (+${daysAdded}d -> ${newExpiry}) • ${isComp ? '₱0.00 FREE COMP' : formatPHP(amount)}`
    );
    triggerToast(isComp ? `Granted +${daysAdded} days Free Comp! Receipt issued.` : `Boost active until ${formatDateReadable(newExpiry)}! Receipt issued.`);
    setReceiptModalTx(newTx);
  };

  // ============================================================================
  // FILTERED EXPLORE LISTINGS
  // ============================================================================
  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (filters.maxBudget) c++;
    if (filters.propertyType) c++;
    if (filters.billsSetup) c++;
    if (filters.moveInTerms) c++;
    if (filters.amenities.length > 0) c += filters.amenities.length;
    if (filters.deliveryOption) c++;
    if (filters.serviceType) c++;
    if (filters.serviceOption) c++;
    if (filters.condition) c++;
    if (filters.fulfillment) c++;
    return c;
  }, [filters]);

  const resetFilters = () => {
    setFilters({
      maxBudget: '', propertyType: '', billsSetup: '', moveInTerms: '', amenities: [],
      deliveryOption: '', serviceType: '', serviceOption: '', condition: '', fulfillment: '',
    });
    setSelectedArea('All Areas');
    setSearchQuery('');
  };

  const filteredListings = useMemo(() => {
    return listings
      .filter((l) => l.status === 'active' || l.status === 'full')
      .filter((l) => l.category === activeCategory)
      .filter((l) => selectedArea === 'All Areas' || l.area === selectedArea)
      .filter((l) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          l.title.toLowerCase().includes(q) ||
          l.landmark.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.area.toLowerCase().includes(q)
        );
      })
      .filter((l) => {
        if (filters.maxBudget && l.price > Number(filters.maxBudget)) return false;
        if (activeCategory === 'Rentals' && l.rental) {
          if (filters.propertyType && l.rental.propertyType !== filters.propertyType) return false;
          if (filters.billsSetup && l.rental.billsSetup !== filters.billsSetup) return false;
          if (filters.moveInTerms && l.rental.moveInTerms !== filters.moveInTerms) return false;
          if (filters.amenities.length > 0 && !filters.amenities.every((a) => l.rental.amenities.includes(a))) return false;
        }
        if (activeCategory === 'Food & Menus' && l.food) {
          if (filters.deliveryOption && !l.food.deliveryOptions.includes(filters.deliveryOption)) return false;
        }
        if (activeCategory === 'Services' && l.service) {
          if (filters.serviceType && l.service.serviceType !== filters.serviceType) return false;
          if (filters.serviceOption && !l.service.options.includes(filters.serviceOption)) return false;
        }
        if (activeCategory === 'Marketplace' && l.marketplace) {
          if (filters.condition && l.marketplace.condition !== filters.condition) return false;
          if (filters.fulfillment && !l.marketplace.fulfillment.includes(filters.fulfillment)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'Featured First') {
          if (a.isFeatured && !b.isFeatured) return -1;
          if (!a.isFeatured && b.isFeatured) return 1;
          return b.views - a.views;
        }
        if (sortBy === 'Lowest Price') return a.price - b.price;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [listings, activeCategory, selectedArea, searchQuery, filters, sortBy]);

  // ============================================================================
  // BOTTOM NAVIGATION ITEMS (Adaptive: Guest/Free=4, Subscriber=5, Admin=5)
  // ============================================================================
  const navItems = useMemo(() => {
    if (isAdmin) {
      return [
        { id: 'explore', label: 'Explore', icon: Compass },
        { id: 'localhub', label: 'Local Hub', icon: LifeBuoy },
        { id: 'post', label: '+ Post', icon: Plus, isCta: true },
        { id: 'myads', label: 'My Ads', icon: Layers },
        { id: 'admin', label: 'Admin', icon: Shield, badge: totalAdminAlerts, badgeRed: true },
      ];
    }
    if (hasActiveSubscription) {
      return [
        { id: 'explore', label: 'Explore', icon: Compass },
        { id: 'saved', label: 'Saved', icon: Heart, badge: bookmarks.length },
        { id: 'post', label: '+ Post', icon: Plus, isCta: true },
        { id: 'localhub', label: 'Local Hub', icon: LifeBuoy },
        { id: 'myads', label: 'My Ads', icon: Layers, badge: userHasAdminNotice ? 1 : 0, badgeRed: userHasAdminNotice },
      ];
    }
    // Guest & Free Users: 4 Clean Tabs (NO "My Ads" clutter!)
    return [
      { id: 'explore', label: 'Explore', icon: Compass },
      { id: 'saved', label: 'Saved', icon: Heart, badge: bookmarks.length },
      { id: 'post', label: '+ Post', icon: Plus, isCta: true },
      { id: 'localhub', label: 'Local Hub', icon: LifeBuoy },
    ];
  }, [isAdmin, hasActiveSubscription, bookmarks.length, totalAdminAlerts, userHasAdminNotice]);

  // ============================================================================
  // RENDER SHELL
  // ============================================================================
  const isDarkAdminHeader = activeTab === 'admin' && isAdmin;

  return (
    <div className="min-h-screen w-full bg-slate-900/95 md:py-4 flex items-center justify-center font-sans antialiased text-slate-800">
      {/* FIXED MOBILE PHONE SHELL */}
      <div className="w-full max-w-[430px] h-[100dvh] md:h-[850px] md:max-h-[92vh] bg-slate-50 md:rounded-[32px] md:shadow-2xl md:border-[6px] md:border-slate-800 flex flex-col overflow-hidden relative">

        {/* ==================== FIXED TOP HEADER ==================== */}
        <header
          className={`shrink-0 px-4 py-3 flex items-center justify-between border-b transition-colors z-20 ${
            isDarkAdminHeader
              ? 'bg-gradient-to-r from-[#0B192C] to-[#162B47] text-white border-slate-700'
              : 'bg-[#0F3D5E] text-white border-[#0a2c44]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-lg shadow-sm ${
              isDarkAdminHeader ? 'bg-amber-400 text-[#0B192C]' : 'bg-emerald-500 text-white'
            }`}>
              {isDarkAdminHeader ? <Shield className="w-5 h-5" /> : 'CH'}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-base leading-tight tracking-tight">
                  {isDarkAdminHeader ? 'ClarkHub Admin' : 'ClarkHub'}
                </h1>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-emerald-300">
                  {isDarkAdminHeader ? 'COMMAND' : 'v7 FREE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-tight">
                {isDarkAdminHeader ? 'Executive Oversight & Billing' : 'Clark • Mabalacat • Angeles'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Saved Icon for Admin (since Saved is moved out of Admin bottom nav) */}
            {isAdmin && (
              <button
                onClick={() => setActiveTab('saved')}
                className="relative p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
                title="Saved Bookmarks"
              >
                <Heart className="w-4 h-4 text-white" />
                {bookmarks.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-emerald-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {bookmarks.length}
                  </span>
                )}
              </button>
            )}

            {/* Profile / Sign In Pill */}
            <button
              onClick={() => (currentUser ? setShowProfileDrawer(true) : setShowAuthModal(true))}
              className="relative flex items-center gap-1.5 pl-2 pr-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 transition text-xs font-semibold"
            >
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-amber-300" />
              ) : (
                <User className="w-4 h-4 text-emerald-300" />
              )}
              <span className="max-w-[78px] truncate">
                {currentUser ? (isAdmin ? 'ADMIN' : currentUser.name.split(' ')[0]) : 'Sign In'}
              </span>
              {(userHasAdminNotice || (isAdmin && totalAdminAlerts > 0)) && (
                <span className="w-2 h-2 rounded-full bg-red-500 absolute top-0.5 right-0.5 ring-2 ring-[#0F3D5E]" />
              )}
            </button>
          </div>
        </header>

        {/* ==================== SCROLLABLE MIDDLE WORKSPACE ==================== */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-50 relative"
        >
          {/* TAB 1: EXPLORE */}
          {activeTab === 'explore' && (
            <div className="pb-20">
              {/* Community Alert Banner */}
              {broadcast.enabled && showBroadcast && (
                <div
                  className={`mx-3 mt-3 p-3 rounded-xl flex items-start gap-2.5 text-xs shadow-sm border ${
                    broadcast.severity === 'red'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : broadcast.severity === 'navy'
                      ? 'bg-sky-50 border-sky-200 text-sky-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <Megaphone className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="flex-1 leading-snug font-medium">{broadcast.message}</p>
                  <button onClick={() => setShowBroadcast(false)} className="p-0.5 opacity-60 hover:opacity-100">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* 4 Clean Category Tabs */}
              <div className="px-3 pt-3 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
                {[
                  { id: 'Rentals', icon: Building2 },
                  { id: 'Food & Menus', icon: Utensils },
                  { id: 'Services', icon: Wrench },
                  { id: 'Marketplace', icon: ShoppingBag },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setFilters((f) => ({ ...f, propertyType: '', billsSetup: '', moveInTerms: '', amenities: [], deliveryOption: '', serviceType: '', serviceOption: '', condition: '', fulfillment: '' }));
                      }}
                      className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                        active
                          ? 'bg-[#0F3D5E] text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {cat.id}
                    </button>
                  );
                })}
              </div>

              {/* Search Bar + Compact Action Row */}
              <div className="px-3 pb-2 space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeCategory.toLowerCase()} in Clark, Mabiga, Dau...`}
                    className="w-full pl-9 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Compact Action Row: Area | Sort | Filters */}
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedArea}
                    onChange={(e) => setSelectedArea(e.target.value)}
                    className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none"
                  >
                    {['All Areas', 'Clark Main Gate', 'Mabalacat / Dau Gate', 'Friendship Gate', 'Mabiga', 'Balibago'].map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none"
                  >
                    <option value="Featured First">Featured First</option>
                    <option value="Lowest Price">Lowest Price</option>
                    <option value="Newest">Newest</option>
                  </select>

                  <button
                    onClick={() => setShowFilterSheet(true)}
                    className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                      activeFilterCount > 0
                        ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="bg-emerald-500 text-white text-[10px] px-1.5 rounded-full">{activeFilterCount}</span>
                    )}
                  </button>
                </div>

                {/* Removable Active Filter Pills */}
                {(activeFilterCount > 0 || selectedArea !== 'All Areas') && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {selectedArea !== 'All Areas' && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {selectedArea}
                        <button onClick={() => setSelectedArea('All Areas')}><X className="w-3 h-3" /></button>
                      </span>
                    )}
                    {filters.maxBudget && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        Max {formatPHP(filters.maxBudget)}
                        <button onClick={() => setFilters((f) => ({ ...f, maxBudget: '' }))}><X className="w-3 h-3" /></button>
                      </span>
                    )}
                    {filters.billsSetup && (
                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.billsSetup}
                        <button onClick={() => setFilters((f) => ({ ...f, billsSetup: '' }))}><X className="w-3 h-3" /></button>
                      </span>
                    )}
                    <button onClick={resetFilters} className="text-[10px] font-bold text-[#0F3D5E] underline ml-1">
                      Reset All
                    </button>
                  </div>
                )}
              </div>

              {/* Feed Results */}
              <div className="px-3 space-y-3 mt-1">
                {filteredListings.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                    <Compass className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <h3 className="font-bold text-slate-700 text-sm">No matching {activeCategory.toLowerCase()}</h3>
                    <p className="text-xs text-slate-500 mt-1">Try widening your area or clearing active filters.</p>
                    <button
                      onClick={resetFilters}
                      className="mt-3 px-4 py-2 bg-[#0F3D5E] text-white text-xs font-bold rounded-xl"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  filteredListings.map((item) => {
                    const daysSinceConfirm = daysBetween(item.lastConfirmedAt, TODAY_STR);
                    const isStale = daysSinceConfirm > 14;
                    const isBookmarked = bookmarks.includes(item.id);
                    const isVerified = verifiedSellers[item.ownerId];

                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedListing(item)}
                        className={`bg-white rounded-2xl border p-3.5 shadow-sm hover:shadow-md transition cursor-pointer relative ${
                          item.isFeatured ? 'border-amber-300 ring-1 ring-amber-200/60' : 'border-slate-200'
                        }`}
                      >
                        {/* Top Badges */}
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {item.isFeatured && (
                              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                                <Sparkles className="w-3 h-3" /> FEATURED
                              </span>
                            )}
                            {isVerified && (
                              <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                <ShieldCheck className="w-3 h-3" /> Verified
                              </span>
                            )}
                            {item.status === 'full' && (
                              <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                FULL / CLOSED
                              </span>
                            )}
                            {isStale && (
                              <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                Unconfirmed — Text to verify
                              </span>
                            )}
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmark(item.id);
                            }}
                            className="p-1.5 rounded-full hover:bg-slate-100"
                          >
                            <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                          </button>
                        </div>

                        {/* Title & Price */}
                        <h3 className="font-bold text-slate-900 text-sm leading-snug">{item.title}</h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0F3D5E] shrink-0" />
                          <span className="truncate">{item.area} • {item.landmark}</span>
                        </p>

                        <div className="mt-2.5 flex items-end justify-between">
                          <div>
                            <div className="text-base font-extrabold text-[#0F3D5E]">{item.priceLabel}</div>
                            {item.rental && (
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  item.rental.billsSetup.includes('All-In')
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {item.rental.billsSetup}
                                </span>
                                {item.rental.hasTieredBunks && (
                                  <span className="text-[10px] font-semibold bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md">
                                    {item.rental.upperSlots} Upper • {item.rental.lowerSlots} Lower
                                  </span>
                                )}
                              </div>
                            )}
                            {item.food && (
                              <div className="text-[10px] font-semibold text-emerald-700 mt-1">
                                {item.food.isOpen ? '● Open Now' : '○ Closed'} • {item.food.hours}
                              </div>
                            )}
                            {item.service && (
                              <div className="text-[10px] font-semibold text-slate-600 mt-1">
                                {item.service.serviceType} • {item.service.turnaround}
                              </div>
                            )}
                            {item.marketplace && (
                              <div className="text-[10px] font-semibold text-slate-600 mt-1">
                                Condition: {item.marketplace.condition}
                              </div>
                            )}
                          </div>

                          <div className="text-right">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F3D5E] bg-slate-100 px-2.5 py-1 rounded-lg">
                              View <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SAVED BOOKMARKS */}
          {activeTab === 'saved' && (
            <div className="p-4 pb-20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-extrabold text-slate-900 text-base">Saved Bookmarks</h2>
                  <p className="text-xs text-slate-500">Stored locally on your device — works without login.</p>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full">
                  {bookmarks.length} Saved
                </span>
              </div>

              {bookmarks.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                  <Heart className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">No saved listings yet</p>
                  <p className="text-xs text-slate-500 mt-1">Tap the heart icon on any rental, food menu, or service to save it here.</p>
                  <button onClick={() => setActiveTab('explore')} className="mt-3 px-4 py-2 bg-[#0F3D5E] text-white text-xs font-bold rounded-xl">
                    Browse Explore
                  </button>
                </div>
              ) : (
                listings
                  .filter((l) => bookmarks.includes(l.id))
                  .map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedListing(item)}
                      className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{item.category}</span>
                        <h3 className="font-bold text-sm text-slate-900 truncate mt-1">{item.title}</h3>
                        <p className="text-xs text-slate-500 truncate">{item.area} • {item.priceLabel}</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBookmark(item.id);
                        }}
                        className="p-2 rounded-full bg-red-50 text-red-500 shrink-0"
                      >
                        <Heart className="w-4 h-4 fill-red-500" />
                      </button>
                    </div>
                  ))
              )}
            </div>
          )}

          {/* TAB 3: + POST LISTING CREATOR */}
          {activeTab === 'post' && (
            <PostListingView
              currentUser={currentUser}
              plans={plans}
              onRequireAuth={() => setShowAuthModal(true)}
              onPublishFree={(newListing) => {
                setListings((prev) => [newListing, ...prev]);
                logAudit('Free Listing Posted', `${newListing.title} (${newListing.category}) — ₱0 Forever`);
                triggerToast('Published for ₱0! Your listing is now live.');
                setActiveCategory(newListing.category);
                setActiveTab('explore');
              }}
              onRequestBoostPublish={(newListing, selectedPlan, refNo) => {
                const newExp = addDays(TODAY_STR, selectedPlan.days);
                setConfirmPopup({
                  title: 'Confirm & Activate Boost',
                  badge: 'PAID SPOTLIGHT',
                  badgeColor: 'amber',
                  details: [
                    { label: 'Listing', value: newListing.title },
                    { label: 'Selected Plan', value: selectedPlan.title },
                    { label: 'Duration Added', value: `+${selectedPlan.days} Days` },
                    { label: 'Exact Price', value: formatPHP(selectedPlan.price) },
                    { label: 'Coverage', value: `${formatDateReadable(TODAY_STR)} → ${formatDateReadable(newExp)}` },
                    { label: 'Payment Ref #', value: `GCash / QRPh • ${refNo}` },
                  ],
                  note: 'Reminder: Standard listings on ClarkHub are always ₱0 forever. This boost is optional.',
                  confirmLabel: 'Confirm & Activate Boost',
                  onConfirm: () => {
                    const featuredListing = { ...newListing, isFeatured: true, featuredExpiry: newExp };
                    setListings((prev) => [featuredListing, ...prev]);
                    executeBoostOrSubAction({
                      mode: 'NEW_BOOST',
                      listingId: featuredListing.id,
                      listingTitle: featuredListing.title,
                      category: featuredListing.category,
                      userId: currentUser.id,
                      userName: currentUser.name,
                      userPhone: currentUser.phone,
                      planTitle: selectedPlan.title,
                      daysAdded: selectedPlan.days,
                      amount: selectedPlan.price,
                      method: 'GCash / QRPh',
                      refNo,
                      currentExpiry: null,
                      newExpiry: newExp,
                    });
                    setConfirmPopup(null);
                    setActiveCategory(featuredListing.category);
                    setActiveTab('explore');
                  },
                });
              }}
            />
          )}

          {/* TAB 4: DEDICATED LOCAL HUB (EMERGENCY & RESIDENT DIRECTORY) */}
          {activeTab === 'localhub' && (
            <div className="p-3 pb-20 space-y-3">
              {/* Pinned National Emergency 911 Banner */}
              <div className="bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl p-4 shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 bg-white/20 text-[10px] font-extrabold px-2 py-0.5 rounded-full mb-1">
                      <AlertTriangle className="w-3 h-3" /> EMERGENCY 24/7
                    </div>
                    <h2 className="font-black text-lg leading-tight">National Emergency 911</h2>
                    <p className="text-[11px] text-red-100 mt-0.5">
                      Admin-verified community directory. In immediate danger, dial 911 directly.
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <a
                    href="tel:911"
                    className="flex-1 bg-white text-red-700 font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                  >
                    <Phone className="w-4 h-4" /> Call 911 Now
                  </a>
                  <button
                    onClick={() => copyToClipboard('911', 'Copied 911!')}
                    className="px-3.5 bg-red-800/70 hover:bg-red-800 text-white font-bold text-xs rounded-xl flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
              </div>

              {/* Suggest Missing Hotline Button */}
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-slate-900">Clark & Pampanga Directory</h3>
                <button
                  onClick={() => setSuggestionModalTarget({ targetHotlineId: null, targetTitle: 'New Hotline / Info' })}
                  className="text-[11px] font-bold text-[#0F3D5E] bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" /> Suggest Missing Info
                </button>
              </div>

              {/* Search & Filter Pills */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={hlSearch}
                    onChange={(e) => setHlSearch(e.target.value)}
                    placeholder="Search police, rescue, hospital, PELCO, commute..."
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {['All Areas', 'Clark Freeport', 'Mabalacat / Dau', 'Angeles City', 'Nationwide'].map((a) => (
                    <button
                      key={a}
                      onClick={() => setHlArea(a)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        hlArea === a ? 'bg-[#0F3D5E] text-white' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {['All', 'Police', 'Ambulance & Rescue', 'Hospitals & ER', 'Fire Station', 'Utilities', 'Commute Tips'].map((t) => (
                    <button
                      key={t}
                      onClick={() => setHlType(t)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        hlType === t ? 'bg-emerald-600 text-white' : 'bg-slate-200/70 text-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Directory Cards */}
              <div className="space-y-3">
                {hotlines
                  .filter((h) => hlArea === 'All Areas' || h.areas.includes(hlArea))
                  .filter((h) => hlType === 'All' || h.type === hlType)
                  .filter((h) => {
                    if (!hlSearch.trim()) return true;
                    const q = hlSearch.toLowerCase();
                    return h.title.toLowerCase().includes(q) || h.type.toLowerCase().includes(q) || h.details.some((d) => d.value.toLowerCase().includes(q));
                  })
                  .map((h) => (
                    <div key={h.id} className={`bg-white rounded-2xl border p-3.5 shadow-sm ${h.isEmergency ? 'border-red-200' : 'border-slate-200'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              h.isEmergency ? 'bg-red-50 text-red-700' : 'bg-sky-50 text-sky-700'
                            }`}>
                              {h.type}
                            </span>
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                              <ShieldCheck className="w-3 h-3" /> Verified • {h.verifiedDate}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-slate-900">{h.title}</h4>
                          <p className="text-[11px] text-slate-500">{h.areas.join(' • ')}</p>
                        </div>
                      </div>

                      {/* Dynamic Phone Numbers */}
                      {h.phones.length > 0 && (
                        <div className="mt-2.5 space-y-1.5">
                          {h.phones.map((p, idx) => (
                            <div key={idx} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                              <div className="min-w-0">
                                <div className="text-[10px] font-semibold text-slate-500">{p.label}</div>
                                <div className="text-xs font-extrabold text-slate-900">{p.number}</div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => copyToClipboard(p.number, `Copied ${p.number}`)}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href={`tel:${p.number}`}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-white flex items-center gap-1 ${
                                    h.isEmergency ? 'bg-red-600' : 'bg-[#0F3D5E]'
                                  }`}
                                >
                                  <Phone className="w-3 h-3" /> Call
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Dynamic Custom Detail Fields */}
                      {h.details.length > 0 && (
                        <div className="mt-2.5 space-y-1 bg-slate-50/70 rounded-xl p-2.5 text-xs">
                          {h.details.map((d, idx) => (
                            <div key={idx} className="leading-snug">
                              <span className="font-bold text-slate-700">{d.label}: </span>
                              <span className="text-slate-600">{d.value}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Footer Actions */}
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <button
                          onClick={() => {
                            setHotlines((prev) => prev.map((item) => (item.id === h.id ? { ...item, upvotes: item.upvotes + 1 } : item)));
                            triggerToast('Confirmed working! Thank you for helping Clark residents.');
                          }}
                          className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg"
                        >
                          Confirmed Working ✓ ({h.upvotes})
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSuggestionModalTarget({ targetHotlineId: h.id, targetTitle: h.title })}
                            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline"
                          >
                            Suggest Update?
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => {
                                setHotlines((prev) => prev.filter((item) => item.id !== h.id));
                                setTrash((prev) => [
                                  { id: generateId('tr'), itemType: 'Hotline', title: h.title, deletedAt: TODAY_STR, reason: 'Admin soft-delete', payload: h },
                                  ...prev,
                                ]);
                                logAudit('Hotline Soft-Deleted', h.title);
                                triggerToast('Moved to Trash Vault (30-day recovery).');
                              }}
                              className="text-[11px] font-bold text-red-600"
                            >
                              Trash
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 5: MY ADS & RECEIPTS PORTAL */}
          {activeTab === 'myads' && (
            <MyAdsAndReceiptsView
              currentUser={currentUser}
              subTab={myAdsSubTab}
              setSubTab={setMyAdsSubTab}
              listings={listings.filter((l) => currentUser && l.ownerId === currentUser.id)}
              subscriptions={userSubscriptions}
              transactions={transactions.filter((t) => currentUser && t.userId === currentUser.id)}
              plans={plans}
              onRefreshListing={(id) => {
                setListings((prev) => prev.map((l) => (l.id === id ? { ...l, lastConfirmedAt: TODAY_STR } : l)));
                triggerToast('Freshness confirmed! Listing updated to Today.');
              }}
              onToggleStatus={(id) => {
                setListings((prev) =>
                  prev.map((l) =>
                    l.id === id ? { ...l, status: l.status === 'full' ? 'active' : 'full' } : l
                  )
                );
                triggerToast('Listing availability status updated.');
              }}
              onMoveToTrash={(listing) => {
                setListings((prev) => prev.filter((l) => l.id !== listing.id));
                setTrash((prev) => [
                  { id: generateId('tr'), itemType: 'Listing', title: listing.title, deletedAt: TODAY_STR, reason: 'Deleted by owner', payload: listing },
                  ...prev,
                ]);
                logAudit('Owner Deleted Listing', listing.title);
                triggerToast('Listing moved to 30-day Trash Vault.');
              }}
              onUpdateRenewalIntent={(subId, intent) => {
                setSubscriptions((prev) => prev.map((s) => (s.id === subId ? { ...s, renewalIntent: intent } : s)));
                triggerToast(`Renewal preference set to "${intent}". Synced with Admin.`);
              }}
              onRequestBoostOrExtend={(listing, sub, planObj, refNo) => {
                const newExp = stackExpiry(sub?.expiryDate, planObj.days);
                setConfirmPopup({
                  title: sub ? 'Confirm Stackable Extension' : 'Confirm & Activate Boost',
                  badge: 'PAID SPOTLIGHT',
                  badgeColor: 'amber',
                  details: [
                    { label: 'Listing', value: listing?.title || sub?.listingTitle },
                    { label: 'Selected Plan', value: planObj.title },
                    { label: 'Duration Added', value: `+${planObj.days} Days (Stacked)` },
                    { label: 'Exact Price', value: formatPHP(planObj.price) },
                    { label: 'Previous Expiry', value: sub ? formatDateReadable(sub.expiryDate) : 'None' },
                    { label: 'New Expiry Date', value: formatDateReadable(newExp) },
                    { label: 'Payment Ref #', value: `GCash / QRPh • ${refNo}` },
                  ],
                  note: 'Standard listings are always ₱0 forever. Added days stack cleanly onto your current expiry.',
                  confirmLabel: 'Confirm & Activate Boost',
                  onConfirm: () => {
                    executeBoostOrSubAction({
                      mode: sub ? 'STACK_PAID' : 'NEW_BOOST',
                      subId: sub?.id,
                      listingId: listing?.id || sub?.listingId,
                      listingTitle: listing?.title || sub?.listingTitle,
                      category: listing?.category || sub?.category,
                      userId: currentUser.id,
                      userName: currentUser.name,
                      userPhone: currentUser.phone,
                      planTitle: planObj.title,
                      daysAdded: planObj.days,
                      amount: planObj.price,
                      method: 'GCash / QRPh',
                      refNo,
                      currentExpiry: sub?.expiryDate,
                      newExpiry: newExp,
                    });
                    setConfirmPopup(null);
                  },
                });
              }}
              onViewReceipt={(tx) => setReceiptModalTx(tx)}
            />
          )}

          {/* TAB 6: EXECUTIVE ADMIN COMMAND CENTER */}
          {activeTab === 'admin' && isAdmin && (
            <AdminCommandCenter
              subTab={adminSubTab}
              setSubTab={setAdminSubTab}
              listings={listings}
              setListings={setListings}
              reports={reports}
              setReports={setReports}
              subscriptions={subscriptions}
              setSubscriptions={setSubscriptions}
              transactions={transactions}
              setTransactions={setTransactions}
              plans={plans}
              setPlans={setPlans}
              hotlines={hotlines}
              setHotlines={setHotlines}
              suggestions={suggestions}
              setSuggestions={setSuggestions}
              trash={trash}
              setTrash={setTrash}
              auditLog={auditLog}
              broadcast={broadcast}
              setBroadcast={setBroadcast}
              verifiedSellers={verifiedSellers}
              setVerifiedSellers={setVerifiedSellers}
              setConfirmPopup={setConfirmPopup}
              executeBoostOrSubAction={executeBoostOrSubAction}
              onViewReceipt={(tx) => setReceiptModalTx(tx)}
              logAudit={logAudit}
              triggerToast={triggerToast}
              onExportBackup={handleExportBackup}
              onResetDemo={handleResetDemo}
            />
          )}

          {/* FLOATING BACK TO TOP BUTTON */}
          {showBackToTop && (
            <button
              onClick={scrollToTop}
              className="fixed md:absolute bottom-20 right-4 z-30 bg-[#0F3D5E] text-white text-xs font-bold px-3 py-2 rounded-full shadow-lg flex items-center gap-1 hover:bg-[#0a2c44] transition"
            >
              <ArrowUp className="w-3.5 h-3.5" /> Top
            </button>
          )}
        </main>

        {/* ==================== FIXED BOTTOM NAVIGATION BAR ==================== */}
        <nav className="shrink-0 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around z-20">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            if (tab.isCta) {
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="flex flex-col items-center justify-center -mt-4"
                >
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-md flex items-center justify-center border-2 border-white">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-extrabold text-emerald-700 mt-0.5">{tab.label}</span>
                </button>
              );
            }
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center py-1 px-2 rounded-xl transition min-w-[56px] ${
                  isActive
                    ? tab.id === 'admin'
                      ? 'text-[#0B192C] bg-amber-100/80 font-extrabold'
                      : 'text-[#0F3D5E] bg-slate-100 font-extrabold'
                    : 'text-slate-500 font-semibold hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] mt-0.5 leading-none">{tab.label}</span>
                {tab.badge > 0 && (
                  <span
                    className={`absolute top-0 right-1.5 text-[9px] font-extrabold text-white min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center ${
                      tab.badgeRed ? 'bg-red-600' : 'bg-[#0F3D5E]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ==================== TOAST NOTIFICATION ==================== */}
        {toast && (
          <div className="absolute top-16 left-4 right-4 z-50 bg-slate-900 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xl flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="flex-1">{toast.msg}</span>
          </div>
        )}

        {/* ==================== ALL MODALS & DRAWERS (CONTAINED INSIDE PHONE FRAME) ==================== */}

        {/* 1. FILTER BOTTOM SHEET */}
        {showFilterSheet && (
          <div className="absolute inset-0 z-40 bg-slate-900/50 flex flex-col justify-end">
            <div className="bg-white rounded-t-3xl max-h-[82%] flex flex-col overflow-hidden shadow-2xl">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Filter {activeCategory}</h3>
                <button onClick={() => setShowFilterSheet(false)} className="p-1 text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto space-y-4 text-xs">
                {/* Budget */}
                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">Max Budget (₱)</label>
                  <div className="flex gap-1.5 flex-wrap mb-2">
                    {(activeCategory === 'Rentals' ? [4500, 6000, 10000] : [150, 500, 5000]).map((amt) => (
                      <button
                        key={amt}
                        onClick={() => setFilters((f) => ({ ...f, maxBudget: String(amt) }))}
                        className={`px-2.5 py-1 rounded-lg font-bold border ${
                          filters.maxBudget === String(amt) ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        ≤ {formatPHP(amt)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    value={filters.maxBudget}
                    onChange={(e) => setFilters((f) => ({ ...f, maxBudget: e.target.value }))}
                    placeholder="Custom max ₱..."
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>

                {/* Dynamic Category Filters */}
                {activeCategory === 'Rentals' && (
                  <>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Bills Setup</label>
                      <div className="flex gap-2">
                        {['All-In / Free Bills', 'Own Submeter / Excl. Bills'].map((b) => (
                          <button
                            key={b}
                            onClick={() => setFilters((f) => ({ ...f, billsSetup: f.billsSetup === b ? '' : b }))}
                            className={`flex-1 py-2 px-2 rounded-xl font-bold border text-[11px] ${
                              filters.billsSetup === b ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Amenities</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['24/7 No Curfew', 'Aircon', 'Fiber WiFi', 'Own CR', 'Parking'].map((am) => {
                          const active = filters.amenities.includes(am);
                          return (
                            <button
                              key={am}
                              onClick={() =>
                                setFilters((f) => ({
                                  ...f,
                                  amenities: active ? f.amenities.filter((x) => x !== am) : [...f.amenities, am],
                                }))
                              }
                              className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                                active ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-slate-50 border-slate-200'
                              }`}
                            >
                              {am}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {activeCategory === 'Food & Menus' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">Delivery Availability</label>
                    <div className="flex flex-wrap gap-1.5">
                      {['24/7 / Graveyard Friendly', 'Maxim/Grab Ready', 'Free Nearby Delivery'].map((opt) => (
                        <button
                          key={opt}
                          onClick={() => setFilters((f) => ({ ...f, deliveryOption: f.deliveryOption === opt ? '' : opt }))}
                          className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                            filters.deliveryOption === opt ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeCategory === 'Services' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">Service Type</label>
                    <div className="flex flex-wrap gap-1.5">
                      {['Laundry Shop', 'Water Refilling', 'Repair & Maintenance'].map((st) => (
                        <button
                          key={st}
                          onClick={() => setFilters((f) => ({ ...f, serviceType: f.serviceType === st ? '' : st }))}
                          className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                            filters.serviceType === st ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeCategory === 'Marketplace' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">Condition</label>
                    <div className="flex gap-1.5">
                      {['Brand New', 'Like New', 'Good - Used'].map((cond) => (
                        <button
                          key={cond}
                          onClick={() => setFilters((f) => ({ ...f, condition: f.condition === cond ? '' : cond }))}
                          className={`flex-1 py-2 rounded-lg font-bold border text-[11px] ${
                            filters.condition === cond ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          {cond}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="p-3 border-t border-slate-200 flex gap-2">
                <button onClick={resetFilters} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs">
                  Reset All
                </button>
                <button
                  onClick={() => setShowFilterSheet(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#0F3D5E] text-white font-bold text-xs"
                >
                  Apply Filters ({filteredListings.length} results)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. LISTING DETAIL MODAL */}
        {selectedListing && (
          <ListingDetailModal
            listing={selectedListing}
            isBookmarked={bookmarks.includes(selectedListing.id)}
            isVerified={verifiedSellers[selectedListing.ownerId]}
            onClose={() => setSelectedListing(null)}
            onToggleBookmark={() => toggleBookmark(selectedListing.id)}
            onShare={() => copyToClipboard(`https://clarkhub.ph/listing/${selectedListing.id}`, 'Listing link copied!')}
            onReport={() => setReportModalListing(selectedListing)}
            onOpenContact={(customCartText = '') => {
              setContactCartSummary(customCartText);
              setContactSheetListing(selectedListing);
            }}
          />
        )}

        {/* 3. DIRECT-TO-SMS & PHONE CALL CONTACT SHEET (ZERO IN-APP CHAT) */}
        {contactSheetListing && (
          <DirectContactSheet
            listing={contactSheetListing}
            isVerified={verifiedSellers[contactSheetListing.ownerId]}
            initialCartText={contactCartSummary}
            onClose={() => {
              setContactSheetListing(null);
              setContactCartSummary('');
            }}
            onCopy={copyToClipboard}
          />
        )}

        {/* 4. AUTH MODAL (GUEST / FREE RESIDENT / SUBSCRIBER / ADMIN) */}
        {showAuthModal && (
          <AuthModal
            onClose={() => setShowAuthModal(false)}
            onLogin={(user) => {
              setCurrentUser(user);
              setShowAuthModal(false);
              if (user.role === 'admin') {
                setActiveTab('admin');
                triggerToast('Welcome to ClarkHub Admin Command Center.');
              } else {
                triggerToast(`Signed in as ${user.name}!`);
              }
            }}
          />
        )}

        {/* 5. PROFILE DRAWER */}
        {showProfileDrawer && currentUser && (
          <div className="absolute inset-0 z-40 bg-slate-900/50 flex justify-end">
            <div className="w-[85%] bg-white h-full flex flex-col shadow-2xl">
              <div className="p-4 bg-[#0F3D5E] text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm">{currentUser.name}</h3>
                  <p className="text-[11px] text-emerald-300">{currentUser.phone} • Verified</p>
                </div>
                <button onClick={() => setShowProfileDrawer(false)} className="p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 flex-1 space-y-2.5 text-xs overflow-y-auto">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Account Role</span>
                  <span className="font-extrabold uppercase text-[#0F3D5E]">{currentUser.role}</span>
                </div>

                {/* Crucial shortcut for Free Users (who don't have My Ads in bottom nav) */}
                <button
                  onClick={() => {
                    setShowProfileDrawer(false);
                    setActiveTab('myads');
                  }}
                  className="w-full p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Layers className="w-4 h-4" /> Manage My Posts & Receipts</span>
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => {
                    setShowProfileDrawer(false);
                    setShowAuthModal(true);
                  }}
                  className="w-full p-3 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Switch Role / Test Accounts</span>
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  onClick={handleExportBackup}
                  className="w-full p-3 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Download className="w-4 h-4" /> Export Backup JSON</span>
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => {
                    handleResetDemo();
                    setShowProfileDrawer(false);
                  }}
                  className="w-full p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Reset Demo Data</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 border-t border-slate-200">
                <button
                  onClick={() => {
                    setCurrentUser(null);
                    setShowProfileDrawer(false);
                    setActiveTab('explore');
                    triggerToast('Logged out. Returned to Guest Resident view.');
                  }}
                  className="w-full py-2.5 rounded-xl bg-red-50 text-red-700 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" /> Log Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6. REPORT LISTING MODAL */}
        {reportModalListing && (
          <ReportModal
            listing={reportModalListing}
            currentUser={currentUser}
            onClose={() => setReportModalListing(null)}
            onSubmit={(reason, notes) => {
              setReports((prev) => [
                {
                  id: generateId('rep'),
                  listingId: reportModalListing.id,
                  listingTitle: reportModalListing.title,
                  sellerId: reportModalListing.ownerId,
                  sellerName: reportModalListing.ownerName,
                  sellerPhone: reportModalListing.ownerPhone,
                  reason,
                  notes,
                  reporterName: currentUser ? currentUser.name : 'Guest Resident',
                  reporterCount: 1,
                  createdAt: TODAY_STR,
                  status: 'Pending Review',
                  internalNote: '',
                },
                ...prev,
              ]);
              setReportModalListing(null);
              triggerToast('Report filed for unbiased Admin verification.');
            }}
          />
        )}

        {/* 7. LOCAL HUB SUGGESTION MODAL */}
        {suggestionModalTarget && (
          <SuggestionModal
            target={suggestionModalTarget}
            currentUser={currentUser}
            onClose={() => setSuggestionModalTarget(null)}
            onSubmit={(details, submittedBy) => {
              setSuggestions((prev) => [
                {
                  id: generateId('sug'),
                  targetHotlineId: suggestionModalTarget.targetHotlineId,
                  targetTitle: suggestionModalTarget.targetTitle,
                  type: suggestionModalTarget.targetHotlineId ? 'Update Existing' : 'New Hotline',
                  details,
                  submittedBy: submittedBy || 'Guest Resident',
                  createdAt: TODAY_STR,
                  status: 'Pending',
                },
                ...prev,
              ]);
              setSuggestionModalTarget(null);
              triggerToast('Thank you! Suggestion sent to Admin Local Hub Queue.');
            }}
          />
        )}

        {/* 8. DIGITAL SUBSCRIPTION RECEIPT MODAL */}
        {receiptModalTx && (
          <DigitalReceiptModal
            tx={receiptModalTx}
            onClose={() => setReceiptModalTx(null)}
            onCopy={copyToClipboard}
          />
        )}

        {/* 9. MANDATORY CONFIRMATION POP-UP MODAL (ALL BOOSTS, EXTENSIONS, EDITS, REFUNDS) */}
        {confirmPopup && (
          <div className="absolute inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-[370px] overflow-hidden shadow-2xl border border-slate-200">
              <div className="bg-[#0B192C] text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-400" />
                  <h3 className="font-extrabold text-sm">{confirmPopup.title}</h3>
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400 text-[#0B192C]">
                  {confirmPopup.badge}
                </span>
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                  {confirmPopup.details.map((row, i) => (
                    <div key={i} className="flex justify-between gap-2">
                      <span className="text-slate-500 font-medium">{row.label}</span>
                      <span className="font-bold text-slate-900 text-right">{row.value}</span>
                    </div>
                  ))}
                </div>
                {confirmPopup.note && (
                  <p className="text-[11px] text-slate-600 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 leading-snug">
                    {confirmPopup.note}
                  </p>
                )}
              </div>
              <div className="px-4 pb-4 flex gap-2">
                <button
                  onClick={() => setConfirmPopup(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmPopup.onConfirm}
                  className="flex-1 py-2.5 rounded-xl bg-[#0F3D5E] hover:bg-[#0a2c44] text-white font-extrabold text-xs shadow"
                >
                  {confirmPopup.confirmLabel || 'Confirm Action'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: LISTING DETAIL MODAL (Tiered Bunks, Move-In Calc, Food Cart)
// ============================================================================
function ListingDetailModal({ listing, isBookmarked, isVerified, onClose, onToggleBookmark, onShare, onReport, onOpenContact }) {
  const [selectedDeck, setSelectedDeck] = useState('upper');
  const [cart, setCart] = useState({});
  const [deliveryLandmark, setDeliveryLandmark] = useState('');

  // Move-in calculator for Rentals
  const monthlyRate =
    listing.rental?.hasTieredBunks
      ? selectedDeck === 'upper'
        ? listing.rental.upperPrice
        : listing.rental.lowerPrice
      : listing.price;

  const moveInTotal = listing.rental
    ? monthlyRate * (listing.rental.advanceMonths || 0) +
      monthlyRate * (listing.rental.depositMonths || 0) +
      (listing.rental.extraDeposit || 0)
    : 0;

  // Food Cart calculation
  const foodItems = listing.food?.menu || [];
  const cartSubtotal = foodItems.reduce((sum, m) => sum + (cart[m.id] || 0) * m.price, 0);
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const buildFoodSmsSummary = () => {
    const lines = foodItems
      .filter((m) => cart[m.id] > 0)
      .map((m) => `${cart[m.id]}x ${m.name} (${formatPHP(cart[m.id] * m.price)})`);
    return `Hi ${listing.ownerName}! I found you on ClarkHub. Order:\n${lines.join('\n')}\nSubtotal: ${formatPHP(cartSubtotal)}\nLandmark: ${deliveryLandmark || '[Insert Dorm/Gate Landmark]'}`;
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-900/55 flex flex-col justify-end">
      <div className="bg-white rounded-t-3xl h-[90%] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-xs font-extrabold text-[#0F3D5E] uppercase tracking-wide">{listing.category}</span>
          <div className="flex items-center gap-1.5">
            <button onClick={onShare} className="p-2 rounded-full hover:bg-slate-100 text-slate-600">
              <Share2 className="w-4 h-4" />
            </button>
            <button onClick={onToggleBookmark} className="p-2 rounded-full hover:bg-slate-100">
              <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-red-500 text-red-500' : 'text-slate-600'}`} />
            </button>
            <button onClick={onClose} className="p-2 rounded-full bg-slate-100 text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap mb-1">
              {listing.isFeatured && (
                <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  ★ FEATURED SPOTLIGHT
                </span>
              )}
              {isVerified && (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3" /> Admin Verified Seller
                </span>
              )}
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 leading-snug">{listing.title}</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#0F3D5E]" /> {listing.area} • {listing.landmark}
            </p>
            <div className="mt-2 text-xl font-black text-[#0F3D5E]">{listing.priceLabel}</div>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">{listing.description}</p>

          {/* RENTALS SPECIFIC: Tiered Bunks + Move-In Cash Out Calculator */}
          {listing.rental && (
            <div className="space-y-3">
              {listing.rental.hasTieredBunks && (
                <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3">
                  <div className="text-[11px] font-extrabold text-sky-900 mb-2">Select Bedspace Deck</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedDeck('upper')}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        selectedDeck === 'upper' ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-white border-sky-200 text-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-bold">Upper Deck</div>
                      <div className="text-sm font-black">{formatPHP(listing.rental.upperPrice)}/mo</div>
                      <div className="text-[10px] opacity-80">{listing.rental.upperSlots} slots open</div>
                    </button>
                    <button
                      onClick={() => setSelectedDeck('lower')}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        selectedDeck === 'lower' ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-white border-sky-200 text-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-bold">Lower Deck</div>
                      <div className="text-sm font-black">{formatPHP(listing.rental.lowerPrice)}/mo</div>
                      <div className="text-[10px] opacity-80">{listing.rental.lowerSlots} slots open</div>
                    </button>
                  </div>
                </div>
              )}

              {/* Specs Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-500">Property Type</div>
                  <div className="font-bold text-slate-900">{listing.rental.propertyType}</div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-500">Bills Setup</div>
                  <div className="font-bold text-emerald-700">{listing.rental.billsSetup}</div>
                </div>
              </div>

              {/* Estimated Move-In Cash Out */}
              <div className="bg-slate-900 text-white rounded-2xl p-3.5 text-xs space-y-1.5">
                <div className="font-extrabold text-emerald-400 text-[11px] uppercase">Estimated Move-In Cash Out</div>
                {listing.rental.advanceMonths > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">{listing.rental.advanceMonths} Mo. Advance</span>
                    <span className="font-bold">{formatPHP(monthlyRate * listing.rental.advanceMonths)}</span>
                  </div>
                )}
                {listing.rental.depositMonths > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">{listing.rental.depositMonths} Mo. Security Deposit</span>
                    <span className="font-bold">{formatPHP(monthlyRate * listing.rental.depositMonths)}</span>
                  </div>
                )}
                {listing.rental.extraDeposit > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">{listing.rental.extraDepositLabel}</span>
                    <span className="font-bold">{formatPHP(listing.rental.extraDeposit)}</span>
                  </div>
                )}
                <div className="border-t border-slate-700 pt-1.5 flex justify-between text-sm font-black">
                  <span>Total Move-In</span>
                  <span className="text-amber-400">{formatPHP(moveInTotal)}</span>
                </div>
              </div>

              {/* Amenities & Nearby */}
              <div>
                <div className="text-xs font-bold text-slate-800 mb-1.5">Amenities</div>
                <div className="flex flex-wrap gap-1.5">
                  {listing.rental.amenities.map((a) => (
                    <span key={a} className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                      ✓ {a}
                    </span>
                  ))}
                </div>
              </div>
              {listing.rental.nearby?.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-slate-800 mb-1.5">Nearby Essentials</div>
                  <div className="flex flex-wrap gap-1.5">
                    {listing.rental.nearby.map((n) => (
                      <span key={n} className="bg-sky-50 text-sky-800 text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                        📍 {n}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* FOOD & MENUS SPECIFIC: Interactive Menu Cart */}
          {listing.food && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Build Your SMS Order</h3>
                <span className="text-[11px] font-bold text-emerald-700">{listing.food.hours}</span>
              </div>
              <div className="space-y-2">
                {foodItems.map((m) => (
                  <div key={m.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{m.name}</div>
                      <div className="text-xs font-extrabold text-[#0F3D5E]">{formatPHP(m.price)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCart((c) => ({ ...c, [m.id]: Math.max(0, (c[m.id] || 0) - 1) }))}
                        className="p-1 rounded-lg bg-white border border-slate-200 text-slate-600"
                      >
                        <MinusCircle className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-extrabold w-4 text-center">{cart[m.id] || 0}</span>
                      <button
                        onClick={() => setCart((c) => ({ ...c, [m.id]: (c[m.id] || 0) + 1 }))}
                        className="p-1 rounded-lg bg-[#0F3D5E] text-white"
                      >
                        <PlusCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <input
                type="text"
                value={deliveryLandmark}
                onChange={(e) => setDeliveryLandmark(e.target.value)}
                placeholder="Your Delivery Landmark (e.g., MT Dorm Mabiga, Clark Gate)..."
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          )}

          {/* Seller Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between">
            <div>
              <div className="text-xs font-extrabold text-slate-900">{listing.ownerName}</div>
              <div className="text-[11px] text-slate-500">
                {listing.contactPref} • {listing.contactHours}
              </div>
            </div>
            <button onClick={onReport} className="text-[11px] font-bold text-red-600 flex items-center gap-1">
              <Flag className="w-3.5 h-3.5" /> Report
            </button>
          </div>

          {/* Anti-Scam Safety Banner */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-900 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              <strong>Safety Reminder:</strong> Never send deposits or GCash reservations before viewing the unit or meeting in person. ClarkHub is a neutral directory.
            </span>
          </div>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="p-3 border-t border-slate-200 bg-white shrink-0">
          {listing.food && cartCount > 0 ? (
            <button
              onClick={() => onOpenContact(buildFoodSmsSummary())}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow"
            >
              <MessageSquare className="w-4 h-4" />
              Order via Direct SMS ({cartCount} items • {formatPHP(cartSubtotal)})
            </button>
          ) : (
            <button
              onClick={() => onOpenContact('')}
              className="w-full py-3 rounded-xl bg-[#0F3D5E] hover:bg-[#0a2c44] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow"
            >
              <Phone className="w-4 h-4" /> Contact Seller (Direct SMS / Call)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: DIRECT-TO-SMS & PHONE CALL CONTACT SHEET (ZERO IN-APP CHAT)
// ============================================================================
function DirectContactSheet({ listing, isVerified, initialCartText, onClose, onCopy }) {
  const [revealed, setRevealed] = useState(false);
  const defaultTemplate =
    initialCartText ||
    (listing.category === 'Rentals'
      ? `Hi ${listing.ownerName}! I saw "${listing.title}" on ClarkHub. Is it still available for viewing?`
      : `Hi ${listing.ownerName}! I saw "${listing.title}" on ClarkHub. Is this still available?`);
  const [smsBody, setSmsBody] = useState(defaultTemplate);
  const isSmsOnly = listing.contactPref === 'SMS Only';

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/60 flex flex-col justify-end">
      <div className="bg-white rounded-t-3xl p-4 space-y-3.5 shadow-2xl max-h-[85%] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
              {listing.ownerName}
              {isVerified && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
                {listing.contactPref}
              </span>
              <span className="text-[10px] text-slate-500">{listing.contactHours}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Masked Phone Number */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-slate-500 font-semibold">Seller Mobile Number</div>
            <div className="text-sm font-black text-slate-900">
              {revealed ? listing.ownerPhone : maskPhone(listing.ownerPhone)}
            </div>
          </div>
          <div className="flex gap-1.5">
            {!revealed ? (
              <button
                onClick={() => setRevealed(true)}
                className="px-3 py-1.5 rounded-lg bg-[#0F3D5E] text-white text-xs font-bold"
              >
                Reveal
              </button>
            ) : (
              <button
                onClick={() => onCopy(listing.ownerPhone, 'Phone number copied!')}
                className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            )}
          </div>
        </div>

        {/* Editable SMS Template */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 block mb-1">Pre-Filled SMS Message (Editable)</label>
          <textarea
            rows={3}
            value={smsBody}
            onChange={(e) => setSmsBody(e.target.value)}
            className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
          />
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <a
            href={`sms:${listing.ownerPhone}?body=${encodeURIComponent(smsBody)}`}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow"
          >
            <MessageSquare className="w-4 h-4" /> Send Direct SMS
          </a>

          <div className="grid grid-cols-2 gap-2">
            {isSmsOnly ? (
              <button
                disabled
                className="py-2.5 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center gap-1 cursor-not-allowed"
                title="Seller prefers SMS Only"
              >
                <Phone className="w-3.5 h-3.5" /> SMS Only
              </button>
            ) : (
              <a
                href={`tel:${listing.ownerPhone}`}
                className="py-2.5 rounded-xl bg-[#0F3D5E] text-white font-bold text-xs flex items-center justify-center gap-1"
              >
                <Phone className="w-3.5 h-3.5" /> Call Directly
              </a>
            )}
            <button
              onClick={() => onCopy(smsBody, 'Message text copied!')}
              className="py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Text
            </button>
          </div>
        </div>

        {/* Neutral Safety Notice */}
        <p className="text-[10px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-2.5 leading-snug">
          ClarkHub is a neutral directory and does not host chats or broker deals. Never send deposits before viewing. If anyone threatens or harasses you, block their number immediately on your phone and report threats to PNP or 911.
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: AUTH MODAL (Guest / Free Resident / Demo Landlord / Admin)
// ============================================================================
function AuthModal({ onClose, onLogin }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [role, setRole] = useState('resident');
  const [phone, setPhone] = useState('+63917');
  const [name, setName] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState('');

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!otpStep) {
      setOtpStep(true);
      return;
    }
    onLogin({
      id: generateId('user'),
      name: name.trim() || 'Clark Resident',
      phone,
      role,
      isVerified: true,
    });
  };

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-[380px] max-h-[88%] overflow-y-auto p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-black text-base text-slate-900">Sign In to ClarkHub</h2>
            <p className="text-[11px] text-slate-500">100% Free Forever for Residents & Sellers</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick 1-Tap Role Switcher for Testing */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
          <div className="text-[10px] font-extrabold uppercase text-slate-500">Quick 1-Tap Role Test</div>
          <button
            onClick={() =>
              onLogin({
                id: 'user-free-resident',
                name: 'Juan Dela Cruz',
                phone: '+639171110000',
                role: 'resident',
                isVerified: true,
              })
            }
            className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-left text-xs font-bold text-slate-800 flex items-center justify-between"
          >
            <span>Continue as Free Resident (No Sub)</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={() =>
              onLogin({
                id: 'user-landlord',
                name: 'MT Dorm Management (Kuya Mark)',
                phone: '+639175551234',
                role: 'landlord',
                isVerified: true,
              })
            }
            className="w-full py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-left text-xs font-bold text-emerald-900 flex items-center justify-between"
          >
            <span>Demo Landlord / Subscriber (MT Dorm)</span>
            <ChevronRight className="w-4 h-4 text-emerald-600" />
          </button>
          <button
            onClick={() =>
              onLogin({
                id: 'user-admin',
                name: 'ClarkHub System Admin',
                phone: '+639170000911',
                role: 'admin',
                isVerified: true,
              })
            }
            className="w-full py-2 px-3 rounded-xl bg-[#0B192C] text-amber-300 text-left text-xs font-extrabold flex items-center justify-between"
          >
            <span className="flex items-center gap-1.5"><Shield className="w-4 h-4" /> Log In as ClarkHub Admin</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Standard PH Mobile Login / Signup */}
        <form onSubmit={handleManualSubmit} className="space-y-2.5 text-xs">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button type="button" onClick={() => setMode('login')} className={`flex-1 py-1.5 rounded-lg font-bold ${mode === 'login' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>
              Log In
            </button>
            <button type="button" onClick={() => setMode('signup')} className={`flex-1 py-1.5 rounded-lg font-bold ${mode === 'signup' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>
              Create Free Account
            </button>
          </div>

          {!otpStep ? (
            <>
              {mode === 'signup' && (
                <>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name or Shop / Dorm Name"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 font-semibold"
                  >
                    <option value="resident">Resident / Renter</option>
                    <option value="landlord">Landlord / Dorm Owner</option>
                    <option value="seller">Food / Local Seller</option>
                  </select>
                </>
              )}
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="PH Mobile (+639...)"
                className="w-full border border-slate-200 rounded-xl px-3 py-2"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0F3D5E] text-white font-extrabold">
                Send SMS OTP
              </button>
            </>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-emerald-700 font-semibold">Enter 4-digit SMS OTP (Demo OTP: 1234)</p>
              <input
                required
                type="text"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="1234"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-center font-black tracking-widest"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">
                Verify & Continue
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: + POST LISTING CREATOR (100% FREE + OPTIONAL BOOST)
// ============================================================================
function PostListingView({ currentUser, plans, onRequireAuth, onPublishFree, onRequestBoostPublish }) {
  const [category, setCategory] = useState('Rentals');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Mabiga');
  const [landmark, setLandmark] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [contactPref, setContactPref] = useState('Call & SMS');
  const [contactHours, setContactHours] = useState('8AM–8PM');
  const [billsSetup, setBillsSetup] = useState('All-In / Free Bills');
  const [publishMode, setPublishMode] = useState('free'); // 'free' | planId
  const [refNo, setRefNo] = useState('');

  if (!currentUser) {
    return (
      <div className="p-6 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <Plus className="w-8 h-8" />
        </div>
        <h2 className="font-extrabold text-base text-slate-900">Post Unlimited Listings for ₱0</h2>
        <p className="text-xs text-slate-500">
          Sign in with your PH mobile number to post rentals, home-cooked menus, services, or pre-loved items for free forever.
        </p>
        <button onClick={onRequireAuth} className="px-5 py-2.5 bg-[#0F3D5E] text-white font-extrabold text-xs rounded-xl">
          Sign In / Create Free Account
        </button>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const numPrice = Number(price) || 0;
    const newListing = {
      id: generateId('lst'),
      category,
      title: title.trim(),
      area,
      landmark: landmark.trim() || area,
      price: numPrice,
      priceLabel: category === 'Rentals' ? `${formatPHP(numPrice)}/mo` : formatPHP(numPrice),
      isFeatured: false,
      featuredExpiry: null,
      status: 'active',
      adminNotice: '',
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      ownerPhone: currentUser.phone,
      contactPref,
      contactHours,
      views: 1,
      createdAt: TODAY_STR,
      lastConfirmedAt: TODAY_STR,
      description: description.trim() || 'Posted via ClarkHub Free Resident Directory.',
      ...(category === 'Rentals' && {
        rental: {
          propertyType: 'Bedspace / Dorm',
          hasTieredBunks: false,
          billsSetup,
          moveInTerms: '1 Mo Adv + 1 Mo Dep',
          advanceMonths: 1,
          depositMonths: 1,
          extraDeposit: 0,
          amenities: ['24/7 No Curfew', 'Fiber WiFi'],
          nearby: [area],
        },
      }),
      ...(category === 'Food & Menus' && {
        food: {
          isOpen: true,
          hours: contactHours,
          deliveryOptions: ['Maxim/Grab Ready'],
          menu: [{ id: 'm-new', name: title.trim(), price: numPrice }],
        },
      }),
      ...(category === 'Services' && {
        service: { serviceType: 'Repair & Maintenance', turnaround: 'Same-Day', options: ['Same-Day / Express'] },
      }),
      ...(category === 'Marketplace' && {
        marketplace: { condition: 'Good - Used', fulfillment: ['SM Clark Meetup'] },
      }),
    };

    if (publishMode === 'free') {
      onPublishFree(newListing);
    } else {
      const selectedPlan = plans.boosts.find((p) => p.id === publishMode);
      onRequestBoostPublish(newListing, selectedPlan, refNo.trim() || `GC-${Math.floor(100000 + Math.random() * 899999)}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 pb-20 space-y-3 text-xs">
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center gap-2.5">
        <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
        <div>
          <div className="font-extrabold text-emerald-900">100% Free Unlimited Posting</div>
          <div className="text-[11px] text-emerald-700">Standard listings are ₱0 forever. Optional Spotlight Boosts are below.</div>
        </div>
      </div>

      <div>
        <label className="font-bold text-slate-700 block mb-1">Category</label>
        <div className="grid grid-cols-2 gap-1.5">
          {['Rentals', 'Food & Menus', 'Services', 'Marketplace'].map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setCategory(c)}
              className={`py-2 rounded-xl font-bold border ${
                category === c ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Listing Title (e.g., Aircon Bedspace near Dau Gate)" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5" />

      <div className="grid grid-cols-2 gap-2">
        <select value={area} onChange={(e) => setArea(e.target.value)} className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 font-semibold">
          {['Clark Main Gate', 'Mabalacat / Dau Gate', 'Friendship Gate', 'Mabiga', 'Balibago'].map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <input required type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price (₱)" className="bg-white border border-slate-200 rounded-xl px-3 py-2.5" />
      </div>

      <input value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Landmark (e.g., 5 mins to Clark Mabalacat Gate)" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5" />

      {category === 'Rentals' && (
        <select value={billsSetup} onChange={(e) => setBillsSetup(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 font-semibold">
          <option value="All-In / Free Bills">All-In / Free Bills</option>
          <option value="Own Submeter / Excl. Bills">Own Submeter / Excl. Bills</option>
        </select>
      )}

      <div className="grid grid-cols-2 gap-2">
        <select value={contactPref} onChange={(e) => setContactPref(e.target.value)} className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 font-semibold">
          <option value="Call & SMS">Call & SMS</option>
          <option value="SMS Only">SMS Only</option>
        </select>
        <input value={contactHours} onChange={(e) => setContactHours(e.target.value)} placeholder="Best Contact Hours" className="bg-white border border-slate-200 rounded-xl px-3 py-2.5" />
      </div>

      <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Details, inclusions, rules, or menu items..." className="w-full bg-white border border-slate-200 rounded-xl p-3" />

      {/* Publishing Option: Free vs Optional Spotlight Boost (Live Admin Prices!) */}
      <div className="space-y-2 pt-1">
        <label className="font-extrabold text-slate-800 block">Choose Visibility</label>
        <button
          type="button"
          onClick={() => setPublishMode('free')}
          className={`w-full p-3 rounded-xl border text-left flex items-center justify-between ${
            publishMode === 'free' ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500' : 'bg-white border-slate-200'
          }`}
        >
          <div>
            <div className="font-extrabold text-emerald-900">Free Resident Post</div>
            <div className="text-[11px] text-emerald-700">Unlimited forever • Standard feed</div>
          </div>
          <span className="font-black text-emerald-700 text-sm">₱0</span>
        </button>

        {plans.boosts.map((p) => (
          <button
            type="button"
            key={p.id}
            onClick={() => setPublishMode(p.id)}
            className={`w-full p-3 rounded-xl border text-left flex items-center justify-between ${
              publishMode === p.id ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-500' : 'bg-white border-slate-200'
            }`}
          >
            <div>
              <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                {p.title} <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">{p.tag}</span>
              </div>
              <div className="text-[11px] text-slate-500">Pinned top of feed for {p.days} days + Digital Receipt</div>
            </div>
            <span className="font-black text-[#0F3D5E] text-sm">{formatPHP(p.price)}</span>
          </button>
        ))}

        {publishMode !== 'free' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1.5">
            <div className="font-bold text-amber-900 text-[11px]">GCash / QRPh Payment Reference #</div>
            <input
              required
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder="e.g., GC-9928172"
              className="w-full bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
        )}
      </div>

      <button type="submit" className="w-full py-3 rounded-xl bg-[#0F3D5E] text-white font-extrabold text-xs shadow-md">
        {publishMode === 'free' ? 'Publish Free Listing (₱0)' : 'Continue to Boost Confirmation'}
      </button>
    </form>
  );
}

// ============================================================================
// SUB-COMPONENT: MY ADS & RECEIPTS PORTAL (Stackable +15/+30d & Receipts)
// ============================================================================
function MyAdsAndReceiptsView({
  currentUser, subTab, setSubTab, listings, subscriptions, transactions, plans,
  onRefreshListing, onToggleStatus, onMoveToTrash, onUpdateRenewalIntent,
  onRequestBoostOrExtend, onViewReceipt
}) {
  const [extRef, setExtRef] = useState('');

  if (!currentUser) return null;

  return (
    <div className="p-3 pb-20 space-y-3">
      {/* Sub-Tabs */}
      <div className="flex bg-slate-200/80 p-1 rounded-xl text-xs font-bold">
        <button
          onClick={() => setSubTab('listings')}
          className={`flex-1 py-2 rounded-lg transition ${subTab === 'listings' ? 'bg-white text-[#0F3D5E] shadow-sm' : 'text-slate-600'}`}
        >
          My Listings ({listings.length})
        </button>
        <button
          onClick={() => setSubTab('receipts')}
          className={`flex-1 py-2 rounded-lg transition ${subTab === 'receipts' ? 'bg-white text-[#0F3D5E] shadow-sm' : 'text-slate-600'}`}
        >
          Subscription & Receipts ({transactions.length})
        </button>
      </div>

      {subTab === 'listings' && (
        <div className="space-y-3">
          {/* One-Way System Notice Banner */}
          {listings.filter((l) => l.status === 'under_review' || l.status === 'hidden').map((l) => (
            <div key={l.id} className="bg-amber-50 border border-amber-300 rounded-2xl p-3 text-xs space-y-1">
              <div className="font-extrabold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> System Notice: {l.title}
              </div>
              <p className="text-amber-800">{l.adminNotice || 'Temporarily paused for verification. Please review and update your listing details.'}</p>
            </div>
          ))}

          {listings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              You haven't posted any listings yet. Tap "+ Post" to publish for ₱0!
            </div>
          ) : (
            listings.map((l) => (
              <div key={l.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {l.isFeatured && <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">★ FEATURED</span>}
                      <span className="text-[10px] font-semibold text-slate-500">{l.views} views • Confirmed {formatDateReadable(l.lastConfirmedAt)}</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 mt-1">{l.title}</h4>
                    <p className="text-xs text-[#0F3D5E] font-bold">{l.priceLabel}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
                  <button onClick={() => onRefreshListing(l.id)} className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                    ✓ Confirm Available
                  </button>
                  <button onClick={() => onToggleStatus(l.id)} className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]">
                    {l.status === 'full' ? 'Mark Available' : 'Mark Full / Sold'}
                  </button>
                  {!l.isFeatured && (
                    <button
                      onClick={() => onRequestBoostOrExtend(l, null, plans.boosts[0], `GC-${Math.floor(100000 + Math.random() * 899999)}`)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 font-bold text-[11px]"
                    >
                      ★ Boost ({formatPHP(plans.boosts[0].price)})
                    </button>
                  )}
                  <button onClick={() => onMoveToTrash(l)} className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 font-bold text-[11px] ml-auto">
                    Trash
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'receipts' && (
        <div className="space-y-3">
          {/* Active Subscriptions & Stackable +15 / +30 Day Extensions */}
          {subscriptions.map((sub) => {
            const daysLeft = daysBetween(TODAY_STR, sub.expiryDate);
            return (
              <div key={sub.id} className="bg-white rounded-2xl border border-amber-300 p-3.5 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${sub.isComp ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {sub.isComp ? 'FREE COMP' : 'PAID SPOTLIGHT'}
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-900 mt-1">{sub.planTitle}</h4>
                    <p className="text-xs text-slate-500">{sub.listingTitle}</p>
                  </div>
                  <div className="text-right">
                    <div className={`text-xs font-black px-2 py-1 rounded-lg ${daysLeft > 5 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                      {daysLeft >= 0 ? `${daysLeft}d left` : 'Expired'}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Exp: {formatDateReadable(sub.expiryDate)}</div>
                  </div>
                </div>

                {/* Renewal Preference Toggle (Syncs live with Admin!) */}
                <div className="bg-slate-50 rounded-xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-500">Renewal Preference (Visible to Admin):</div>
                  <div className="grid grid-cols-3 gap-1">
                    {['Wants to Extend', 'Undecided', 'Not Renewing'].map((intent) => (
                      <button
                        key={intent}
                        onClick={() => onUpdateRenewalIntent(sub.id, intent)}
                        className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                          sub.renewalIntent === intent ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]' : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {intent === 'Wants to Extend' ? 'Extend ✓' : intent}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stackable +15 Days / +30 Days Extension Controls */}
                <div className="space-y-1.5">
                  <input
                    value={extRef}
                    onChange={(e) => setExtRef(e.target.value)}
                    placeholder="GCash / QRPh Ref # for extension (optional in demo)"
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {plans.extensions.map((ext) => (
                      <button
                        key={ext.id}
                        onClick={() =>
                          onRequestBoostOrExtend(
                            null,
                            sub,
                            ext,
                            extRef.trim() || `GC-${Math.floor(100000 + Math.random() * 899999)}`
                          )
                        }
                        className="py-2 px-2 rounded-xl bg-[#0F3D5E] text-white font-bold text-[11px] hover:bg-[#0a2c44]"
                      >
                        {ext.title} ({formatPHP(ext.price)})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Transaction & Receipt History */}
          <div className="space-y-2">
            <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wide">Digital Receipts History</h4>
            {transactions.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-500">
                No transactions or receipts yet.
              </div>
            ) : (
              transactions.map((tx) => (
                <div
                  key={tx.id}
                  onClick={() => onViewReceipt(tx)}
                  className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between cursor-pointer hover:border-[#0F3D5E]"
                >
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">{tx.planTitle}</div>
                    <div className="text-[10px] text-slate-500">{tx.id} • {formatDateReadable(tx.date)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-black text-[#0F3D5E]">{tx.status === 'FREE COMP' ? '₱0.00 COMP' : formatPHP(tx.amount)}</div>
                    <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${
                      tx.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : tx.status === 'REFUNDED' ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-800'
                    }`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: EXECUTIVE ADMIN COMMAND CENTER (6 SUB-TABS)
// ============================================================================
function AdminCommandCenter({
  subTab, setSubTab, listings, setListings, reports, setReports,
  subscriptions, setSubscriptions, transactions, setTransactions,
  plans, setPlans, hotlines, setHotlines, suggestions, setSuggestions,
  trash, setTrash, auditLog, broadcast, setBroadcast,
  verifiedSellers, setVerifiedSellers, setConfirmPopup,
  executeBoostOrSubAction, onViewReceipt, logAudit, triggerToast,
  onExportBackup, onResetDemo
}) {
  // Local Admin UI states
  const [reportFilter, setReportFilter] = useState('Pending Review');
  const [reviewingReport, setReviewingReport] = useState(null);
  const [check1, setCheck1] = useState(false);
  const [check2, setCheck2] = useState(false);
  const [check3, setCheck3] = useState(false);
  const [internalNote, setInternalNote] = useState('');

  const [subFilter, setSubFilter] = useState('All');
  const [editingPlans, setEditingPlans] = useState(false);
  const [draftPlans, setDraftPlans] = useState(plans);
  const [txFilter, setTxFilter] = useState('All');
  const [auditSearch, setAuditSearch] = useState('');

  // Financial KPI Calculations
  const grossCash = transactions.filter((t) => t.status === 'PAID').reduce((s, t) => s + t.amount, 0);
  const compPromoValue = transactions.filter((t) => t.status === 'FREE COMP').reduce((s, t) => s + (t.promoValue || 0), 0);
  const activePaidSubs = subscriptions.filter((s) => s.status === 'active' && !s.isComp).length;
  const activeCompSubs = subscriptions.filter((s) => s.status === 'active' && s.isComp).length;
  const projectedRenewals = subscriptions
    .filter((s) => s.status === 'active' && s.renewalIntent === 'Wants to Extend')
    .reduce((sum, s) => sum + (plans.boosts[2]?.price || 299), 0);

  const exportCsv = () => {
    const header = 'ReceiptID,Date,User,Listing,Plan,Method,RefNo,AmountPHP,Status\n';
    const rows = transactions
      .map((t) => `${t.id},${t.date},"${t.userName}","${t.listingTitle}","${t.planTitle}",${t.method},${t.refNo},${t.amount},${t.status}`)
      .join('\n');
    downloadTextFile(`clarkhub-financials-${TODAY_STR}.csv`, header + rows, 'text/csv;charset=utf-8');
    triggerToast('Financial CSV exported!');
  };

  return (
    <div className="pb-20">
      {/* 6 Scrollable Admin Sub-Tabs */}
      <div className="bg-[#162B47] px-3 py-2 flex gap-1.5 overflow-x-auto no-scrollbar sticky top-0 z-10">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'reports', label: `Reports (${reports.filter((r) => r.status === 'Pending Review').length})` },
          { id: 'subscribers', label: 'Subscribers & Plans' },
          { id: 'financials', label: 'Financials' },
          { id: 'localhub', label: `Local Hub (${suggestions.filter((s) => s.status === 'Pending').length})` },
          { id: 'vault', label: `Vault (${trash.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
              subTab === t.id ? 'bg-amber-400 text-[#0B192C]' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-3 space-y-3 text-xs">
        {/* ==================== ADMIN 1: OVERVIEW ==================== */}
        {subTab === 'overview' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Active Listings</div>
                <div className="text-xl font-black text-[#0B192C] mt-0.5">{listings.length}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Gross Revenue</div>
                <div className="text-xl font-black text-emerald-600 mt-0.5">{formatPHP(grossCash)}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Active Subscribers</div>
                <div className="text-lg font-black text-[#0F3D5E] mt-0.5">{activePaidSubs} Paid • {activeCompSubs} Comp</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Open Reports / Vault</div>
                <div className="text-lg font-black text-red-600 mt-0.5">
                  {reports.filter((r) => r.status === 'Pending Review').length} Rep • {trash.length} Trash
                </div>
              </div>
            </div>

            {/* Community Broadcast Banner Control */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 text-amber-500" /> Community Broadcast Banner
                </h4>
                <button
                  onClick={() => {
                    setBroadcast((b) => ({ ...b, enabled: !b.enabled }));
                    triggerToast(`Broadcast banner ${!broadcast.enabled ? 'enabled' : 'disabled'}.`);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                    broadcast.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {broadcast.enabled ? 'LIVE ON EXPLORE' : 'OFF'}
                </button>
              </div>
              <textarea
                rows={2}
                value={broadcast.message}
                onChange={(e) => setBroadcast((b) => ({ ...b, message: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl p-2 text-xs"
              />
              <div className="flex gap-1.5">
                {['amber', 'red', 'navy'].map((sev) => (
                  <button
                    key={sev}
                    onClick={() => setBroadcast((b) => ({ ...b, severity: sev }))}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase border ${
                      broadcast.severity === sev ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>

            {/* Data Tools */}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={onExportBackup} className="py-2.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-800 flex items-center justify-center gap-1.5">
                <Download className="w-4 h-4" /> Backup JSON
              </button>
              <button onClick={onResetDemo} className="py-2.5 rounded-xl bg-amber-50 border border-amber-200 font-bold text-amber-900 flex items-center justify-center gap-1.5">
                <RotateCcw className="w-4 h-4" /> Reset Demo
              </button>
            </div>
          </>
        )}

        {/* ==================== ADMIN 2: UNBIASED REPORTS & MODERATION ==================== */}
        {subTab === 'reports' && (
          <div className="space-y-3">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {['Pending Review', 'Under Review', 'Resolved', 'All'].map((f) => (
                <button
                  key={f}
                  onClick={() => setReportFilter(f)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    reportFilter === f ? 'bg-[#0B192C] text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {reports
              .filter((r) => reportFilter === 'All' || r.status === reportFilter)
              .map((r) => (
                <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="bg-red-50 text-red-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">{r.reason}</span>
                    <span className="text-[10px] font-bold text-slate-500">{r.status}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">{r.listingTitle}</h4>
                  <p className="text-slate-600 italic">"{r.notes}"</p>
                  <div className="text-[10px] text-slate-500">Reported by {r.reporterName} ({r.reporterCount} report/s) • {r.createdAt}</div>
                  <button
                    onClick={() => {
                      setReviewingReport(r);
                      setCheck1(false);
                      setCheck2(false);
                      setCheck3(false);
                      setInternalNote(r.internalNote || '');
                    }}
                    className="w-full py-2 rounded-xl bg-[#0B192C] text-white font-bold text-xs"
                  >
                    Open Fair Verification Review
                  </button>
                </div>
              ))}

            {/* Manage Verified Seller Badges */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
              <h4 className="font-extrabold text-slate-900">Manage Verified Seller Badges</h4>
              {[
                { id: 'user-landlord', name: 'MT Dorm Management (Kuya Mark)' },
                { id: 'user-mel', name: 'Ate Mel Kitchen' },
                { id: 'user-dau-owner', name: 'Aling Rosa Apartments' },
              ].map((s) => (
                <div key={s.id} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                  <span className="font-semibold text-slate-800">{s.name}</span>
                  <button
                    onClick={() => {
                      setVerifiedSellers((v) => ({ ...v, [s.id]: !v[s.id] }));
                      triggerToast(`Updated Verified badge for ${s.name}`);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      verifiedSellers[s.id] ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {verifiedSellers[s.id] ? '✓ Verified' : 'Unverified'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== ADMIN 3: SUBSCRIBERS & PLAN PRICING EDITOR ==================== */}
        {subTab === 'subscribers' && (
          <div className="space-y-3">
            {/* Editable Subscription Plans & Pricing Editor */}
            <div className="bg-white border border-amber-300 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-amber-600" /> Spotlight Plan Pricing Editor
                </h4>
                <button
                  onClick={() => {
                    if (editingPlans) {
                      setPlans(draftPlans);
                      logAudit('Plan Pricing Updated', `7d: ${formatPHP(draftPlans.boosts[0].price)}, 15d: ${formatPHP(draftPlans.boosts[1].price)}, 30d: ${formatPHP(draftPlans.boosts[2].price)}`);
                      triggerToast('Plan titles & prices updated app-wide!');
                    } else {
                      setDraftPlans(plans);
                    }
                    setEditingPlans(!editingPlans);
                  }}
                  className="px-3 py-1 rounded-lg bg-[#0B192C] text-amber-300 font-bold text-[11px]"
                >
                  {editingPlans ? 'Save Changes' : 'Edit Plans'}
                </button>
              </div>

              {!editingPlans ? (
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {plans.boosts.map((p) => (
                    <div key={p.id} className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                      <div className="text-[10px] font-bold text-slate-600 truncate">{p.title}</div>
                      <div className="text-sm font-black text-[#0F3D5E]">{formatPHP(p.price)}</div>
                      <div className="text-[9px] text-slate-400">{p.days} days</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {draftPlans.boosts.map((p, idx) => (
                    <div key={p.id} className="grid grid-cols-12 gap-1.5 items-center">
                      <input
                        value={p.title}
                        onChange={(e) => {
                          const next = { ...draftPlans, boosts: draftPlans.boosts.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)) };
                          setDraftPlans(next);
                        }}
                        className="col-span-6 border border-slate-200 rounded-lg px-2 py-1 text-[11px]"
                      />
                      <input
                        type="number"
                        value={p.days}
                        onChange={(e) => {
                          const next = { ...draftPlans, boosts: draftPlans.boosts.map((x, i) => (i === idx ? { ...x, days: Number(e.target.value) } : x)) };
                          setDraftPlans(next);
                        }}
                        className="col-span-3 border border-slate-200 rounded-lg px-2 py-1 text-[11px]"
                      />
                      <input
                        type="number"
                        value={p.price}
                        onChange={(e) => {
                          const next = { ...draftPlans, boosts: draftPlans.boosts.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)) };
                          setDraftPlans(next);
                        }}
                        className="col-span-3 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Subscriber Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {['All', 'Active Paid', 'Expiring Soon', 'Wants to Extend', 'Free Comp', 'Expired'].map((f) => (
                <button
                  key={f}
                  onClick={() => setSubFilter(f)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    subFilter === f ? 'bg-[#0B192C] text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Subscribers List with Mandatory Confirmation Pop-Up Actions */}
            {subscriptions
              .filter((s) => {
                const d = daysBetween(TODAY_STR, s.expiryDate);
                if (subFilter === 'Active Paid') return s.status === 'active' && !s.isComp && d >= 0;
                if (subFilter === 'Expiring Soon') return s.status === 'active' && d >= 0 && d <= 5;
                if (subFilter === 'Wants to Extend') return s.renewalIntent === 'Wants to Extend';
                if (subFilter === 'Free Comp') return s.isComp;
                if (subFilter === 'Expired') return s.status === 'expired' || d < 0;
                return true;
              })
              .map((s) => {
                const daysLeft = daysBetween(TODAY_STR, s.expiryDate);
                const ext15 = plans.extensions[0];
                const ext30 = plans.extensions[1];

                const triggerAdminStack = (days, isComp, price, label) => {
                  const newExp = stackExpiry(s.expiryDate, days);
                  setConfirmPopup({
                    title: isComp ? 'Confirm Free Comp Grant' : 'Confirm Paid Extension',
                    badge: isComp ? '₱0.00 FREE COMP' : 'PAID EXTENSION',
                    details: [
                      { label: 'Subscriber', value: s.userName },
                      { label: 'Listing', value: s.listingTitle },
                      { label: 'Action', value: label },
                      { label: 'Amount', value: isComp ? '₱0.00 (Free Comp)' : formatPHP(price) },
                      { label: 'Previous Expiry', value: formatDateReadable(s.expiryDate) },
                      { label: 'New Expiry', value: formatDateReadable(newExp) },
                    ],
                    note: 'This will update the subscriber expiry, log a Digital Receipt, and record an Audit Log entry.',
                    confirmLabel: 'Confirm Action',
                    onConfirm: () => {
                      executeBoostOrSubAction({
                        mode: isComp ? 'STACK_FREE' : 'STACK_PAID',
                        subId: s.id,
                        listingId: s.listingId,
                        listingTitle: s.listingTitle,
                        category: s.category,
                        userId: s.userId,
                        userName: s.userName,
                        userPhone: s.userPhone,
                        planTitle: label,
                        daysAdded: days,
                        amount: isComp ? 0 : price,
                        promoValue: isComp ? price : 0,
                        method: isComp ? 'Admin Complimentary Grant' : 'Admin Logged Paid',
                        refNo: isComp ? `COMP-${days}D` : `ADM-${Math.floor(10000 + Math.random() * 89999)}`,
                        currentExpiry: s.expiryDate,
                        newExpiry: newExp,
                      });
                      setConfirmPopup(null);
                    },
                  });
                };

                return (
                  <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-extrabold text-slate-900">{s.userName}</div>
                        <div className="text-[11px] text-slate-500">{s.listingTitle}</div>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${s.isComp ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}`}>
                            {s.planTitle}
                          </span>
                          <span className="text-[9px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                            Intent: {s.renewalIntent}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-xs font-black ${daysLeft > 5 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {daysLeft >= 0 ? `${daysLeft}d left` : 'Expired'}
                        </div>
                        <div className="text-[10px] text-slate-400">{formatDateReadable(s.expiryDate)}</div>
                      </div>
                    </div>

                    {/* Stackable Paid & Free Quick Buttons */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100">
                      <button
                        onClick={() => triggerAdminStack(15, false, ext15.price, ext15.title)}
                        className="py-1.5 rounded-lg bg-[#0F3D5E] text-white font-bold text-[10px]"
                      >
                        +15d Paid ({formatPHP(ext15.price)})
                      </button>
                      <button
                        onClick={() => triggerAdminStack(30, false, ext30.price, ext30.title)}
                        className="py-1.5 rounded-lg bg-[#0F3D5E] text-white font-bold text-[10px]"
                      >
                        +30d Paid ({formatPHP(ext30.price)})
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[7, 15, 30].map((d) => (
                        <button
                          key={d}
                          onClick={() => triggerAdminStack(d, true, d === 7 ? plans.boosts[0].price : d === 15 ? plans.boosts[1].price : plans.boosts[2].price, `+${d} Days Free Comp`)}
                          className="py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[10px]"
                        >
                          +{d}d Free
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={() =>
                          setConfirmPopup({
                            title: 'Revoke Spotlight Access?',
                            badge: 'REVOKE',
                            details: [
                              { label: 'Subscriber', value: s.userName },
                              { label: 'Listing', value: s.listingTitle },
                              { label: 'Effect', value: 'Removes Featured pin; free listing stays live.' },
                            ],
                            confirmLabel: 'Confirm Revoke',
                            onConfirm: () => {
                              executeBoostOrSubAction({ mode: 'REVOKE', subId: s.id, listingId: s.listingId, listingTitle: s.listingTitle, userName: s.userName });
                              setConfirmPopup(null);
                            },
                          })
                        }
                        className="text-[10px] font-bold text-red-600"
                      >
                        Pause / Revoke Access
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* ==================== ADMIN 4: SIMPLE FINANCIAL REPORT ==================== */}
        {subTab === 'financials' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white border border-slate-200 rounded-2xl p-3">
                <div className="text-[10px] font-bold text-slate-500">GROSS CASH COLLECTED</div>
                <div className="text-lg font-black text-emerald-600">{formatPHP(grossCash)}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3">
                <div className="text-[10px] font-bold text-slate-500">FREE COMP PROMO VALUE</div>
                <div className="text-lg font-black text-sky-700">{formatPHP(compPromoValue)}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3 col-span-2 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold text-slate-500">PROJECTED RENEWALS ("WANTS TO EXTEND")</div>
                  <div className="text-base font-black text-[#0F3D5E]">{formatPHP(projectedRenewals)}</div>
                </div>
                <button onClick={exportCsv} className="px-3 py-2 rounded-xl bg-[#0B192C] text-white font-bold text-[11px] flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>

            {/* Pure Tailwind 4-Month Revenue Trend Bar Chart */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
              <div className="text-[11px] font-extrabold text-slate-800 mb-3">4-Month Revenue Trend (₱)</div>
              <div className="flex items-end justify-between h-24 gap-3 px-2">
                {[
                  { m: 'Sep', val: 480 },
                  { m: 'Oct', val: 720 },
                  { m: 'Nov', val: 950 },
                  { m: 'Dec', val: grossCash },
                ].map((bar) => {
                  const pct = Math.min(100, Math.max(15, Math.round((bar.val / Math.max(grossCash, 1000)) * 100)));
                  return (
                    <div key={bar.m} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-[9px] font-bold text-slate-600">{formatPHP(bar.val)}</span>
                      <div className="w-full bg-slate-100 rounded-t-lg h-16 flex items-end overflow-hidden">
                        <div style={{ height: `${pct}%` }} className="w-full bg-[#0F3D5E] rounded-t-lg transition-all" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">{bar.m}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Transaction Ledger */}
            <div className="flex gap-1.5">
              {['All', 'PAID', 'FREE COMP', 'REFUNDED'].map((f) => (
                <button
                  key={f}
                  onClick={() => setTxFilter(f)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    txFilter === f ? 'bg-[#0B192C] text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {transactions
                .filter((t) => txFilter === 'All' || t.status === txFilter)
                .map((t) => (
                  <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{t.userName}</div>
                      <div className="text-[10px] text-slate-500">{t.id} • {t.planTitle} • {t.refNo}</div>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <div className="font-black text-[#0F3D5E]">{t.status === 'FREE COMP' ? '₱0 COMP' : formatPHP(t.amount)}</div>
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => onViewReceipt(t)} className="text-[10px] font-bold text-sky-700 underline">Receipt</button>
                        {t.status === 'PAID' && (
                          <button
                            onClick={() =>
                              setConfirmPopup({
                                title: 'Issue Refund?',
                                badge: 'REFUND',
                                details: [
                                  { label: 'Receipt ID', value: t.id },
                                  { label: 'User', value: t.userName },
                                  { label: 'Refund Amount', value: formatPHP(t.amount) },
                                ],
                                confirmLabel: 'Confirm Refund',
                                onConfirm: () => {
                                  executeBoostOrSubAction({ mode: 'REFUND', txId: t.id, amount: t.amount });
                                  setConfirmPopup(null);
                                },
                              })
                            }
                            className="text-[10px] font-bold text-red-600 underline"
                          >
                            Refund
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ==================== ADMIN 5: LOCAL HUB CMS & SUGGESTIONS ==================== */}
        {subTab === 'localhub' && (
          <div className="space-y-3">
            <h4 className="font-extrabold text-slate-900">Resident Suggestions Queue ({suggestions.filter((s) => s.status === 'Pending').length})</h4>
            {suggestions.map((s) => (
              <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex justify-between">
                  <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded-full">{s.type}</span>
                  <span className="text-[10px] font-bold text-slate-500">{s.status}</span>
                </div>
                <div className="font-bold text-slate-900">{s.targetTitle}</div>
                <p className="text-slate-600">{s.details}</p>
                <div className="text-[10px] text-slate-400">By {s.submittedBy} • {s.createdAt}</div>
                {s.status === 'Pending' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => {
                        setSuggestions((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: 'Approved' } : x)));
                        logAudit('Hotline Suggestion Approved', s.targetTitle);
                        triggerToast('Suggestion approved & logged.');
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                    >
                      Quick Approve
                    </button>
                    <button
                      onClick={() => {
                        setSuggestions((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: 'Dismissed' } : x)));
                        triggerToast('Suggestion dismissed.');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 font-bold text-[11px]"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ==================== ADMIN 6: TRASH VAULT & AUDIT LOG ==================== */}
        {subTab === 'vault' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h4 className="font-extrabold text-slate-900">30-Day Trash & Recovery Vault ({trash.length})</h4>
              {trash.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-4 text-center text-slate-500">Trash vault is empty.</div>
              ) : (
                trash.map((item) => (
                  <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="font-bold text-slate-900">{item.title}</span>
                      <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-bold">{item.itemType}</span>
                    </div>
                    <div className="text-[10px] text-slate-500">Deleted {item.deletedAt} • Reason: {item.reason}</div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          if (item.itemType === 'Listing') setListings((prev) => [item.payload, ...prev]);
                          if (item.itemType === 'Hotline') setHotlines((prev) => [item.payload, ...prev]);
                          setTrash((prev) => prev.filter((x) => x.id !== item.id));
                          logAudit('Restored from Trash', item.title);
                          triggerToast(`Restored "${item.title}" intact!`);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                      >
                        1-Tap Restore
                      </button>
                      <button
                        onClick={() =>
                          setConfirmPopup({
                            title: 'Permanent Delete?',
                            badge: 'IRREVERSIBLE',
                            details: [
                              { label: 'Item', value: item.title },
                              { label: 'Warning', value: 'Cannot be recovered after permanent deletion.' },
                            ],
                            confirmLabel: 'Delete Permanently',
                            onConfirm: () => {
                              setTrash((prev) => prev.filter((x) => x.id !== item.id));
                              logAudit('Permanently Deleted', item.title);
                              setConfirmPopup(null);
                              triggerToast('Item permanently deleted.');
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 font-bold text-[11px]"
                      >
                        Delete Forever
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Searchable Audit Log */}
            <div className="space-y-2">
              <h4 className="font-extrabold text-slate-900">Chronological Audit Log</h4>
              <input
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search audit log..."
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <div className="space-y-1.5">
                {auditLog
                  .filter((a) => !auditSearch || a.detail.toLowerCase().includes(auditSearch.toLowerCase()) || a.action.toLowerCase().includes(auditSearch.toLowerCase()))
                  .map((a) => (
                    <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-2.5 text-[11px]">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>{a.action}</span>
                        <span className="text-slate-400">{a.date}</span>
                      </div>
                      <div className="text-slate-600 mt-0.5">{a.detail}</div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FAIR VERIFICATION REVIEW MODAL */}
      {reviewingReport && (
        <div className="absolute inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl w-full max-w-[380px] max-h-[88%] overflow-y-auto p-4 space-y-3 text-xs shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-slate-900">Fair Verification Review</h3>
              <button onClick={() => setReviewingReport(null)} className="p-1 bg-slate-100 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1">
              <div className="font-bold text-slate-900">{reviewingReport.listingTitle}</div>
              <div className="text-red-700 font-semibold">Claim: {reviewingReport.reason}</div>
              <div className="text-slate-600">"{reviewingReport.notes}"</div>
            </div>

            {/* Mandatory 3-Checkbox Neutral Verification Checklist */}
            <div className="space-y-1.5 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              <div className="font-extrabold text-amber-900">Neutral Verification Checklist</div>
              <label className="flex items-center gap-2"><input type="checkbox" checked={check1} onChange={(e) => setCheck1(e.target.checked)} /> Checked seller history for competitor sabotage</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={check2} onChange={(e) => setCheck2(e.target.checked)} /> Verified listing details & freshness date</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={check3} onChange={(e) => setCheck3(e.target.checked)} /> Ready to apply fair graduated action</label>
            </div>

            <textarea
              rows={2}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Internal verification note (saved to Audit Log)..."
              className="w-full border border-slate-200 rounded-xl p-2"
            />

            <div className="space-y-1.5">
              <button
                disabled={!check1 || !check2 || !check3}
                onClick={() => {
                  setListings((prev) =>
                    prev.map((l) =>
                      l.id === reviewingReport.listingId
                        ? { ...l, status: 'under_review', adminNotice: `Under Review: ${reviewingReport.reason}. Please verify and update your listing.` }
                        : l
                    )
                  );
                  setReports((prev) => prev.map((r) => (r.id === reviewingReport.id ? { ...r, status: 'Under Review', internalNote } : r)));
                  logAudit('Set Under Review', `${reviewingReport.listingTitle} — ${internalNote || reviewingReport.reason}`);
                  setReviewingReport(null);
                  triggerToast('Listing set Under Review + One-Way Notice posted.');
                }}
                className="w-full py-2 rounded-xl bg-amber-500 disabled:opacity-40 text-white font-bold"
              >
                Set Under Review (Post One-Way Notice)
              </button>
              <button
                disabled={!check1 || !check2 || !check3}
                onClick={() => {
                  setReports((prev) => prev.map((r) => (r.id === reviewingReport.id ? { ...r, status: 'Resolved', internalNote } : r)));
                  logAudit('Report Cleared', `${reviewingReport.listingTitle} kept live.`);
                  setReviewingReport(null);
                  triggerToast('Report cleared & listing kept live.');
                }}
                className="w-full py-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white font-bold"
              >
                Clear Report & Keep Live
              </button>
              <a
                href={`sms:${reviewingReport.sellerPhone}?body=${encodeURIComponent(`Hi ${reviewingReport.sellerName}, ClarkHub Admin here regarding "${reviewingReport.listingTitle}". Please confirm if still available.`)}`}
                className="w-full py-2 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Optional: Text Seller Directly
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: DIGITAL SUBSCRIPTION RECEIPT MODAL
// ============================================================================
function DigitalReceiptModal({ tx, onClose, onCopy }) {
  const receiptText = [
    'CLARKHUB DIGITAL SUBSCRIPTION RECEIPT',
    'Payment Acknowledgment — Non-VAT / Community Directory Boost',
    '----------------------------------------',
    `Receipt ID: ${tx.id}`,
    `Date Issued: ${formatDateReadable(tx.date)} ${tx.time}`,
    `Account: ${tx.userName} (${tx.userPhone})`,
    `Listing: ${tx.listingTitle}`,
    `Plan: ${tx.planTitle}`,
    `Coverage: ${formatDateReadable(tx.coverageStart)} -> ${formatDateReadable(tx.coverageEnd)}`,
    `Method: ${tx.method} (Ref: ${tx.refNo})`,
    `Amount: ${tx.status === 'FREE COMP' ? '₱0.00 FREE COMP' : formatPHP(tx.amount)}`,
    `Status: ${tx.status}`,
  ].join('\n');

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-[360px] overflow-hidden shadow-2xl border border-slate-200">
        <div className="bg-[#0F3D5E] text-white p-4 flex items-start justify-between">
          <div>
            <div className="text-[10px] font-bold text-emerald-300 uppercase">Payment Acknowledgment (Non-VAT)</div>
            <h3 className="font-black text-sm mt-0.5">ClarkHub Digital Receipt</h3>
          </div>
          <button onClick={onClose} className="p-1 bg-white/10 rounded-full"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-4 space-y-2 text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-dashed border-slate-300">
            <span className="font-mono font-bold text-slate-700">{tx.id}</span>
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              tx.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : tx.status === 'REFUNDED' ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-800'
            }`}>
              {tx.status}
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between"><span className="text-slate-500">Issued</span><span className="font-bold">{formatDateReadable(tx.date)} {tx.time}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Account</span><span className="font-bold text-right">{tx.userName}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Listing</span><span className="font-bold text-right max-w-[190px] truncate">{tx.listingTitle}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Plan</span><span className="font-bold">{tx.planTitle}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Coverage</span><span className="font-bold">{formatDateReadable(tx.coverageStart)} → {formatDateReadable(tx.coverageEnd)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Ref #</span><span className="font-bold">{tx.refNo}</span></div>
          </div>
          <div className="pt-2 border-t border-dashed border-slate-300 flex justify-between items-center text-sm font-black text-[#0F3D5E]">
            <span>Total Paid</span>
            <span>{tx.status === 'FREE COMP' ? '₱0.00 FREE COMP' : formatPHP(tx.amount)}</span>
          </div>
        </div>

        <div className="p-3 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2">
          <button onClick={() => onCopy(receiptText, 'Receipt summary copied!')} className="py-2 rounded-xl bg-white border border-slate-200 font-bold text-xs flex items-center justify-center gap-1">
            <Copy className="w-3.5 h-3.5" /> Copy
          </button>
          <button
            onClick={() => {
              downloadTextFile(`${tx.id}-ClarkHub-Receipt.txt`, receiptText);
              onCopy(receiptText, 'Receipt (.txt) downloaded!');
            }}
            className="py-2 rounded-xl bg-[#0F3D5E] text-white font-bold text-xs flex items-center justify-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Download .txt
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: REPORT MODAL & SUGGESTION MODAL
// ============================================================================
function ReportModal({ listing, onClose, onSubmit }) {
  const [reason, setReason] = useState('Outdated / Already Full');
  const [notes, setNotes] = useState('');
  return (
    <div className="absolute inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-[360px] p-4 space-y-3 text-xs shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-sm text-slate-900">Report Listing</h3>
          <button onClick={onClose} className="p-1 bg-slate-100 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-slate-500">Reporting: <strong>{listing.title}</strong></p>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 font-semibold">
          <option>Outdated / Already Full</option>
          <option>Suspicious / Deposit Requested</option>
          <option>Wrong Price or Misleading Info</option>
          <option>Harassment / Safety Concern</option>
        </select>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Brief details to help Admin verify fairly..." className="w-full border border-slate-200 rounded-xl p-2.5" />
        <button onClick={() => onSubmit(reason, notes || 'Flagged by resident.')} className="w-full py-2.5 rounded-xl bg-red-600 text-white font-extrabold">
          Submit Neutral Report
        </button>
      </div>
    </div>
  );
}

function SuggestionModal({ target, currentUser, onClose, onSubmit }) {
  const [details, setDetails] = useState('');
  const [name, setName] = useState(currentUser?.name || '');
  return (
    <div className="absolute inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-[360px] p-4 space-y-3 text-xs shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-sm text-slate-900">Suggest Local Hub Update</h3>
          <button onClick={onClose} className="p-1 bg-slate-100 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-slate-500">Target: <strong>{target.targetTitle}</strong></p>
        <textarea required rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Enter updated phone number, new hotline, or commute tip..." className="w-full border border-slate-200 rounded-xl p-2.5" />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name (optional)" className="w-full border border-slate-200 rounded-xl px-3 py-2" />
        <button
          disabled={!details.trim()}
          onClick={() => onSubmit(details, name)}
          className="w-full py-2.5 rounded-xl bg-[#0F3D5E] disabled:opacity-40 text-white font-extrabold"
        >
          Send to Admin Queue
        </button>
      </div>
    </div>
  );
}
