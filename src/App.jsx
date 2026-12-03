import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  MapPin,
  Phone,
  MessageSquare,
  Heart,
  Shield,
  ShieldAlert,
  AlertTriangle,
  SlidersHorizontal,
  X,
  Copy,
  Check,
  ChevronUp,
  Megaphone,
  Home,
  Utensils,
  Wrench,
  ShoppingBag,
  Siren,
  Clock,
  Mail,
  Plus,
  Minus,
  Info,
  Sparkles,
  Building2,
  CheckCircle2,
  Calendar,
  ArrowUpRight,
} from 'lucide-react';

// ============================================================================
// 1. SOLO OPERATOR CONFIGURATION (EDIT THESE VALUES DIRECTLY IN GITHUB)
// ============================================================================
const CLARKHUB_CONFIG = {
  // Replace with your dedicated ClarkHub prepaid SIM (do not use your personal SIM)
  adminPhone: '+639XXXXXXXXX',
  // Replace with your dedicated ClarkHub inbox for ad submissions & takedowns
  adminEmail: 'clarkhub.pampanga@gmail.com',
  // Standard monthly ad board placement fee (PHP / 30 days)
  standardAdPrice: 100,
  // Optional Top Pin add-on (PHP / 30 days -> ₱150 total)
  topPinAddon: 50,
  // Set to false once your initial 30-day Founding Advertiser free trial ends
  foundingTrialActive: true,
  // Live dismissible banner at the top of Explore (set active: false to hide)
  communityBanner: {
    active: true,
    severity: 'info', // 'info' | 'warning' | 'urgent'
    text: 'Clark Shuttle & Dau Gate Advisory: Heavy traffic expected near Mabalacat Gate 5PM–7PM. Plan your shift commute early.',
  },
};

// ============================================================================
// 2. LISTINGS DATA (AUTO-EXPIRES ON DAY 31 VIA `expiresAt`)
//    - To add a new paid ad: duplicate a block below and set `expiresAt` to +30 days.
//    - Expired ads (where `expiresAt` is in the past) are automatically hidden!
// ============================================================================
const LISTINGS = [
  // --- RENTALS ---
  {
    id: 'rent-mt-dorm',
    category: 'Rentals',
    title: 'MT Dorm — Smart Aircon Bedspace',
    area: 'Mabiga',
    landmark: '7 mins to Clark Mabalacat Gate • Near McDo Mabiga',
    price: 4000,
    priceLabel: '₱4,000 – ₱4,500/mo',
    isTopPin: true,
    createdAt: '2026-11-28',
    expiresAt: '2027-02-15',
    advertiserName: 'MT Dorm Management',
    phone: '+639175551289',
    contactPref: 'Call & SMS',
    contactHours: '7AM–10PM (Graveyard SMS Friendly)',
    description:
      'Clean 3-storey smart aircon dormitory designed for Clark BPO graveyard & morning shift workers and students. 6 bedspaces per room with privacy curtains, personal locker, universal outlet, biometric gate, and 24/7 CCTV.',
    rental: {
      propertyType: 'Bedspace / Dorm',
      hasTieredBunks: true,
      upperPrice: 4000,
      lowerPrice: 4500,
      upperSlots: 3,
      lowerSlots: 2,
      billsSetup: 'All-In / Free Bills',
      billsNote: 'Water, Electric & Fiber WiFi included',
      moveInTerms: '1 Mo Adv + 1 Mo Dep',
      advanceMonths: 1,
      depositMonths: 1,
      extraDeposit: 0,
      extraDepositLabel: '',
      amenities: ['24/7 No Curfew', 'Aircon', 'Fiber WiFi', 'CCTV', 'Individual Locker'],
      nearby: ['Clark Mabalacat Gate (7m)', 'SpinFresh Laundry (2m)', '7-Eleven Mabiga (3m)'],
    },
  },
  {
    id: 'rent-studio-dau',
    category: 'Rentals',
    title: 'Cozy Studio Type Unit w/ Own CR',
    area: 'Mabalacat / Dau Gate',
    landmark: '5 mins to Clark Mabalacat Gate • Lakandula St., Dau',
    price: 5000,
    priceLabel: '₱5,000/mo',
    isTopPin: false,
    createdAt: '2026-11-25',
    expiresAt: '2027-02-10',
    advertiserName: 'Aling Rosa Apartments',
    phone: '+639184442264',
    contactPref: 'SMS Only',
    contactHours: '8AM–8PM Daily',
    description:
      'Private studio unit with own tiled CR, kitchen sink, and secure motorcycle parking inside a quiet compound suited for BPO night-shift rest.',
    rental: {
      propertyType: 'Studio Unit',
      hasTieredBunks: false,
      billsSetup: 'Own Submeter / Excl. Bills',
      billsNote: 'Own electric & water submeter',
      moveInTerms: '1 Mo Adv + 1 Mo Dep',
      advanceMonths: 1,
      depositMonths: 1,
      extraDeposit: 1500,
      extraDepositLabel: 'Electric Submeter Deposit',
      amenities: ['24/7 No Curfew', 'Own CR', 'Parking', 'Kitchen Sink'],
      nearby: ['Clark Mabalacat Gate (5m)', 'Dau Bus Terminal (4m)', 'Puregold Dau (6m)'],
    },
  },
  {
    id: 'rent-1br-balibago',
    category: 'Rentals',
    title: '1BR Concrete Apartment Unit',
    area: 'Balibago',
    landmark: '6 mins to Clark Main Gate • Near SM City Clark',
    price: 8500,
    priceLabel: '₱8,500/mo',
    isTopPin: false,
    createdAt: '2026-11-20',
    expiresAt: '2027-02-05',
    advertiserName: 'Santos Residences',
    phone: '+639193334471',
    contactPref: 'Call & SMS',
    contactHours: '9AM–7PM',
    description:
      'Spacious 1-bedroom concrete apartment with living room, laundry area, and aircon provision. Easy jeepney access going straight to Clark Main Gate and SM Clark.',
    rental: {
      propertyType: 'Apartment',
      hasTieredBunks: false,
      billsSetup: 'Own Submeter / Excl. Bills',
      billsNote: 'Direct AEC electric meter & ACWD water',
      moveInTerms: '1 Mo Adv + 1 Mo Dep',
      advanceMonths: 1,
      depositMonths: 1,
      extraDeposit: 2000,
      extraDepositLabel: 'Security / Utility Deposit',
      amenities: ['24/7 No Curfew', 'Own CR', 'Parking', 'Aircon'],
      nearby: ['SM City Clark (6m)', 'Clark Main Gate (6m)', 'Balibago Jeepney Stop (2m)'],
    },
  },
  {
    id: 'rent-friendship-room',
    category: 'Rentals',
    title: 'Budget Aircon Room near Friendship',
    area: 'Friendship Gate',
    landmark: '8 mins to Clark Friendship Gate • Near Koreatown',
    price: 5800,
    priceLabel: '₱5,800/mo',
    isTopPin: false,
    createdAt: '2026-11-29',
    expiresAt: '2027-02-20',
    advertiserName: 'Kuya Dennis Rooms',
    phone: '+639278889932',
    contactPref: 'SMS Only',
    contactHours: '10AM–9PM',
    description:
      'Clean solo or couple aircon room with free Fiber WiFi and water. Quiet street walking distance to Friendship Highway jeepneys and convenience stores.',
    rental: {
      propertyType: 'Solo Room',
      hasTieredBunks: false,
      billsSetup: 'All-In / Free Bills',
      billsNote: 'All-in Fiber WiFi & water (electric submetered)',
      moveInTerms: 'No Security Deposit',
      advanceMonths: 1,
      depositMonths: 0,
      extraDeposit: 0,
      extraDepositLabel: '',
      amenities: ['24/7 No Curfew', 'Aircon', 'Fiber WiFi'],
      nearby: ['Clark Friendship Gate (8m)', 'Koreatown Strip (3m)'],
    },
  },

  // --- EXPIRED SAMPLE LISTING (AUTOMATICALLY HIDDEN BY EXPIRY FILTER) ---
  {
    id: 'rent-expired-demo',
    category: 'Rentals',
    title: 'Sample Expired Bedspace (Auto-Hidden on Day 31)',
    area: 'Mabiga',
    landmark: 'Demo expired ad — will not render in Explore',
    price: 3200,
    priceLabel: '₱3,200/mo',
    isTopPin: false,
    createdAt: '2026-09-01',
    expiresAt: '2026-10-01', // In the past -> filtered out automatically
    advertiserName: 'Expired Demo Ad',
    phone: '+639170000000',
    contactPref: 'SMS Only',
    contactHours: '8AM–5PM',
    description: 'This sample listing demonstrates automatic Day-31 expiry filtering.',
    rental: {
      propertyType: 'Bedspace / Dorm',
      hasTieredBunks: false,
      billsSetup: 'All-In / Free Bills',
      moveInTerms: 'No Security Deposit',
      advanceMonths: 1,
      depositMonths: 0,
      extraDeposit: 0,
      amenities: ['24/7 No Curfew'],
      nearby: ['Mabiga'],
    },
  },

  // --- FOOD & MENUS ---
  {
    id: 'food-ate-mel',
    category: 'Food & Menus',
    title: "Ate Mel's Lutong Bahay & Graveyard Silog",
    area: 'Mabiga',
    landmark: 'Mabiga & Dau Dorms • 6PM–6AM Shift Delivery',
    price: 95,
    priceLabel: 'Starts at ₱95',
    isTopPin: true,
    createdAt: '2026-11-30',
    expiresAt: '2027-02-18',
    advertiserName: 'Ate Mel Kitchen',
    phone: '+639261112245',
    contactPref: 'SMS Only',
    contactHours: 'Graveyard Friendly 6PM–6AM',
    description:
      'Freshly cooked hot silog and lutong bahay ulam made for Clark BPO night shift & morning-out workers. Free nearby delivery around Mabiga dorms (min ₱150) or Maxim/Grab ready.',
    food: {
      hours: '6:00 PM – 6:00 AM Daily',
      deliveryOptions: ['24/7 / Graveyard Friendly', 'Maxim/Grab Ready', 'Free Nearby Delivery'],
      menu: [
        { id: 'mel-1', name: 'Tapsilog (Beef Tapa + Garlic Rice + Egg)', price: 110 },
        { id: 'mel-2', name: 'Pork Sisig Meal w/ Rice & Egg', price: 125 },
        { id: 'mel-3', name: 'Longsilog Pampanga Special', price: 95 },
        { id: 'mel-4', name: 'Extra Garlic / Plain Rice', price: 20 },
        { id: 'mel-5', name: 'Bottled Water (500ml)', price: 20 },
      ],
    },
  },
  {
    id: 'food-night-bento',
    category: 'Food & Menus',
    title: 'Clark Night Shift Bento & Wings',
    area: 'Balibago',
    landmark: 'Balibago & Clark Main Gate • 5PM–5AM',
    price: 75,
    priceLabel: 'Starts at ₱75',
    isTopPin: false,
    createdAt: '2026-11-27',
    expiresAt: '2027-02-12',
    advertiserName: 'NightShift Kitchenette',
    phone: '+639159998819',
    contactPref: 'Call & SMS',
    contactHours: '5PM–5AM Daily',
    description:
      'Crispy flavored chicken wings, hearty Japanese-style bento boxes, and cold brew coffee packed hot for Clark office shifts and Balibago dorm deliveries.',
    food: {
      hours: '5:00 PM – 5:00 AM Daily',
      deliveryOptions: ['24/7 / Graveyard Friendly', 'Maxim/Grab Ready'],
      menu: [
        { id: 'ben-1', name: '6pc Garlic Parm Wings w/ Rice', price: 165 },
        { id: 'ben-2', name: 'Beef Teriyaki Bento Box', price: 155 },
        { id: 'ben-3', name: 'Iced Coffee (16oz BPO Booster)', price: 75 },
      ],
    },
  },

  // --- SERVICES ---
  {
    id: 'srv-spinfresh',
    category: 'Services',
    title: 'SpinFresh Laundry Shop — Free Dorm Pickup',
    area: 'Mabiga',
    landmark: 'Mabiga Highway • Serves Mabiga & Dau Dorms',
    price: 160,
    priceLabel: '₱160 / 7kg load',
    isTopPin: true,
    createdAt: '2026-11-26',
    expiresAt: '2027-02-14',
    advertiserName: 'SpinFresh Laundry Mabiga',
    phone: '+639172223358',
    contactPref: 'Call & SMS',
    contactHours: '7AM–8PM Daily',
    description:
      'Complete wash, dry, and neatly folded service with detergent and fabcon included. Free pickup and delivery for Mabiga & Dau dorms and apartments.',
    service: {
      serviceType: 'Laundry Shop',
      turnaround: 'Same-Day (6 hrs) / Next-Day',
      options: ['Pickup & Delivery', 'Same-Day / Express'],
      rateNote: '₱160 per 7kg Wash-Dry-Fold • Same-Day turnaround available',
    },
  },
  {
    id: 'srv-clarkpure',
    category: 'Services',
    title: 'ClarkPure Water Refilling Station',
    area: 'Mabalacat / Dau Gate',
    landmark: 'Dau & Mabiga • Free Doorstep Delivery',
    price: 30,
    priceLabel: '₱30 / gallon',
    isTopPin: false,
    createdAt: '2026-11-24',
    expiresAt: '2027-02-08',
    advertiserName: 'ClarkPure Water Station',
    phone: '+639287776621',
    contactPref: 'Call & SMS',
    contactHours: '7AM–7PM Daily',
    description:
      'Purified and alkaline drinking water delivered straight to your dorm door or apartment gate. Fast delivery around Dau and Mabiga.',
    service: {
      serviceType: 'Water Refilling',
      turnaround: '30–60 mins delivery',
      options: ['Pickup & Delivery', 'Same-Day / Express'],
      rateNote: '₱30 per 5-gal container (Free delivery for 2+ gallons)',
    },
  },
  {
    id: 'srv-kuya-jun',
    category: 'Services',
    title: 'Kuya Jun Aircon Cleaning & Motor Rescue',
    area: 'Balibago',
    landmark: 'Home Service • Balibago, Dau, Mabiga & Clark Perimeter',
    price: 500,
    priceLabel: '₱500 Window AC Cleaning',
    isTopPin: false,
    createdAt: '2026-11-22',
    expiresAt: '2027-02-04',
    advertiserName: 'Kuya Jun Tech Services',
    phone: '+639065554490',
    contactPref: 'Call & SMS',
    contactHours: '8AM–7PM (Roadside Motor Rescue until 10PM)',
    description:
      'Thorough window and split-type aircon pressure cleaning, checkups, plus quick motorcycle flat-tire and battery rescue near Clark gates.',
    service: {
      serviceType: 'Repair & Maintenance',
      turnaround: 'Same-Day Home Service',
      options: ['Same-Day / Express'],
      rateNote: '₱500 Window AC Cleaning • ₱850 Split-Type • ₱250 Motor Rescue',
    },
  },

  // --- MARKETPLACE ---
  {
    id: 'mkt-honda-click',
    category: 'Marketplace',
    title: 'Honda Click 125i (2023 Model — Complete Papers)',
    area: 'Mabiga',
    landmark: 'SM Clark Parking Meetup Only',
    price: 62000,
    priceLabel: '₱62,000',
    isTopPin: false,
    createdAt: '2026-11-29',
    expiresAt: '2027-02-19',
    advertiserName: 'Mark R. (Direct Owner)',
    phone: '+639175551289',
    contactPref: 'Call & SMS',
    contactHours: '9AM–8PM',
    description:
      'Well-maintained daily service used for Clark Freeport commute. Complete original OR/CR, open deed of sale, fresh tires, smooth engine. Inspect personally at SM Clark.',
    marketplace: {
      condition: 'Good - Used',
      fulfillment: ['SM Clark Meetup'],
    },
  },
  {
    id: 'mkt-inverter-ac',
    category: 'Marketplace',
    title: 'Inverter Window Aircon 0.75HP (Like New)',
    area: 'Balibago',
    landmark: 'Pickup in Balibago or Maxim Delivery',
    price: 11500,
    priceLabel: '₱11,500',
    isTopPin: false,
    createdAt: '2026-11-27',
    expiresAt: '2027-02-11',
    advertiserName: 'Jayson P.',
    phone: '+639179990043',
    contactPref: 'SMS Only',
    contactHours: '12NN–9PM',
    description:
      'Energy-saving 0.75HP inverter window aircon with remote control. Used less than 8 months, recently cleaned, super cold. RFS: Transferring to an aircon dorm.',
    marketplace: {
      condition: 'Like New',
      fulfillment: ['SM Clark Meetup', 'Maxim/Grab Ready'],
    },
  },
  {
    id: 'mkt-jabra-headset',
    category: 'Marketplace',
    title: 'Jabra BPO Noise-Canceling USB Headset',
    area: 'Clark Main Gate',
    landmark: 'SM Clark Meetup or Maxim Ready',
    price: 1800,
    priceLabel: '₱1,800',
    isTopPin: false,
    createdAt: '2026-12-01',
    expiresAt: '2027-02-22',
    advertiserName: 'Carla BPO Gear',
    phone: '+639954443377',
    contactPref: 'SMS Only',
    contactHours: 'Graveyard Friendly 7PM–7AM',
    description:
      'Clear noise-canceling boom mic ideal for WFH/hybrid Clark BPO voice accounts. USB plug-and-play, clean ear cushions, test before paying.',
    marketplace: {
      condition: 'Like New',
      fulfillment: ['SM Clark Meetup', 'Maxim/Grab Ready'],
    },
  },
];

