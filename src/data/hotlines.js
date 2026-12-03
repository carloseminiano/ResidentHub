// src/data/hotlines.js

export const HOTLINE_AREAS = [
  'All Areas',
  'Clark Freeport',
  'Mabalacat / Dau',
  'Angeles City',
  'Nationwide',
];

export const HOTLINE_TYPES = [
  'All',
  'Police',
  'Ambulance & Rescue',
  'Hospitals & ER',
  'Fire Station',
  'Utilities',
  'Commute Tips',
];

export const INITIAL_HOTLINES = [
  {
    id: 'HL-01',
    title: 'National Emergency Hotline',
    type: 'Ambulance & Rescue',
    areas: ['Nationwide', 'Clark Freeport', 'Mabalacat / Dau', 'Angeles City'],
    isEmergency: true,
    verifiedDate: 'Dec 2026',
    upvotes: 142,
    phones: [{ label: '24/7 Emergency Dispatch', number: '911' }],
    details: [
      { label: 'Coverage', value: 'Police, Fire & Medical Rescue nationwide' },
      { label: 'Tip', value: 'State your exact barangay and nearest Clark Gate or landmark first.' },
    ],
  },
  {
    id: 'HL-02',
    title: 'CDC Public Safety & Fire/Rescue (Clark)',
    type: 'Ambulance & Rescue',
    areas: ['Clark Freeport'],
    isEmergency: true,
    verifiedDate: 'Dec 2026',
    upvotes: 89,
    phones: [
      { label: 'CDC Public Safety 24/7', number: '045-599-9000' },
      { label: 'Clark Fire & Rescue', number: '045-599-2031' },
    ],
    details: [
      { label: 'Coverage', value: 'Inside Clark Freeport Zone roads, BPO hubs & gates' },
      { label: 'Hours', value: '24/7 Operations' },
    ],
  },
  {
    id: 'HL-03',
    title: 'Mabalacat City Police & Dau Sub-Station',
    type: 'Police',
    areas: ['Mabalacat / Dau'],
    isEmergency: true,
    verifiedDate: 'Dec 2026',
    upvotes: 64,
    phones: [
      { label: 'Mabalacat PNP Hotline', number: '0998-598-5458' },
      { label: 'Landline Desk', number: '045-331-2026' },
    ],
    details: [
      { label: 'Landmark', value: 'McArthur Hwy, Poblacion & Dau Substation near Terminal' },
      { label: 'Hours', value: '24/7 Police Assistance' },
    ],
  },
  {
    id: 'HL-04',
    title: 'Angeles City Police Station 4 (Balibago)',
    type: 'Police',
    areas: ['Angeles City'],
    isEmergency: true,
    verifiedDate: 'Dec 2026',
    upvotes: 57,
    phones: [
      { label: 'Station 4 Balibago Desk', number: '0998-598-5504' },
      { label: 'ACPO Command Desk', number: '045-322-7796' },
    ],
    details: [
      { label: 'Coverage', value: 'Balibago, Main Gate perimeter & Fields Ave' },
      { label: 'Hours', value: '24/7 Police Assistance' },
    ],
  },
  {
    id: 'HL-05',
    title: 'MCDRRMO Rescue & Ambulance (Mabalacat)',
    type: 'Ambulance & Rescue',
    areas: ['Mabalacat / Dau'],
    isEmergency: true,
    verifiedDate: 'Dec 2026',
    upvotes: 73,
    phones: [
      { label: 'Mabalacat Rescue Mobile', number: '0917-824-4911' },
      { label: 'Operations Center', number: '045-626-0911' },
    ],
    details: [
      { label: 'Services', value: 'Emergency medical transport, road accidents & flood rescue' },
      { label: 'Hours', value: '24/7 Dispatch' },
    ],
  },
  {
    id: 'HL-06',
    title: 'Angeles City Command Center (ACDRRMO)',
    type: 'Ambulance & Rescue',
    areas: ['Angeles City'],
    isEmergency: true,
    verifiedDate: 'Dec 2026',
    upvotes: 61,
    phones: [
      { label: 'Angeles Rescue 24/7', number: '0917-851-9581' },
      { label: 'Command Landline', number: '045-322-7796' },
    ],
    details: [
      { label: 'Services', value: 'Ambulance dispatch, weather advisories & rescue' },
      { label: 'Coverage', value: 'All Angeles City barangays' },
    ],
  },
  {
    id: 'HL-07',
    title: 'BFP Mabalacat & Angeles Fire Stations',
    type: 'Fire Station',
    areas: ['Mabalacat / Dau', 'Angeles City'],
    isEmergency: true,
    verifiedDate: 'Dec 2026',
    upvotes: 45,
    phones: [
      { label: 'BFP Mabalacat', number: '0917-127-7911' },
      { label: 'BFP Angeles City', number: '045-322-2333' },
    ],
    details: [
      { label: 'Tip', value: 'Turn off main breaker if safe and evacuate immediately before calling.' },
    ],
  },
  {
    id: 'HL-08',
    title: 'The Medical City Clark & Ospital Ning Angeles',
    type: 'Hospitals & ER',
    areas: ['Clark Freeport', 'Angeles City'],
    isEmergency: false,
    verifiedDate: 'Dec 2026',
    upvotes: 92,
    phones: [
      { label: 'TMC Clark ER Trunkline', number: '045-598-4000' },
      { label: 'Ospital Ning Angeles (ONA)', number: '045-625-2999' },
    ],
    details: [
      { label: 'TMC Location', value: '100 Gatwick Gateway, Clark Global City (24/7 ER)' },
      { label: 'ONA Location', value: 'Pampang, Angeles City (Public Hospital 24/7 ER)' },
    ],
  },
  {
    id: 'HL-09',
    title: 'Local Utilities (PELCO II, AEC & Water)',
    type: 'Utilities',
    areas: ['Mabalacat / Dau', 'Angeles City'],
    isEmergency: false,
    verifiedDate: 'Dec 2026',
    upvotes: 118,
    phones: [
      { label: 'PELCO II (Mabalacat Power)', number: '0917-848-1934' },
      { label: 'Angeles Electric Corp (AEC)', number: '045-888-2888' },
      { label: 'PrimeWater Mabalacat', number: '0917-848-4152' },
    ],
    details: [
      { label: 'Use For', value: 'Unscheduled brownouts, sparking lines, or low water pressure' },
      { label: 'Tip', value: 'Keep your account/meter number ready when reporting outages.' },
    ],
  },
  {
    id: 'HL-10',
    title: 'Clark Gate Commute & Graveyard Shuttle Guide',
    type: 'Commute Tips',
    areas: ['Clark Freeport', 'Mabalacat / Dau', 'Angeles City'],
    isEmergency: false,
    verifiedDate: 'Dec 2026',
    upvotes: 134,
    phones: [],
    details: [
      { label: 'Main Gate → Clark Loop', value: 'Clark Loop buses depart SM City Clark / Main Gate terminal regularly.' },
      { label: 'Dau / Mabiga Gate', value: 'Tricycles drop off outside gate; transfer to Clark Loop or Maxim/Grab inside.' },
      { label: 'Graveyard Tip', value: 'Book Maxim or Grab 15 mins early during 9PM–11PM and 5AM–7AM BPO shift changes.' },
    ],
  },
];