// ============================================================================
// 3. LOCAL HUB EMERGENCY & RESIDENT DIRECTORY (10 REALISTIC ENTRIES)
// ============================================================================
const LOCAL_HUB_ENTRIES = [
  {
    id: 'hl-911',
    title: 'National Emergency Hotline 911',
    type: 'Police',
    areas: ['Nationwide', 'Clark Freeport', 'Mabalacat / Dau', 'Angeles City'],
    isEmergency: true,
    phones: [{ label: 'National Emergency 911 (24/7)', number: '911' }],
    details: [
      { label: 'Coverage', value: 'Police, Fire & Medical Emergency Dispatch Nationwide' },
      { label: 'Quick Tip', value: 'State your exact landmark (e.g., Clark Main Gate, Mabiga Highway) immediately.' },
    ],
  },
  {
    id: 'hl-cdc',
    title: 'CDC Public Safety, Fire & Rescue',
    type: 'Ambulance & Rescue',
    areas: ['Clark Freeport'],
    isEmergency: true,
    phones: [
      { label: 'CDC 24/7 Emergency Hotline', number: '+63455999000' },
      { label: 'CDC Fire & Rescue Direct', number: '+63455992199' },
    ],
    details: [
      { label: 'Base', value: 'Bldg. 2127 C.P. Garcia St., Clark Freeport Zone' },
      { label: 'Hours', value: '24/7 Rapid Response inside Clark Freeport' },
    ],
  },
  {
    id: 'hl-pnp-mabalacat',
    title: 'Mabalacat Police & Dau Sub-Station',
    type: 'Police',
    areas: ['Mabalacat / Dau'],
    isEmergency: true,
    phones: [
      { label: 'Mabalacat City PNP Hotline', number: '+639985985461' },
      { label: 'Dau Police Sub-Station', number: '+63453312016' },
    ],
    details: [
      { label: 'Coverage', value: 'Mabiga, Dau Terminal, Camachiles, Tabun, Mabalacat Gate' },
      { label: 'Hours', value: '24/7 Police Assistance Desk' },
    ],
  },
  {
    id: 'hl-pnp-angeles4',
    title: 'Angeles Police Station 4 (Balibago)',
    type: 'Police',
    areas: ['Angeles City'],
    isEmergency: true,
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
    title: 'MCDRRMO Rescue Ambulance (Mabalacat)',
    type: 'Ambulance & Rescue',
    areas: ['Mabalacat / Dau'],
    isEmergency: true,
    phones: [
      { label: 'MCDRRMO 24/7 Rescue Mobile', number: '+639190664321' },
      { label: 'MCDRRMO Command Landline', number: '+63456241122' },
    ],
    details: [
      { label: 'Services', value: 'Emergency Ambulance, Road Incident & Flood Rescue' },
      { label: 'Coverage', value: 'All Mabalacat City barangays including Mabiga & Dau' },
    ],
  },
  {
    id: 'hl-acdrrmo',
    title: 'Angeles City Command Center & Rescue',
    type: 'Ambulance & Rescue',
    areas: ['Angeles City'],
    isEmergency: true,
    phones: [
      { label: 'ACDRRMO 24/7 Hotline', number: '+639178519581' },
      { label: 'Angeles Command Landline', number: '+63453227796' },
    ],
    details: [
      { label: 'Services', value: '24/7 Emergency Medical Dispatch & Disaster Response' },
      { label: 'Coverage', value: 'Balibago, Friendship, Cutcut & Angeles City proper' },
    ],
  },
  {
    id: 'hl-bfp',
    title: 'BFP Mabalacat & Angeles Fire Stations',
    type: 'Fire Station',
    areas: ['Mabalacat / Dau', 'Angeles City'],
    isEmergency: true,
    phones: [
      { label: 'BFP Mabalacat Fire', number: '+63453318529' },
      { label: 'BFP Angeles City Fire', number: '+63453222333' },
    ],
    details: [
      { label: 'Quick Tip', value: 'Give the nearest street corner or highway landmark for faster fire truck entry.' },
    ],
  },
  {
    id: 'hl-hospitals',
    title: 'The Medical City Clark & Ospital Ning Angeles',
    type: 'Hospitals & ER',
    areas: ['Clark Freeport', 'Angeles City'],
    isEmergency: true,
    phones: [
      { label: 'The Medical City Clark (24/7 ER)', number: '+63453008888' },
      { label: 'Ospital Ning Angeles (ONA)', number: '+63458888688' },
    ],
    details: [
      { label: 'TMC Clark', value: '100 Gatwick Gateway, Clark Global City (Private / HMO)' },
      { label: 'ONA', value: 'Brgy. Pampang, Angeles City (Public City Hospital)' },
    ],
  },
  {
    id: 'hl-utilities',
    title: 'Utilities: AEC, PELCO II, PrimeWater & ACWD',
    type: 'Utilities',
    areas: ['Mabalacat / Dau', 'Angeles City'],
    isEmergency: false,
    phones: [
      { label: 'Angeles Electric (AEC) Outage', number: '+63458882321' },
      { label: 'PELCO II (Mabalacat / Dau)', number: '+63459002471' },
      { label: 'PrimeWater Mabalacat', number: '+639178054123' },
      { label: 'Angeles City Water (ACWD)', number: '+63458881421' },
    ],
    details: [
      { label: 'Tip', value: 'Keep your electric/water meter number handy when reporting brownouts or low pressure.' },
    ],
  },
  {
    id: 'hl-commute',
    title: 'Clark Gate Commute & Shuttle Guide',
    type: 'Commute Tips',
    areas: ['Clark Freeport', 'Mabalacat / Dau', 'Angeles City'],
    isEmergency: false,
    phones: [],
    details: [
      { label: 'Clark Loop Bus (24/7)', value: 'SM City Clark ↔ Berthaphil ↔ Clark Global City ↔ Airport (Beep/Cash ₱20–₱35).' },
      { label: 'Mabiga / Dau to Mabalacat Gate', value: 'Jeepney or tricycle to Dau/Mabalacat Gate (₱13–₱25), then Clark Loop or company shuttle.' },
      { label: 'Friendship Gate Route', value: 'Checkpoint / Holy Angel jeepney passes Koreatown & Friendship Gate (₱13–₱15).' },
      { label: 'Graveyard Shift Tip', value: 'Maxim and Grab operate 24/7 across Mabiga, Dau, Balibago & Main Gate.' },
    ],
  },
];

// ============================================================================
// UTILITY HELPERS
// ============================================================================
const SAVED_STORAGE_KEY = 'clarkhub_v8_saved_ids';

function formatPHP(amount) {
  return `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function formatDateReadable(isoDate) {
  if (!isoDate) return '—';
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function maskPhone(phone) {
  if (!phone) return '09XX-***-****';
  const digits = phone.replace(/[^\d]/g, '');
  const local = digits.startsWith('63') ? `0${digits.slice(2)}` : digits;
  if (local.length < 10) return '09XX-***-****';
  return `${local.slice(0, 4)}-***-**${local.slice(-2)}`;
}

function isListingActive(expiresAt) {
  if (!expiresAt) return false;
  // End of expiry day so ads remain live through their expiry date
  const expDate = new Date(`${expiresAt}T23:59:59`);
  return expDate >= new Date();
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================
export default function App() {
  // Navigation & Scroll State
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'saved' | 'advertise' | 'localhub'
  const [showBackToTop, setShowBackToTop] = useState(false);
  const scrollContainerRef = useRef(null);

  // Saved Bookmarks (Strictly localStorage — zero account required)
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : ['rent-mt-dorm', 'food-ate-mel'];
    } catch {
      return ['rent-mt-dorm', 'food-ate-mel'];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore private-mode storage failures cleanly
    }
  }, [savedIds]);

  // Community Broadcast Banner visibility
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Explore Filters & Sorting
  const [activeCategory, setActiveCategory] = useState('Rentals');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [sortBy, setSortBy] = useState('Top Pinned First');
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

  // Local Hub Filters
  const [hlSearch, setHlSearch] = useState('');
  const [hlArea, setHlArea] = useState('All Areas');
  const [hlType, setHlType] = useState('All');

  // Modals & Sheets (all strictly contained inside phone frame via absolute inset-0)
  const [selectedListing, setSelectedListing] = useState(null);
  const [contactSheetData, setContactSheetData] = useState(null); // { listing, initialCartText }
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showSuggestHotlineModal, setShowSuggestHotlineModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const triggerToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2800);
  };

  const copyText = (text, feedback = 'Copied to clipboard!') => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    triggerToast(feedback);
  };

  const toggleSaved = (id) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      triggerToast(exists ? 'Removed from Saved' : 'Saved on this device!');
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  const handleScroll = (e) => {
    setShowBackToTop(e.currentTarget.scrollTop > 240);
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Active (non-expired) listings only — automatic Day-31 auto-hide
  const activeListings = useMemo(
    () => LISTINGS.filter((item) => isListingActive(item.expiresAt)),
    []
  );

  // Active filter count badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.maxBudget) count += 1;
    if (filters.propertyType) count += 1;
    if (filters.billsSetup) count += 1;
    if (filters.moveInTerms) count += 1;
    if (filters.amenities.length > 0) count += filters.amenities.length;
    if (filters.deliveryOption) count += 1;
    if (filters.serviceType) count += 1;
    if (filters.serviceOption) count += 1;
    if (filters.condition) count += 1;
    if (filters.fulfillment) count += 1;
    return count;
  }, [filters]);

  const resetAllFilters = () => {
    setFilters({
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
    setSelectedArea('All Areas');
    setSearchQuery('');
  };

  const filteredListings = useMemo(() => {
    return activeListings
      .filter((item) => item.category === activeCategory)
      .filter((item) => selectedArea === 'All Areas' || item.area === selectedArea)
      .filter((item) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.area.toLowerCase().includes(q) ||
          item.landmark.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      })
      .filter((item) => {
        if (filters.maxBudget && item.price > Number(filters.maxBudget)) return false;

        if (activeCategory === 'Rentals' && item.rental) {
          if (filters.propertyType && item.rental.propertyType !== filters.propertyType) return false;
          if (filters.billsSetup && item.rental.billsSetup !== filters.billsSetup) return false;
          if (filters.moveInTerms && item.rental.moveInTerms !== filters.moveInTerms) return false;
          if (
            filters.amenities.length > 0 &&
            !filters.amenities.every((am) => item.rental.amenities.includes(am))
          ) {
            return false;
          }
        }

        if (activeCategory === 'Food & Menus' && item.food) {
          if (filters.deliveryOption && !item.food.deliveryOptions.includes(filters.deliveryOption)) {
            return false;
          }
        }

        if (activeCategory === 'Services' && item.service) {
          if (filters.serviceType && item.service.serviceType !== filters.serviceType) return false;
          if (filters.serviceOption && !item.service.options.includes(filters.serviceOption)) {
            return false;
          }
        }

        if (activeCategory === 'Marketplace' && item.marketplace) {
          if (filters.condition && item.marketplace.condition !== filters.condition) return false;
          if (filters.fulfillment && !item.marketplace.fulfillment.includes(filters.fulfillment)) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'Top Pinned First') {
          if (a.isTopPin && !b.isTopPin) return -1;
          if (!a.isTopPin && b.isTopPin) return 1;
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        if (sortBy === 'Lowest Price') return a.price - b.price;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [activeListings, activeCategory, selectedArea, searchQuery, filters, sortBy]);

  const savedListings = useMemo(
    () => activeListings.filter((item) => savedIds.includes(item.id)),
    [activeListings, savedIds]
  );

  const filteredHotlines = useMemo(() => {
    return LOCAL_HUB_ENTRIES.filter((entry) => hlArea === 'All Areas' || entry.areas.includes(hlArea))
      .filter((entry) => hlType === 'All' || entry.type === hlType)
      .filter((entry) => {
        if (!hlSearch.trim()) return true;
        const q = hlSearch.toLowerCase();
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.type.toLowerCase().includes(q) ||
          entry.areas.some((a) => a.toLowerCase().includes(q)) ||
          entry.details.some((d) => d.value.toLowerCase().includes(q))
        );
      });
  }, [hlArea, hlType, hlSearch]);

  // ============================================================================
  // RENDER FIXED MOBILE SHELL
  // ============================================================================
  return (
    <div className="min-h-screen w-full bg-slate-200/80 md:py-4 flex items-center justify-center font-sans antialiased text-slate-800">
      {/* LOCKED MOBILE VIEWPORT CONTAINER */}
      <div className="w-full max-w-[430px] h-[100dvh] md:h-[850px] md:max-h-[92vh] bg-slate-50 md:rounded-[32px] md:shadow-2xl md:border-[6px] md:border-slate-800/90 flex flex-col overflow-hidden relative">

        {/* ==================== FIXED TOP HEADER ==================== */}
        <header className="shrink-0 bg-[#0F3D5E] text-white px-4 py-3 flex items-center justify-between border-b border-[#0a2d46] z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white font-black text-base flex items-center justify-center shadow-sm shrink-0">
              CH
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-extrabold text-base leading-tight tracking-tight">ClarkHub</h1>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/15 text-emerald-300">
                  NO LOGIN
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-tight truncate">
                Clark • Mabalacat • Angeles
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowPrivacyModal(true)}
            className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 transition text-[11px] font-bold text-white"
          >
            <Shield className="w-3.5 h-3.5 text-emerald-300" />
            Privacy &amp; Rules
          </button>
        </header>

        {/* ==================== SCROLLABLE MIDDLE CONTENT ==================== */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-50 relative"
        >
          {/* TAB 1: EXPLORE FEED */}
          {activeTab === 'explore' && (
            <div className="pb-20">
              {/* Optional Dismissible Community Broadcast Banner */}
              {CLARKHUB_CONFIG.communityBanner.active && !bannerDismissed && (
                <div
                  className={`mx-3 mt-3 p-3 rounded-xl flex items-start gap-2.5 text-xs border shadow-sm ${
                    CLARKHUB_CONFIG.communityBanner.severity === 'urgent'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : CLARKHUB_CONFIG.communityBanner.severity === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-sky-50 border-sky-200 text-sky-900'
                  }`}
                >
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="flex-1 leading-snug font-medium">
                    {CLARKHUB_CONFIG.communityBanner.text}
                  </p>
                  <button
                    onClick={() => setBannerDismissed(true)}
                    className="p-0.5 opacity-60 hover:opacity-100"
                    aria-label="Dismiss advisory"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* 4 Category Tabs */}
              <div className="px-3 pt-3 pb-2 flex gap-2 overflow-x-auto">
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
                        setFilters((prev) => ({
                          ...prev,
                          propertyType: '',
                          billsSetup: '',
                          moveInTerms: '',
                          amenities: [],
                          deliveryOption: '',
                          serviceType: '',
                          serviceOption: '',
                          condition: '',
                          fulfillment: '',
                        }));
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
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Area Dropdown | Sort Dropdown | Filters Button */}
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedArea}
                    onChange={(e) => setSelectedArea(e.target.value)}
                    className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none"
                  >
                    {[
                      'All Areas',
                      'Clark Main Gate',
                      'Mabalacat / Dau Gate',
                      'Friendship Gate',
                      'Mabiga',
                      'Balibago',
                    ].map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none"
                  >
                    <option value="Top Pinned First">Top Pinned First</option>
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
                      <span className="bg-emerald-500 text-white text-[10px] px-1.5 rounded-full">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Removable Active Filter Pills */}
                {(activeFilterCount > 0 || selectedArea !== 'All Areas') && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {selectedArea !== 'All Areas' && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {selectedArea}
                        <button onClick={() => setSelectedArea('All Areas')}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.maxBudget && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        Max {formatPHP(filters.maxBudget)}
                        <button onClick={() => setFilters((f) => ({ ...f, maxBudget: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.propertyType && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.propertyType}
                        <button onClick={() => setFilters((f) => ({ ...f, propertyType: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.billsSetup && (
                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.billsSetup}
                        <button onClick={() => setFilters((f) => ({ ...f, billsSetup: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.moveInTerms && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.moveInTerms}
                        <button onClick={() => setFilters((f) => ({ ...f, moveInTerms: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.amenities.map((am) => (
                      <span
                        key={am}
                        className="inline-flex items-center gap-1 bg-sky-100 text-sky-800 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      >
                        {am}
                        <button
                          onClick={() =>
                            setFilters((f) => ({
                              ...f,
                              amenities: f.amenities.filter((x) => x !== am),
                            }))
                          }
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {filters.deliveryOption && (
                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.deliveryOption}
                        <button onClick={() => setFilters((f) => ({ ...f, deliveryOption: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.serviceType && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.serviceType}
                        <button onClick={() => setFilters((f) => ({ ...f, serviceType: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.serviceOption && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.serviceOption}
                        <button onClick={() => setFilters((f) => ({ ...f, serviceOption: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.condition && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.condition}
                        <button onClick={() => setFilters((f) => ({ ...f, condition: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {filters.fulfillment && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {filters.fulfillment}
                        <button onClick={() => setFilters((f) => ({ ...f, fulfillment: '' }))}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    <button
                      onClick={resetAllFilters}
                      className="text-[10px] font-bold text-[#0F3D5E] underline ml-1"
                    >
                      Reset All
                    </button>
                  </div>
                )}
              </div>

              {/* Feed Listing Cards (Zero raw phone numbers exposed!) */}
              <div className="px-3 space-y-3 mt-1">
                {filteredListings.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                    <Search className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <h3 className="font-bold text-slate-700 text-sm">
                      No active {activeCategory.toLowerCase()} match
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Try selecting All Areas or clearing your filters.
                    </p>
                    <button
                      onClick={resetAllFilters}
                      className="mt-3 px-4 py-2 bg-[#0F3D5E] text-white text-xs font-bold rounded-xl"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  filteredListings.map((item) => {
                    const isSaved = savedIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedListing(item)}
                        className={`bg-white rounded-2xl border p-3.5 shadow-sm hover:shadow-md transition cursor-pointer ${
                          item.isTopPin
                            ? 'border-amber-300 ring-1 ring-amber-200/70'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {item.isTopPin && (
                              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                                <Sparkles className="w-3 h-3" /> Top Pin
                              </span>
                            )}
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Available
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                              {item.area}
                            </span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSaved(item.id);
                            }}
                            className="p-1.5 rounded-full hover:bg-slate-100"
                            aria-label="Toggle bookmark"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                isSaved ? 'fill-red-500 text-red-500' : 'text-slate-400'
                              }`}
                            />
                          </button>
                        </div>

                        <h3 className="font-bold text-slate-900 text-sm leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0F3D5E] shrink-0" />
                          <span className="truncate">{item.landmark}</span>
                        </p>

                        <div className="mt-2.5 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-base font-extrabold text-[#0F3D5E]">
                              {item.priceLabel}
                            </div>
                            {item.rental && (
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                    item.rental.billsSetup.includes('All-In')
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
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
                                {item.food.hours}
                              </div>
                            )}
                            {item.service && (
                              <div className="text-[10px] font-semibold text-slate-600 mt-1">
                                {item.service.serviceType} • {item.service.turnaround}
                              </div>
                            )}
                            {item.marketplace && (
                              <div className="text-[10px] font-semibold text-slate-600 mt-1">
                                {item.marketplace.condition} • {item.marketplace.fulfillment.join(' / ')}
                              </div>
                            )}
                          </div>

                          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-[#0F3D5E] bg-slate-100 px-2.5 py-1.5 rounded-lg">
                            View <ArrowUpRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Subtle Local Ad Board Footer CTA */}
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-3.5 text-center space-y-1.5">
                  <p className="text-xs font-bold text-slate-700">
                    Have a dorm, food menu, service, or item in Clark &amp; Pampanga?
                  </p>
                  <button
                    onClick={() => setActiveTab('advertise')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shadow-sm"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    Advertise Here ({formatPHP(CLARKHUB_CONFIG.standardAdPrice)}/30 Days)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SAVED BOOKMARKS (STRICTLY LOCALSTORAGE) */}
          {activeTab === 'saved' && (
            <div className="p-4 pb-20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-extrabold text-slate-900 text-base">Saved Ads</h2>
                  <p className="text-xs text-slate-500">
                    Stored only on your phone — zero login required.
                  </p>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full">
                  {savedListings.length} Saved
                </span>
              </div>

              {savedListings.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                  <Heart className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">No saved listings yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Tap the heart icon on any rental, food menu, service, or item to save it here.
                  </p>
                  <button
                    onClick={() => setActiveTab('explore')}
                    className="mt-3 px-4 py-2 bg-[#0F3D5E] text-white text-xs font-bold rounded-xl"
                  >
                    Browse Explore
                  </button>
                </div>
              ) : (
                savedListings.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedListing(item)}
                    className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          {item.category}
                        </span>
                        {item.isTopPin && (
                          <span className="text-[10px] font-extrabold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                            Top Pin
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 truncate mt-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {item.area} • {item.priceLabel}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSaved(item.id);
                      }}
                      className="p-2 rounded-full bg-red-50 text-red-500 shrink-0"
                      aria-label="Remove saved item"
                    >
                      <Heart className="w-4 h-4 fill-red-500" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: ADVERTISE (₱100/MO AD BOARD + FOUNDING TRIAL + SUBMISSION BUILDER) */}
          {activeTab === 'advertise' && (
            <AdvertiseTab
              config={CLARKHUB_CONFIG}
              onOpenRules={() => setShowPrivacyModal(true)}
              onCopy={copyText}
            />
          )}

          {/* TAB 4: DEDICATED LOCAL HUB (EMERGENCY & RESIDENT DIRECTORY) */}
          {activeTab === 'localhub' && (
            <div className="p-3 pb-20 space-y-3">
              {/* Pinned National Emergency 911 Banner */}
              <div className="bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl p-4 shadow-md">
                <div className="inline-flex items-center gap-1 bg-white/20 text-[10px] font-extrabold px-2 py-0.5 rounded-full mb-1">
                  <AlertTriangle className="w-3 h-3" /> EMERGENCY 24/7
                </div>
                <h2 className="font-black text-lg leading-tight">National Emergency 911</h2>
                <p className="text-[11px] text-red-100 mt-0.5">
                  Community resident directory. In immediate danger, dial 911 directly.
                </p>
                <div className="mt-3 flex gap-2">
                  <a
                    href="tel:911"
                    className="flex-1 bg-white text-red-700 font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                  >
                    <Phone className="w-4 h-4" /> Call 911 Now
                  </a>
                  <button
                    onClick={() => copyText('911', 'Copied 911!')}
                    className="px-3.5 bg-red-800/80 hover:bg-red-800 text-white font-bold text-xs rounded-xl flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
              </div>

              {/* Header + Suggest Missing Info */}
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-slate-900">
                  Clark &amp; Pampanga Hotlines
                </h3>
                <button
                  onClick={() => setShowSuggestHotlineModal(true)}
                  className="text-[11px] font-bold text-[#0F3D5E] bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" /> Suggest / Report Outdated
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
                <div className="flex gap-1.5 overflow-x-auto">
                  {['All Areas', 'Clark Freeport', 'Mabalacat / Dau', 'Angeles City', 'Nationwide'].map(
                    (area) => (
                      <button
                        key={area}
                        onClick={() => setHlArea(area)}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          hlArea === area
                            ? 'bg-[#0F3D5E] text-white'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        {area}
                      </button>
                    )
                  )}
                </div>
                <div className="flex gap-1.5 overflow-x-auto">
                  {[
                    'All',
                    'Police',
                    'Ambulance & Rescue',
                    'Hospitals & ER',
                    'Fire Station',
                    'Utilities',
                    'Commute Tips',
                  ].map((type) => (
                    <button
                      key={type}
                      onClick={() => setHlType(type)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        hlType === type
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200/80 text-slate-700'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Directory Cards */}
              <div className="space-y-3">
                {filteredHotlines.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                    No matching hotlines found.
                  </div>
                ) : (
                  filteredHotlines.map((entry) => (
                    <div
                      key={entry.id}
                      className={`bg-white rounded-2xl border p-3.5 shadow-sm ${
                        entry.isEmergency ? 'border-red-200' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            entry.isEmergency
                              ? 'bg-red-50 text-red-700'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {entry.type}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium">
                          {entry.areas.join(' • ')}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900">{entry.title}</h4>

                      {entry.phones.length > 0 && (
                        <div className="mt-2.5 space-y-1.5">
                          {entry.phones.map((p, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-[10px] font-semibold text-slate-500 truncate">
                                  {p.label}
                                </div>
                                <div className="text-xs font-extrabold text-slate-900">
                                  {p.number}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => copyText(p.number, `Copied ${p.number}`)}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600"
                                  aria-label={`Copy ${p.number}`}
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href={`tel:${p.number}`}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-white flex items-center gap-1 ${
                                    entry.isEmergency ? 'bg-red-600' : 'bg-[#0F3D5E]'
                                  }`}
                                >
                                  <Phone className="w-3 h-3" /> Call
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {entry.details.length > 0 && (
                        <div className="mt-2.5 space-y-1 bg-slate-50/80 rounded-xl p-2.5 text-xs">
                          {entry.details.map((d, idx) => (
                            <div key={idx} className="leading-snug">
                              <span className="font-bold text-slate-700">{d.label}: </span>
                              <span className="text-slate-600">{d.value}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>

        {/* FLOATING BACK TO TOP BUTTON (CONTAINED INSIDE PHONE FRAME) */}
        {showBackToTop && (
          <button
            onClick={scrollToTop}
            className="absolute bottom-20 right-4 z-30 bg-[#0F3D5E] text-white text-xs font-bold px-3 py-2 rounded-full shadow-lg flex items-center gap-1 hover:bg-[#0a2c44] transition"
          >
            <ChevronUp className="w-4 h-4" /> Top
          </button>
        )}

        {/* ==================== FIXED 4-TAB BOTTOM NAVIGATION BAR ==================== */}
        <nav className="shrink-0 bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1 z-20">
          {[
            { id: 'explore', label: 'Explore', icon: Home },
            { id: 'saved', label: 'Saved', icon: Heart, badge: savedListings.length },
            { id: 'advertise', label: 'Advertise', icon: Megaphone, highlight: true },
            { id: 'localhub', label: 'Local Hub', icon: Siren },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  scrollToTop();
                }}
                className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition ${
                  tab.highlight
                    ? isActive
                      ? 'bg-emerald-600 text-white font-extrabold shadow-sm'
                      : 'bg-emerald-50 text-emerald-700 font-extrabold hover:bg-emerald-100'
                    : isActive
                    ? 'text-[#0F3D5E] bg-slate-100 font-extrabold'
                    : 'text-slate-500 font-semibold hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] mt-0.5 leading-none">{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="absolute top-0.5 right-3 bg-[#0F3D5E] text-white text-[9px] font-extrabold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ==================== TOAST NOTIFICATION ==================== */}
        {toastMsg && (
          <div className="absolute top-16 left-4 right-4 z-50 bg-slate-900 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="flex-1">{toastMsg}</span>
          </div>
        )}

        {/* ==================== MODALS & SHEETS (ALL CONTAINED INSIDE PHONE FRAME) ==================== */}

        {/* 1. ADAPTIVE FILTER BOTTOM SHEET */}
        {showFilterSheet && (
          <div className="absolute inset-0 z-50 bg-slate-900/55 flex flex-col justify-end">
            <div className="bg-white rounded-t-3xl max-h-[84%] flex flex-col overflow-hidden shadow-2xl">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Filter {activeCategory}</h3>
                <button onClick={() => setShowFilterSheet(false)} className="p-1 text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-4 text-xs">
                {/* Max Budget */}
                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">Max Budget (₱)</label>
                  <div className="flex gap-1.5 flex-wrap mb-2">
                    {(activeCategory === 'Rentals'
                      ? [4500, 6000, 9000]
                      : activeCategory === 'Food & Menus'
                      ? [100, 150, 250]
                      : [200, 500, 15000]
                    ).map((amt) => (
                      <button
                        key={amt}
                        onClick={() =>
                          setFilters((f) => ({
                            ...f,
                            maxBudget: f.maxBudget === String(amt) ? '' : String(amt),
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold border ${
                          filters.maxBudget === String(amt)
                            ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        Up to {formatPHP(amt)}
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

                {/* Rentals Specific */}
                {activeCategory === 'Rentals' && (
                  <>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Property Type</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['Bedspace / Dorm', 'Studio Unit', 'Solo Room', 'Apartment'].map((pt) => (
                          <button
                            key={pt}
                            onClick={() =>
                              setFilters((f) => ({
                                ...f,
                                propertyType: f.propertyType === pt ? '' : pt,
                              }))
                            }
                            className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                              filters.propertyType === pt
                                ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {pt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Bills Setup</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['All-In / Free Bills', 'Own Submeter / Excl. Bills'].map((b) => (
                          <button
                            key={b}
                            onClick={() =>
                              setFilters((f) => ({ ...f, billsSetup: f.billsSetup === b ? '' : b }))
                            }
                            className={`py-2 px-2 rounded-xl font-bold border text-[11px] ${
                              filters.billsSetup === b
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Move-In Terms</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['No Security Deposit', '1 Mo Adv + 1 Mo Dep'].map((mt) => (
                          <button
                            key={mt}
                            onClick={() =>
                              setFilters((f) => ({
                                ...f,
                                moveInTerms: f.moveInTerms === mt ? '' : mt,
                              }))
                            }
                            className={`py-2 px-2 rounded-xl font-bold border text-[11px] ${
                              filters.moveInTerms === mt
                                ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {mt}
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
                                  amenities: active
                                    ? f.amenities.filter((x) => x !== am)
                                    : [...f.amenities, am],
                                }))
                              }
                              className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                                active
                                  ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                                  : 'bg-slate-50 border-slate-200'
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

                {/* Food Specific */}
                {activeCategory === 'Food & Menus' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Delivery &amp; Shift Hours
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        '24/7 / Graveyard Friendly',
                        'Maxim/Grab Ready',
                        'Free Nearby Delivery',
                      ].map((opt) => (
                        <button
                          key={opt}
                          onClick={() =>
                            setFilters((f) => ({
                              ...f,
                              deliveryOption: f.deliveryOption === opt ? '' : opt,
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                            filters.deliveryOption === opt
                              ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Services Specific */}
                {activeCategory === 'Services' && (
                  <>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Service Type</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['Laundry Shop', 'Water Refilling', 'Repair & Maintenance'].map((st) => (
                          <button
                            key={st}
                            onClick={() =>
                              setFilters((f) => ({
                                ...f,
                                serviceType: f.serviceType === st ? '' : st,
                              }))
                            }
                            className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                              filters.serviceType === st
                                ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Options</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['Pickup & Delivery', 'Same-Day / Express'].map((opt) => (
                          <button
                            key={opt}
                            onClick={() =>
                              setFilters((f) => ({
                                ...f,
                                serviceOption: f.serviceOption === opt ? '' : opt,
                              }))
                            }
                            className={`px-2.5 py-1.5 rounded-lg font-bold border text-[11px] ${
                              filters.serviceOption === opt
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Marketplace Specific */}
                {activeCategory === 'Marketplace' && (
                  <>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Condition</label>
                      <div className="flex gap-1.5">
                        {['Brand New', 'Like New', 'Good - Used'].map((cond) => (
                          <button
                            key={cond}
                            onClick={() =>
                              setFilters((f) => ({
                                ...f,
                                condition: f.condition === cond ? '' : cond,
                              }))
                            }
                            className={`flex-1 py-2 rounded-lg font-bold border text-[11px] ${
                              filters.condition === cond
                                ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {cond}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1.5">Meetup / Delivery</label>
                      <div className="flex gap-1.5">
                        {['SM Clark Meetup', 'Maxim/Grab Ready'].map((ful) => (
                          <button
                            key={ful}
                            onClick={() =>
                              setFilters((f) => ({
                                ...f,
                                fulfillment: f.fulfillment === ful ? '' : ful,
                              }))
                            }
                            className={`flex-1 py-2 rounded-lg font-bold border text-[11px] ${
                              filters.fulfillment === ful
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            {ful}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="p-3 border-t border-slate-200 flex gap-2">
                <button
                  onClick={resetAllFilters}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
                >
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
            config={CLARKHUB_CONFIG}
            isSaved={savedIds.includes(selectedListing.id)}
            onClose={() => setSelectedListing(null)}
            onToggleSaved={() => toggleSaved(selectedListing.id)}
            onOpenContact={(cartText = '') =>
              setContactSheetData({ listing: selectedListing, initialCartText: cartText })
            }
            onOpenRules={() => setShowPrivacyModal(true)}
          />
        )}

        {/* 3. DIRECT SMS / CALL CONTACT SHEET (ZERO IN-APP CHAT) */}
        {contactSheetData && (
          <DirectContactSheet
            listing={contactSheetData.listing}
            initialCartText={contactSheetData.initialCartText}
            onClose={() => setContactSheetData(null)}
            onCopy={copyText}
          />
        )}

        {/* 4. BILINGUAL PRIVACY, TAKEDOWN & AD RULES MODAL */}
        {showPrivacyModal && (
          <PrivacyAndRulesModal
            config={CLARKHUB_CONFIG}
            onClose={() => setShowPrivacyModal(false)}
          />
        )}

        {/* 5. SUGGEST MISSING HOTLINE / OUTDATED INFO MODAL */}
        {showSuggestHotlineModal && (
          <SuggestHotlineModal
            config={CLARKHUB_CONFIG}
            onClose={() => setShowSuggestHotlineModal(false)}
            onCopy={copyText}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: LISTING DETAIL MODAL
// ============================================================================
function ListingDetailModal({
  listing,
  config,
  isSaved,
  onClose,
  onToggleSaved,
  onOpenContact,
  onOpenRules,
}) {
  const [selectedDeck, setSelectedDeck] = useState('upper');
  const [cart, setCart] = useState({});
  const [deliveryLandmark, setDeliveryLandmark] = useState('');

  // Rentals Move-In Calculation
  const monthlyRate = listing.rental?.hasTieredBunks
    ? selectedDeck === 'upper'
      ? listing.rental.upperPrice
      : listing.rental.lowerPrice
    : listing.price;

  const moveInTotal = listing.rental
    ? monthlyRate * (listing.rental.advanceMonths || 0) +
      monthlyRate * (listing.rental.depositMonths || 0) +
      (listing.rental.extraDeposit || 0)
    : 0;

  // Food Cart Calculation
  const menuItems = listing.food?.menu || [];
  const cartSubtotal = menuItems.reduce((sum, m) => sum + (cart[m.id] || 0) * m.price, 0);
  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  const buildFoodOrderSms = () => {
    const lines = menuItems
      .filter((m) => cart[m.id] > 0)
      .map((m) => `${cart[m.id]}x ${m.name} (${formatPHP(cart[m.id] * m.price)})`);
    return `Hi! I saw your ad on ClarkHub (${listing.title}).\nOrder:\n${lines.join(
      '\n'
    )}\nSubtotal: ${formatPHP(cartSubtotal)}\nLandmark: ${
      deliveryLandmark.trim() || '[Insert Dorm / Clark Gate Landmark]'
    }`;
  };

  // Pre-filled 1-Tap Takedown links
  const takedownText = encodeURIComponent(
    `Hi ClarkHub, please remove this listing/number:\nListing: ${listing.title}\nReason: [Room full / Sold / Posted without permission / Scam report]`
  );

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/55 flex flex-col justify-end">
      <div className="bg-white rounded-t-3xl h-[92%] flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-xs font-extrabold text-[#0F3D5E] uppercase tracking-wide">
            {listing.category}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleSaved}
              className="p-2 rounded-full hover:bg-slate-100"
              aria-label="Save listing"
            >
              <Heart
                className={`w-4 h-4 ${isSaved ? 'fill-red-500 text-red-500' : 'text-slate-600'}`}
              />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-slate-100 text-slate-700"
              aria-label="Close detail"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Title & Freshness Badge */}
          <div>
            <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
              {listing.isTopPin && (
                <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  <Sparkles className="w-3 h-3" /> Top Pin Ad
                </span>
              )}
              <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                <Calendar className="w-3 h-3" /> Ad valid until {formatDateReadable(listing.expiresAt)}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 leading-snug">{listing.title}</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#0F3D5E] shrink-0" />
              {listing.area} • {listing.landmark}
            </p>
            <div className="mt-2 text-xl font-black text-[#0F3D5E]">{listing.priceLabel}</div>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">{listing.description}</p>

          {/* RENTALS: Tiered Bunk Selector + Specs + Move-In Breakdown */}
          {listing.rental && (
            <div className="space-y-3">
              {listing.rental.hasTieredBunks && (
                <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3">
                  <div className="text-[11px] font-extrabold text-sky-900 mb-2">
                    Select Bunk Deck (Updates Move-In Total)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedDeck('upper')}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        selectedDeck === 'upper'
                          ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                          : 'bg-white border-sky-200 text-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-bold">Upper Deck</div>
                      <div className="text-sm font-black">
                        {formatPHP(listing.rental.upperPrice)}/mo
                      </div>
                      <div className="text-[10px] opacity-80">
                        {listing.rental.upperSlots} slots open
                      </div>
                    </button>
                    <button
                      onClick={() => setSelectedDeck('lower')}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        selectedDeck === 'lower'
                          ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                          : 'bg-white border-sky-200 text-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-bold">Lower Deck</div>
                      <div className="text-sm font-black">
                        {formatPHP(listing.rental.lowerPrice)}/mo
                      </div>
                      <div className="text-[10px] opacity-80">
                        {listing.rental.lowerSlots} slots open
                      </div>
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
                  {listing.rental.billsNote && (
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      {listing.rental.billsNote}
                    </div>
                  )}
                </div>
              </div>

              {/* Estimated Move-In Cash Out */}
              <div className="bg-slate-900 text-white rounded-2xl p-3.5 text-xs space-y-1.5">
                <div className="font-extrabold text-emerald-400 text-[11px] uppercase">
                  Estimated Move-In Cash Out
                </div>
                {listing.rental.advanceMonths > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">{listing.rental.advanceMonths} Mo. Advance</span>
                    <span className="font-bold">
                      {formatPHP(monthlyRate * listing.rental.advanceMonths)}
                    </span>
                  </div>
                )}
                {listing.rental.depositMonths > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">
                      {listing.rental.depositMonths} Mo. Security Deposit
                    </span>
                    <span className="font-bold">
                      {formatPHP(monthlyRate * listing.rental.depositMonths)}
                    </span>
                  </div>
                )}
                {listing.rental.extraDeposit > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">{listing.rental.extraDepositLabel}</span>
                    <span className="font-bold">{formatPHP(listing.rental.extraDeposit)}</span>
                  </div>
                )}
                <div className="border-t border-slate-700 pt-1.5 flex justify-between text-sm font-black">
                  <span>Total Estimated Move-In</span>
                  <span className="text-amber-400">{formatPHP(moveInTotal)}</span>
                </div>
              </div>

              {/* Amenities */}
              <div>
                <div className="text-xs font-bold text-slate-800 mb-1.5">Inclusions &amp; Amenities</div>
                <div className="flex flex-wrap gap-1.5">
                  {listing.rental.amenities.map((am) => (
                    <span
                      key={am}
                      className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                    >
                      ✓ {am}
                    </span>
                  ))}
                </div>
              </div>

              {/* Nearby Essentials */}
              {listing.rental.nearby?.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-slate-800 mb-1.5">Nearby Essentials</div>
                  <div className="flex flex-wrap gap-1.5">
                    {listing.rental.nearby.map((place) => (
                      <span
                        key={place}
                        className="bg-sky-50 text-sky-800 text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                      >
                        {place}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* FOOD & MENUS: Interactive Menu Cart */}
          {listing.food && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Build Your SMS Order</h3>
                <span className="text-[11px] font-bold text-emerald-700">{listing.food.hours}</span>
              </div>
              <div className="space-y-2">
                {menuItems.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-2.5 gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">{m.name}</div>
                      <div className="text-xs font-extrabold text-[#0F3D5E]">
                        {formatPHP(m.price)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() =>
                          setCart((c) => ({ ...c, [m.id]: Math.max(0, (c[m.id] || 0) - 1) }))
                        }
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold w-4 text-center">
                        {cart[m.id] || 0}
                      </span>
                      <button
                        onClick={() => setCart((c) => ({ ...c, [m.id]: (c[m.id] || 0) + 1 }))}
                        className="w-7 h-7 rounded-lg bg-[#0F3D5E] text-white flex items-center justify-center"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <input
                type="text"
                value={deliveryLandmark}
                onChange={(e) => setDeliveryLandmark(e.target.value)}
                placeholder="Delivery Landmark (e.g., MT Dorm Mabiga, Clark Gate)..."
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          )}

          {/* SERVICES DETAILS */}
          {listing.service && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1.5 text-xs">
              <div className="font-extrabold text-slate-900">{listing.service.serviceType}</div>
              <div className="text-slate-600">
                <strong>Turnaround:</strong> {listing.service.turnaround}
              </div>
              <div className="text-slate-600">
                <strong>Rates:</strong> {listing.service.rateNote}
              </div>
            </div>
          )}

          {/* MARKETPLACE DETAILS */}
          {listing.marketplace && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1 text-xs">
              <div>
                <strong>Condition:</strong> {listing.marketplace.condition}
              </div>
              <div>
                <strong>Meetup / Delivery:</strong> {listing.marketplace.fulfillment.join(' • ')}
              </div>
            </div>
          )}

          {/* Advertiser Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs">
            <div className="font-extrabold text-slate-900">{listing.advertiserName}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span className="bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-full">
                {listing.contactPref}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> {listing.contactHours}
              </span>
            </div>
          </div>

          {/* Report / 1-Tap Takedown Footer */}
          <div className="bg-red-50/60 border border-red-200/80 rounded-2xl p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-red-900 text-[11px]">
                Report / 1-Tap Takedown
              </span>
              <button
                onClick={onOpenRules}
                className="text-[10px] font-bold text-[#0F3D5E] underline"
              >
                Privacy &amp; Rules
              </button>
            </div>
            <p className="text-[11px] text-slate-600 leading-snug">
              Room full, item sold, suspicious ad, or someone posted your number without permission?
              Request removal fast — no ID required.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`sms:${config.adminPhone}?body=${takedownText}`}
                className="text-center text-[11px] font-bold bg-red-600 text-white rounded-lg py-2 px-2 flex items-center justify-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" /> 1-Tap Takedown SMS
              </a>
              <a
                href={`mailto:${config.adminEmail}?subject=${encodeURIComponent(
                  `ClarkHub Takedown Request: ${listing.title}`
                )}&body=${takedownText}`}
                className="text-center text-[11px] font-bold bg-white text-slate-700 border border-slate-300 rounded-lg py-2 px-2 flex items-center justify-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" /> Email Takedown
              </a>
            </div>
          </div>
        </div>

        {/* Sticky Bottom CTA + Ultra-Short Safety Banner */}
        <div className="p-3 border-t border-slate-200 bg-white shrink-0 space-y-2">
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-900 flex items-start gap-2 leading-snug">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Paid local ad — not ID-verified.</strong> Inspect rooms or items in person
              before paying any deposit.
            </span>
          </div>

          {listing.food && cartCount > 0 ? (
            <button
              onClick={() => onOpenContact(buildFoodOrderSms())}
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
              <Phone className="w-4 h-4" />
              Contact Advertiser (SMS / Call)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: DIRECT SMS / CALL CONTACT SHEET (ANTI-SCRAPING MASKED NUMBER)
// ============================================================================
function DirectContactSheet({ listing, initialCartText, onClose, onCopy }) {
  const [revealed, setRevealed] = useState(false);

  const defaultSms =
    initialCartText ||
    (listing.category === 'Rentals'
      ? `Hi! I saw your ad on ClarkHub (${listing.title}). Is this still available for personal viewing?`
      : listing.category === 'Services'
      ? `Hi! I saw your ad on ClarkHub (${listing.title}). Are you available for service/pickup today?`
      : `Hi! I saw your ad on ClarkHub (${listing.title}). Is this still available?`);

  const [smsBody, setSmsBody] = useState(defaultSms);
  const isSmsOnly = listing.contactPref === 'SMS Only';

  const handleRevealAndCopy = () => {
    setRevealed(true);
    onCopy(listing.phone, `Number revealed & copied: ${listing.phone}`);
  };

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/60 flex flex-col justify-end">
      <div className="bg-white rounded-t-3xl p-4 space-y-3.5 shadow-2xl max-h-[85%] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">{listing.advertiserName}</h3>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
                {listing.contactPref}
              </span>
              <span className="text-[10px] text-slate-500">{listing.contactHours}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-100 text-slate-600"
            aria-label="Close contact sheet"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Anti-Scraping Masked Phone Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] text-slate-500 font-semibold">Advertiser Mobile Number</div>
            <div className="text-sm font-black text-slate-900 tracking-tight">
              {revealed ? listing.phone : maskPhone(listing.phone)}
            </div>
          </div>
          <button
            onClick={handleRevealAndCopy}
            className="px-3 py-2 rounded-lg bg-[#0F3D5E] text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            {revealed ? 'Copy Number' : 'Reveal & Copy'}
          </button>
        </div>

        {/* Pre-filled Editable SMS */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 block mb-1">
            Pre-Filled SMS Message (Editable)
          </label>
          <textarea
            rows={4}
            value={smsBody}
            onChange={(e) => setSmsBody(e.target.value)}
            className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
          />
        </div>

        {/* Native Handoff Action Buttons */}
        <div className="space-y-2">
          <a
            href={`sms:${listing.phone}?body=${encodeURIComponent(smsBody)}`}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow"
          >
            <MessageSquare className="w-4 h-4" /> Send Direct SMS
          </a>

          <div className="grid grid-cols-2 gap-2">
            {isSmsOnly ? (
              <button
                disabled
                className="py-2.5 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center gap-1 cursor-not-allowed"
              >
                <Phone className="w-3.5 h-3.5" /> SMS Only
              </button>
            ) : (
              <a
                href={`tel:${listing.phone}`}
                className="py-2.5 rounded-xl bg-[#0F3D5E] text-white font-bold text-xs flex items-center justify-center gap-1"
              >
                <Phone className="w-3.5 h-3.5" /> Call Directly
              </a>
            )}
            <button
              onClick={() => onCopy(smsBody, 'Message copied!')}
              className="py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Message
            </button>
          </div>
        </div>

        <p className="text-[10px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-2.5 leading-snug">
          ClarkHub is a neutral local bulletin board — we do not host chats, verify IDs, or hold
          deposits. Inspect units or items in person before sending any money.
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: ADVERTISE TAB (₱100/MO AD BOARD + FOUNDING TRIAL)
// ============================================================================
function AdvertiseTab({ config, onOpenRules, onCopy }) {
  const [category, setCategory] = useState('Rentals');
  const [plan, setPlan] = useState(
    config.foundingTrialActive ? 'Founding 30-Day Free Trial' : `Standard Ad Pass — ${formatPHP(config.standardAdPrice)}/30d`
  );
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Mabiga');
  const [price, setPrice] = useState('');
  const [details, setDetails] = useState('');
  const [publicPhone, setPublicPhone] = useState('');
  const [contactPref, setContactPref] = useState('Call & SMS');
  const [contactHours, setContactHours] = useState('8AM–8PM');
  const [agreedRules, setAgreedRules] = useState(false);

  const totalTopPinPrice = config.standardAdPrice + config.topPinAddon;

  const formattedPayload = [
    'CLARKHUB AD SUBMISSION (NO ID REQUIRED)',
    `Plan: ${plan}`,
    `Category: ${category}`,
    `Title: ${title.trim() || '[Ad Title]'}`,
    `Area: ${area}`,
    `Price: ${price ? formatPHP(price) : '[Price]'}`,
    `Public Contact #: ${publicPhone.trim() || '[09XX-XXX-XXXX]'}`,
    `Contact Pref: ${contactPref} (${contactHours})`,
    `Details: ${details.trim() || '[Short specs / inclusions / menu]'}`,
    'Agreement: Confirmed Prohibited Items, Neutral Disclaimer & No-Refund Policy.',
  ].join('\n');

  const isReady = title.trim() && publicPhone.trim() && agreedRules;

  return (
    <div className="p-3.5 pb-20 space-y-3.5 text-xs">
      {/* Founding Advertiser Promo Banner */}
      {config.foundingTrialActive && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-3.5 shadow-sm space-y-1">
          <div className="inline-flex items-center gap-1 bg-white/20 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" /> FOUNDING ADVERTISER PROMO
          </div>
          <h2 className="font-black text-sm leading-snug">First 30 Days FREE for Early Local Ads</h2>
          <p className="text-[11px] text-emerald-50 leading-snug">
            Open to Clark, Mabalacat, Dau &amp; Angeles dorms, food sellers, and local shops.
            Regular rate after trial: {formatPHP(config.standardAdPrice)}/month.
          </p>
        </div>
      )}

      {/* Clean 2-Option Pricing Cards */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
          <div className="text-[10px] font-extrabold text-[#0F3D5E] uppercase">Standard Ad Pass</div>
          <div className="text-lg font-black text-slate-900 mt-0.5">
            {formatPHP(config.standardAdPrice)}
            <span className="text-[10px] font-semibold text-slate-500"> / 30 days</span>
          </div>
          <p className="text-[10px] text-slate-600 mt-1 leading-snug">
            1 active listing • Up to 3 free text/price edits • Auto-hides Day 31.
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 shadow-sm">
          <div className="text-[10px] font-extrabold text-amber-800 uppercase">
            + Top Pin Add-On
          </div>
          <div className="text-lg font-black text-slate-900 mt-0.5">
            {formatPHP(totalTopPinPrice)}
            <span className="text-[10px] font-semibold text-slate-600"> / 30 days</span>
          </div>
          <p className="text-[10px] text-amber-900 mt-1 leading-snug">
            Includes Standard Pass (+{formatPHP(config.topPinAddon)}) pinned at top of your category.
          </p>
        </div>
      </div>

      {/* Submission Builder Form (No Account Needed) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3 shadow-sm">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900">
            Submit Your Ad (No Account Needed)
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Fill out your ad below and send it straight to ClarkHub via SMS or Email.
          </p>
        </div>

        {/* Plan Selector */}
        <div>
          <label className="font-bold text-slate-700 block mb-1">Select Plan</label>
          <div className="space-y-1.5">
            {[
              ...(config.foundingTrialActive ? ['Founding 30-Day Free Trial'] : []),
              `Standard Ad Pass — ${formatPHP(config.standardAdPrice)}/30d`,
              `Standard + Top Pin — ${formatPHP(totalTopPinPrice)}/30d`,
            ].map((option) => (
              <button
                type="button"
                key={option}
                onClick={() => setPlan(option)}
                className={`w-full text-left px-3 py-2 rounded-xl border font-bold text-[11px] flex items-center justify-between ${
                  plan === option
                    ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <span>{option}</span>
                {plan === option && <Check className="w-4 h-4 text-emerald-300" />}
              </button>
            ))}
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="font-bold text-slate-700 block mb-1">Category</label>
          <div className="grid grid-cols-2 gap-1.5">
            {['Rentals', 'Food & Menus', 'Services', 'Marketplace'].map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setCategory(c)}
                className={`py-2 rounded-xl font-bold border text-[11px] ${
                  category === c
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Fields */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ad Title (e.g., Clean Aircon Bedspace near Dau Gate)"
          className="w-full border border-slate-200 rounded-xl px-3 py-2.5"
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="border border-slate-200 rounded-xl px-2.5 py-2.5 font-semibold bg-white"
          >
            {[
              'Mabiga',
              'Mabalacat / Dau Gate',
              'Clark Main Gate',
              'Friendship Gate',
              'Balibago',
            ].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price (₱)"
            className="border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        <textarea
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Short details, landmark, bills setup, menu items, or hours..."
          className="w-full border border-slate-200 rounded-xl p-2.5"
        />

        <input
          type="tel"
          value={publicPhone}
          onChange={(e) => setPublicPhone(e.target.value)}
          placeholder="Public Mobile # to Display (e.g., 0917-XXX-XXXX)"
          className="w-full border border-slate-200 rounded-xl px-3 py-2.5"
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            value={contactPref}
            onChange={(e) => setContactPref(e.target.value)}
            className="border border-slate-200 rounded-xl px-2.5 py-2.5 font-semibold bg-white"
          >
            <option value="Call & SMS">Call &amp; SMS</option>
            <option value="SMS Only">SMS Only</option>
          </select>
          <input
            type="text"
            value={contactHours}
            onChange={(e) => setContactHours(e.target.value)}
            placeholder="Best Hours (e.g., 8AM–8PM)"
            className="border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        {/* Mandatory Policy Agreement Checkbox */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 space-y-1.5">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedRules}
              onChange={(e) => setAgreedRules(e.target.checked)}
              className="mt-0.5 rounded accent-[#0F3D5E]"
            />
            <span className="text-[11px] text-amber-950 leading-snug">
              I agree to the{' '}
              <strong>Prohibited Items, Neutral Disclaimer &amp; No-Refund Ad Policy</strong> (no
              loans/sangla, illegal items, adult services, or misleading prices).
            </span>
          </label>
          <button
            type="button"
            onClick={onOpenRules}
            className="text-[11px] font-extrabold text-[#0F3D5E] underline pl-5"
          >
            Read Full Privacy &amp; Ad Rules (English / Taglish)
          </button>
        </div>

        {/* Zero-ID Payment Note */}
        <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-2.5 leading-snug">
          <strong>No IDs required.</strong> Once we review your text, we&apos;ll send our QR Ph code
          (for paid plans) and publish your ad within 1–24 hours.
        </p>

        {/* Action Buttons */}
        <div className="space-y-2">
          {isReady ? (
            <a
              href={`sms:${config.adminPhone}?body=${encodeURIComponent(formattedPayload)}`}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow"
            >
              <MessageSquare className="w-4 h-4" /> Send Ad via Direct SMS
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-3 rounded-xl bg-slate-200 text-slate-500 font-bold text-xs cursor-not-allowed"
            >
              Enter Title, Mobile # &amp; Agree to Rules to Send
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            {isReady ? (
              <a
                href={`mailto:${config.adminEmail}?subject=${encodeURIComponent(
                  `ClarkHub Ad Submission: ${title}`
                )}&body=${encodeURIComponent(formattedPayload)}`}
                className="py-2.5 rounded-xl bg-[#0F3D5E] text-white font-bold text-xs flex items-center justify-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" /> Send via Email
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="py-2.5 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center gap-1 cursor-not-allowed"
              >
                <Mail className="w-3.5 h-3.5" /> Send via Email
              </button>
            )}
            <button
              type="button"
              onClick={() => onCopy(formattedPayload, 'Ad details copied! Paste into SMS or Messenger.')}
              className="py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Ad Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: BILINGUAL PRIVACY, TAKEDOWN & AD RULES MODAL (EN / TAGLISH)
// ============================================================================
function PrivacyAndRulesModal({ config, onClose }) {
  const [lang, setLang] = useState('en'); // 'en' | 'tl'

  const generalTakedown = encodeURIComponent(
    'Hi ClarkHub, please remove this listing/number:\nListing: [Listing Name]\nReason: [Room full / Sold / Posted without permission]'
  );

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/60 flex flex-col justify-end">
      <div className="bg-white rounded-t-3xl h-[90%] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0F3D5E] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-300" />
            <h3 className="font-extrabold text-sm">Privacy, Takedown &amp; Ad Rules</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25"
            aria-label="Close privacy modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language Segmented Toggle */}
        <div className="px-4 pt-3 pb-2 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="grid grid-cols-2 bg-slate-200/80 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setLang('en')}
              className={`py-1.5 rounded-lg transition ${
                lang === 'en' ? 'bg-white text-[#0F3D5E] shadow-sm' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLang('tl')}
              className={`py-1.5 rounded-lg transition ${
                lang === 'tl' ? 'bg-white text-[#0F3D5E] shadow-sm' : 'text-slate-600'
              }`}
            >
              Taglish
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {/* Card 1: Privacy & Data-Minimization Notice */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2 shadow-sm">
            <h4 className="font-extrabold text-sm text-[#0F3D5E]">
              1. Privacy &amp; Data-Minimization Notice
            </h4>
            {lang === 'en' ? (
              <ul className="space-y-1.5 text-slate-700 leading-snug list-disc pl-4">
                <li>
                  <strong>For Residents:</strong> No sign-up, login, or password is required. Your
                  Saved items stay strictly on your own phone and are never sent to us.
                </li>
                <li>
                  <strong>Zero IDs Collected:</strong> We never ask for or store government IDs,
                  selfies, birthdates, or private chat messages.
                </li>
                <li>
                  <strong>Advertiser Info Only:</strong> We only display public ad details and the
                  contact number an advertiser voluntarily submits.
                </li>
                <li>
                  <strong>30-Day Auto-Expiry:</strong> Paid ads stay live for 30 days and hide
                  automatically once expired unless renewed.
                </li>
                <li>
                  <strong>Cookie-Free Counts:</strong> We only track basic anonymous page views (no
                  personal profiles or tracking cookies).
                </li>
              </ul>
            ) : (
              <ul className="space-y-1.5 text-slate-700 leading-snug list-disc pl-4">
                <li>
                  <strong>Para sa Residents:</strong> Hindi kailangan mag-sign up, mag-login, o
                  gumawa ng password. Ang Saved items mo ay nasa sariling phone mo lang at hindi
                  namin nakikita.
                </li>
                <li>
                  <strong>Walang ID Collection:</strong> Hindi kami nanghihingi o nagtatago ng
                  government ID, selfie, birthday, o private chat.
                </li>
                <li>
                  <strong>Info ng Advertisers:</strong> Public ad details at contact number lang na
                  kusang binigay ng advertiser ang lumalabas sa app.
                </li>
                <li>
                  <strong>30-Day Auto-Expiry:</strong> Naka-live nang 30 days ang ads at kusa itong
                  nagha-hide kapag nag-expire kung hindi ni-renew.
                </li>
                <li>
                  <strong>Visitor Count Lang:</strong> Basic na bilang lang ng page views ang
                  tinitingnan namin — walang tracking cookies o personal profile.
                </li>
              </ul>
            )}
          </div>

          {/* Card 2: 1-Tap Takedown & Removal */}
          <div className="bg-red-50/60 border border-red-200 rounded-2xl p-3.5 space-y-2 shadow-sm">
            <h4 className="font-extrabold text-sm text-red-900">
              2. {lang === 'en' ? '1-Tap Takedown & Removal' : '1-Tap Takedown / Pag-Remove ng Ad'}
            </h4>
            {lang === 'en' ? (
              <p className="text-slate-700 leading-snug">
                Room full, item sold, or someone posted your number without permission? Send a quick
                request below. <strong>No ID required.</strong> Valid takedown requests are
                processed within <strong>24 hours</strong>.
              </p>
            ) : (
              <p className="text-slate-700 leading-snug">
                Full na ang slots, sold na, o may nag-post ng number mo nang walang paalam?
                Mag-request lang sa baba. <strong>Hindi kailangan magpadala ng ID.</strong>{' '}
                Tinatanggal namin ang mga valid removal request sa loob ng <strong>24 oras</strong>.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={`sms:${config.adminPhone}?body=${generalTakedown}`}
                className="text-center text-[11px] font-bold bg-red-600 text-white rounded-xl py-2.5 px-2 flex items-center justify-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" /> 1-Tap Takedown SMS
              </a>
              <a
                href={`mailto:${config.adminEmail}?subject=${encodeURIComponent(
                  'ClarkHub Takedown Request'
                )}&body=${generalTakedown}`}
                className="text-center text-[11px] font-bold bg-white text-slate-800 border border-slate-300 rounded-xl py-2.5 px-2 flex items-center justify-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" /> Email Takedown
              </a>
            </div>
          </div>

          {/* Card 3: Prohibited Items, Neutral Disclaimer & No-Refund Policy */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-2 shadow-sm">
            <h4 className="font-extrabold text-sm text-amber-950">
              3.{' '}
              {lang === 'en'
                ? 'Prohibited Ads, Neutral Disclaimer & No-Refund Policy'
                : 'Bawal I-post, Paalala & No-Refund Ad Policy'}
            </h4>
            {lang === 'en' ? (
              <ul className="space-y-1.5 text-slate-700 leading-snug list-disc pl-4">
                <li>
                  <strong>Standard Placement ({formatPHP(config.standardAdPrice)} / 30 Days):</strong>{' '}
                  1 active listing with up to 3 free text/price updates per month. Auto-hides on Day
                  31 unless renewed.
                </li>
                <li>
                  <strong>Strictly Prohibited:</strong> Loans/lending/pawn (<em>sangla</em>),
                  illegal items, weapons, adult/escort services, fake prices, or recruitment scams.
                </li>
                <li>
                  <strong>No-Refund Policy:</strong> The placement fee is{' '}
                  <strong>non-refundable</strong> once published. ClarkHub does not guarantee a
                  specific number of inquiries or sales.
                </li>
                <li>
                  <strong>Right to Remove:</strong> We reserve the right to remove any ad without
                  refund if it breaks these rules or receives credible scam/harassment reports.
                </li>
                <li>
                  <strong>Neutral Bulletin Board:</strong> ClarkHub does not verify IDs, host chats,
                  or hold deposits. Always inspect rooms, food, or items in person before paying.
                </li>
              </ul>
            ) : (
              <ul className="space-y-1.5 text-slate-700 leading-snug list-disc pl-4">
                <li>
                  <strong>Kasama sa {formatPHP(config.standardAdPrice)} / 30 Days:</strong> 1 active
                  listing at hanggang 3 libreng edit ng presyo o details. Kusa itong magha-hide sa
                  Day 31 kung hindi ni-renew.
                </li>
                <li>
                  <strong>Bawal I-post:</strong> Pautang/lending/sangla, illegal items, weapons,
                  adult services, pekeng presyo, o kahina-hinalang job/investment scams.
                </li>
                <li>
                  <strong>No-Refund Policy:</strong> Ang ad fee ay <strong>non-refundable</strong>{' '}
                  kapag na-publish na. Hindi ginagarantiya ng ClarkHub ang eksaktong dami ng
                  inquiries o benta.
                </li>
                <li>
                  <strong>Karapatang Mag-Remove:</strong> May karapatan ang ClarkHub na tanggalin
                  ang kahit anong ad nang walang refund kung lumabag sa rules o may valid scam
                  report.
                </li>
                <li>
                  <strong>Neutral Disclaimer:</strong> Advertisement board lang ang ClarkHub. Hindi
                  kami ID-verified directory at hindi kami humahawak ng deposit. Laging i-check nang
                  personal ang kwarto o item bago magbayad.
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: SUGGEST MISSING HOTLINE / OUTDATED INFO MODAL
// ============================================================================
function SuggestHotlineModal({ config, onClose, onCopy }) {
  const [entryName, setEntryName] = useState('');
  const [details, setDetails] = useState('');

  const payload = [
    'CLARKHUB LOCAL HUB SUGGESTION',
    `Hotline / Area: ${entryName.trim() || '[Hotline or Area Name]'}`,
    `Update / Info: ${details.trim() || '[New number, correction, or commute tip]'}`,
  ].join('\n');

  const isReady = details.trim().length > 0;

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-[360px] p-4 space-y-3 text-xs shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-slate-900">
            Suggest Hotline / Outdated Info
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-100 text-slate-600"
            aria-label="Close suggestion modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[11px] text-slate-500 leading-snug">
          No account required. Help keep Clark, Mabalacat, and Angeles hotlines accurate for fellow
          residents.
        </p>
        <input
          type="text"
          value={entryName}
          onChange={(e) => setEntryName(e.target.value)}
          placeholder="Hotline / Office / Area (e.g., Brgy. Mabiga Desk)"
          className="w-full border border-slate-200 rounded-xl px-3 py-2"
        />
        <textarea
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Updated phone number, new hotline, or correction..."
          className="w-full border border-slate-200 rounded-xl p-2.5"
        />
        <div className="space-y-2">
          {isReady ? (
            <a
              href={`sms:${config.adminPhone}?body=${encodeURIComponent(payload)}`}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" /> Send via Direct SMS
            </a>
          ) : (
            <button
              disabled
              className="w-full py-2.5 rounded-xl bg-slate-200 text-slate-500 font-bold cursor-not-allowed"
            >
              Enter details to send
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={`mailto:${config.adminEmail}?subject=${encodeURIComponent(
                'ClarkHub Local Hub Update'
              )}&body=${encodeURIComponent(payload)}`}
              className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1 ${
                isReady
                  ? 'bg-[#0F3D5E] text-white'
                  : 'bg-slate-100 text-slate-400 pointer-events-none'
              }`}
            >
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
            <button
              onClick={() => onCopy(payload, 'Suggestion copied!')}
              className="py-2 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
