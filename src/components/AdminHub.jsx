// src/components/AdminHub.jsx
import React, { useMemo, useRef, useState } from 'react';
import {
  Shield,
  X,
  Search,
  Plus,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Pause,
  Play,
  Pin,
  Edit3,
  Copy,
  Download,
  Upload,
  FileText,
  Receipt,
  Megaphone,
  RotateCcw,
  Trash2,
  Check,
  Clock,
  Flag,
} from 'lucide-react';
import { CLARKHUB_CONFIG, CATEGORIES, AREAS } from '../data/config';
import {
  getTodayISO,
  formatShortDate,
  getDaysRemaining,
  stackExpiryDate,
  getListingLifecycle,
  normalizePhone,
  isPhoneBlacklisted,
  formatPHP,
  isDuplicateRef,
  calculateFinancialSummary,
  buildPaymentReceiptText,
  exportLedgerToCSV,
  exportBackupJSON,
  generateListingsJsSnippet,
} from '../utils/helpers';

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

function createEmptyListing(existingListings = []) {
  const nextNum =
    existingListings.reduce((max, item) => {
      const n = parseInt(String(item.code || '').replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 100) + 1;

  const today = getTodayISO();
  return {
    code: `CH-${nextNum}`,
    category: 'rentals',
    title: '',
    area: AREAS[1] || 'Mabiga',
    landmark: '',
    price: 4000,
    priceLabel: '₱4,000/mo',
    pinned: false,
    planType: 'Paid',
    status: 'active',
    publishedAt: today,
    expiresAt: stackExpiryDate(today, 30),
    editsUsed: 0,
    sellerName: '',
    phone: '+639',
    contactPref: 'Call & SMS',
    contactHours: '8:00 AM – 8:00 PM',
    description: '',
    rental: {
      billsSetup: 'All-In / Free Bills',
      moveInAdvanceMonths: 1,
      moveInDepositMonths: 1,
      utilityDeposit: 0,
      moveInLabel: '1 Mo Advance + 1 Mo Deposit',
      amenities: ['24/7 No Curfew', 'Aircon', 'Fiber Wi-Fi'],
      roomTypes: [
        { id: 'r1', name: 'Bedspace / Standard Room', price: 4000, slots: 2, status: 'Available' },
      ],
    },
    laundry: {
      ratePerLoad: 160,
      kgPerLoad: 7,
      comforterRate: 180,
      shopStatus: 'Accepting Loads',
      turnaround: 'Same-Day / 24 Hrs',
      pickupAvailable: true,
      pickupNote: 'Free pickup nearby (min 1 load)',
      services: ['Wash-Dry-Fold', 'Comforter Wash'],
    },
    service: {
      tradeType: 'Plumbing & Aircon',
      homeService: true,
      sameDayAvailable: true,
      coveredAreas: ['Mabiga', 'Dau', 'Balibago'],
      rateList: [{ id: 's1', name: 'Basic Inspection / Leak Fix', price: 350 }],
    },
    wifi: {
      provider: 'Converge',
      installPromo: 'Free Modem + Fast Kabit (Port Check First)',
      slotsAvailable: true,
      coveredBarangays: ['Mabiga', 'Dau', 'Balibago'],
      plans: [{ id: 'w1', name: 'Fiber Plan 1500', speed: '200 Mbps', price: 1500, note: 'Unli Fiber' }],
    },
    food: {
      shift: 'Graveyard Friendly (6PM–6AM)',
      isOpen: true,
      deliveryOptions: ['Maxim / Grab Ready', 'Pickup'],
      menu: [{ id: 'f1', name: 'Silog Meal', price: 100, available: true }],
    },
    market: {
      condition: 'Like New',
      fulfillment: 'SM Clark / Main Gate Meetup',
      warrantyNote: 'Test upon meetup',
    },
  };
}

function hydrateListingForEdit(listing) {
  const base = createEmptyListing([]);
  return {
    ...base,
    ...listing,
    rental: { ...base.rental, ...(listing.rental || {}), roomTypes: listing.rental?.roomTypes ? listing.rental.roomTypes.map((r) => ({ ...r })) : base.rental.roomTypes },
    laundry: { ...base.laundry, ...(listing.laundry || {}), services: [...(listing.laundry?.services || base.laundry.services)] },
    service: { ...base.service, ...(listing.service || {}), rateList: listing.service?.rateList ? listing.service.rateList.map((r) => ({ ...r })) : base.service.rateList },
    wifi: { ...base.wifi, ...(listing.wifi || {}), plans: listing.wifi?.plans ? listing.wifi.plans.map((p) => ({ ...p })) : base.wifi.plans },
    food: { ...base.food, ...(listing.food || {}), menu: listing.food?.menu ? listing.food.menu.map((m) => ({ ...m })) : base.food.menu },
    market: { ...base.market, ...(listing.market || {}) },
  };
}

export default function AdminHub({
  listings = [],
  setListings,
  ledger = [],
  setLedger,
  reports = [],
  setReports,
  blacklist = [],
  setBlacklist,
  broadcast,
  setBroadcast,
  hotlines = [],
  setHotlines,
  lastBackup,
  setLastBackup,
  onClose,
  onResetDemo,
  onNotify,
}) {
  const [tab, setTab] = useState('ads'); // 'ads' | 'reports' | 'financials' | 'system'
  const [adFilter, setAdFilter] = useState('all'); // 'all' | 'active' | 'expiring' | 'expired' | 'paused'
  const [search, setSearch] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState('All'); // 'All' | 'Paid' | 'Free Comp' | 'Void'
  const [reportFilter, setReportFilter] = useState('Pending'); // 'Pending' | 'All'

  // Modals inside AdminHub
  const [grantTarget, setGrantTarget] = useState(null);
  const [grantForm, setGrantForm] = useState({
    type: 'Paid', // 'Paid' | 'Free Comp'
    days: 30,
    customDays: '',
    amountPHP: CLARKHUB_CONFIG.pricing.standardMonthly,
    method: 'QR Ph / GCash',
    refNumber: '',
    pinAd: false,
    note: '',
  });
  const [confirmState, setConfirmState] = useState(null);
  const [receiptModal, setReceiptModal] = useState(null);
  const [editorState, setEditorState] = useState(null); // { isNew, data }

  // Blacklist quick-add form
  const [blockPhoneInput, setBlockPhoneInput] = useState('');
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [localToast, setLocalToast] = useState('');

  const fileInputRef = useRef(null);

  const notify = (msg) => {
    if (onNotify) {
      onNotify(msg);
    } else {
      setLocalToast(msg);
      setTimeout(() => setLocalToast(''), 2600);
    }
  };

  const copyText = async (text, label = 'Copied') => {
    try {
      await navigator.clipboard.writeText(text);
      notify(label);
    } catch {
      notify('Copy failed — please select and copy manually.');
    }
  };

  // --- DERIVED STATS ---
  const summary = useMemo(
    () => calculateFinancialSummary(ledger, listings, CLARKHUB_CONFIG.pricing.standardMonthly),
    [ledger, listings]
  );

  const pendingReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'Pending').length,
    [reports]
  );

  const daysSinceBackup = useMemo(() => {
    if (!lastBackup) return null;
    const diff = Math.floor((Date.now() - new Date(lastBackup).getTime()) / (1000 * 60 * 60 * 24));
    return Number.isFinite(diff) ? Math.max(0, diff) : null;
  }, [lastBackup]);

  const backupOverdue =
    daysSinceBackup === null || daysSinceBackup >= CLARKHUB_CONFIG.backupReminderDays;

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((ad) => {
      const life = getListingLifecycle(ad);
      if (adFilter === 'active' && life !== 'active') return false;
      if (adFilter === 'expiring' && life !== 'expiring') return false;
      if (adFilter === 'expired' && life !== 'expired') return false;
      if (adFilter === 'paused' && life !== 'paused' && life !== 'blocked') return false;
      if (!q) return true;
      return (
        ad.code.toLowerCase().includes(q) ||
        ad.title.toLowerCase().includes(q) ||
        ad.area.toLowerCase().includes(q) ||
        ad.phone.toLowerCase().includes(q)
      );
    });
  }, [listings, adFilter, search]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'All') return ledger;
    return ledger.filter((tx) => tx.type === ledgerFilter);
  }, [ledger, ledgerFilter]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'All') return reports;
    return reports.filter((r) => r.status === 'Pending');
  }, [reports, reportFilter]);

  // --- GRANT / EXTEND ACCESS FLOW ---
  const openGrantModal = (listing) => {
    setGrantTarget(listing);
    setGrantForm({
      type: 'Paid',
      days: 30,
      customDays: '',
      amountPHP: CLARKHUB_CONFIG.pricing.standardMonthly,
      method: 'QR Ph / GCash',
      refNumber: '',
      pinAd: Boolean(listing.pinned),
      note: '',
    });
  };

  const effectiveGrantDays = useMemo(() => {
    const custom = parseInt(grantForm.customDays, 10);
    if (grantForm.customDays !== '' && Number.isFinite(custom) && custom > 0) return custom;
    return Number(grantForm.days) || 0;
  }, [grantForm.days, grantForm.customDays]);

  const duplicateRefDetected = useMemo(() => {
    if (grantForm.type !== 'Paid') return false;
    return isDuplicateRef(ledger, grantForm.refNumber);
  }, [grantForm.type, grantForm.refNumber, ledger]);

  const requestGrantConfirmation = () => {
    if (!grantTarget) return;
    if (effectiveGrantDays <= 0) {
      notify('Enter at least 1 day to grant.');
      return;
    }
    if (grantForm.type === 'Paid') {
      if (!grantForm.refNumber.trim()) {
        notify('Payment Reference # is required for Paid extensions.');
        return;
      }
      if (duplicateRefDetected) {
        notify('Duplicate Reference # blocked! Already exists in ledger.');
        return;
      }
    }

    const newExpiry = stackExpiryDate(grantTarget.expiresAt, effectiveGrantDays);
    const amount = grantForm.type === 'Paid' ? Number(grantForm.amountPHP) || 0 : 0;

    setConfirmState({
      tone: grantForm.type === 'Paid' ? 'emerald' : 'amber',
      title: grantForm.type === 'Paid' ? 'Confirm Paid Access Extension' : 'Confirm Free Comp Grant',
      summaryLines: [
        `Listing: [${grantTarget.code}] ${grantTarget.title}`,
        `Action: +${effectiveGrantDays} Days (${grantForm.type})`,
        `Expiry: ${formatShortDate(grantTarget.expiresAt)} → ${formatShortDate(newExpiry)}`,
        `Amount: ${grantForm.type === 'Paid' ? formatPHP(amount) : '₱0.00 FREE COMP'}`,
        grantForm.type === 'Paid' ? `Ref #: ${grantForm.refNumber.trim().toUpperCase()} (${grantForm.method})` : `Reason: ${grantForm.note.trim() || 'Admin Free Comp'}`,
      ],
      confirmLabel: grantForm.type === 'Paid' ? 'Confirm & Log Payment' : 'Confirm Free Comp',
      onConfirm: () => {
        const txId = `TX-${new Date().getFullYear()}-${String(ledger.length + 1).padStart(3, '0')}`;
        const updatedListing = {
          ...grantTarget,
          expiresAt: newExpiry,
          status: 'active',
          planType: grantForm.type,
          pinned: grantForm.pinAd,
        };

        const newTx = {
          id: txId,
          date: getTodayISO(),
          adCode: grantTarget.code,
          adTitle: grantTarget.title,
          category: grantTarget.category,
          type: grantForm.type,
          daysAdded: effectiveGrantDays,
          amountPHP: amount,
          method: grantForm.type === 'Paid' ? grantForm.method : 'Admin Comp',
          refNumber:
            grantForm.type === 'Paid'
              ? grantForm.refNumber.trim().toUpperCase()
              : `COMP-${String(ledger.length + 1).padStart(3, '0')}`,
          note:
            grantForm.note.trim() ||
            (grantForm.type === 'Paid'
              ? `+${effectiveGrantDays}d Paid Extension${grantForm.pinAd ? ' + Top Pin' : ''}`
              : `+${effectiveGrantDays}d Admin Free Comp`),
        };

        setListings((prev) => prev.map((item) => (item.code === grantTarget.code ? updatedListing : item)));
        setLedger((prev) => [newTx, ...prev]);
        setGrantTarget(null);
        setConfirmState(null);
        setReceiptModal({ tx: newTx, listing: updatedListing });
        notify(`Extended ${grantTarget.code} by +${effectiveGrantDays} days.`);
      },
    });
  };

  // --- TAILORED CATEGORY LISTING EDITOR ---
  const openCreateListing = () => {
    setEditorState({ isNew: true, data: createEmptyListing(listings) });
  };

  const openEditListing = (listing) => {
    setEditorState({ isNew: false, data: hydrateListingForEdit(listing) });
  };

  const updateEditorField = (field, value) => {
    setEditorState((prev) => ({ ...prev, data: { ...prev.data, [field]: value } }));
  };

  const updateCategorySub = (subKey, patch) => {
    setEditorState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        [subKey]: { ...prev.data[subKey], ...patch },
      },
    }));
  };

  const saveEditorListing = () => {
    if (!editorState) return;
    const draft = { ...editorState.data };

    if (!draft.title.trim()) {
      notify('Listing title is required.');
      return;
    }
    const cleanPhone = normalizePhone(draft.phone);
    if (!cleanPhone || cleanPhone.length < 11) {
      notify('Enter a valid PH mobile number (+639...).');
      return;
    }
    if (isPhoneBlacklisted(blacklist, cleanPhone)) {
      notify('Blocked! This phone number is on your Blacklist.');
      return;
    }

    // Derive clean headline price & keep only the active category block
    const cleanListing = {
      code: draft.code.trim().toUpperCase(),
      category: draft.category,
      title: draft.title.trim(),
      area: draft.area,
      landmark: draft.landmark.trim(),
      price: Number(draft.price) || 0,
      priceLabel: draft.priceLabel.trim(),
      pinned: Boolean(draft.pinned),
      planType: draft.planType || 'Paid',
      status: draft.status || 'active',
      publishedAt: draft.publishedAt || getTodayISO(),
      expiresAt: draft.expiresAt || stackExpiryDate(getTodayISO(), 30),
      editsUsed: editorState.isNew ? 0 : Number(draft.editsUsed) || 0,
      sellerName: draft.sellerName.trim() || 'Local Advertiser',
      phone: cleanPhone,
      contactPref: draft.contactPref || 'Call & SMS',
      contactHours: draft.contactHours.trim() || '8:00 AM – 8:00 PM',
      description: draft.description.trim(),
    };

    if (draft.category === 'rentals') {
      const rooms = (draft.rental.roomTypes || []).filter((r) => r.name.trim());
      const minPrice = rooms.length ? Math.min(...rooms.map((r) => Number(r.price) || 0)) : cleanListing.price;
      cleanListing.price = minPrice;
      cleanListing.priceLabel = rooms.length > 1 ? `From ${formatPHP(minPrice)}/mo` : `${formatPHP(minPrice)}/mo`;
      cleanListing.rental = { ...draft.rental, roomTypes: rooms };
    } else if (draft.category === 'laundry') {
      const rate = Number(draft.laundry.ratePerLoad) || 160;
      const kg = Number(draft.laundry.kgPerLoad) || 7;
      cleanListing.price = rate;
      cleanListing.priceLabel = `${formatPHP(rate)} / ${kg}kg load`;
      cleanListing.laundry = { ...draft.laundry, ratePerLoad: rate, kgPerLoad: kg };
    } else if (draft.category === 'services') {
      const rates = (draft.service.rateList || []).filter((r) => r.name.trim());
      const minPrice = rates.length ? Math.min(...rates.map((r) => Number(r.price) || 0)) : cleanListing.price;
      cleanListing.price = minPrice;
      cleanListing.priceLabel = `From ${formatPHP(minPrice)} / job`;
      cleanListing.service = { ...draft.service, rateList: rates };
    } else if (draft.category === 'wifi') {
      const plans = (draft.wifi.plans || []).filter((p) => p.name.trim());
      const minPrice = plans.length ? Math.min(...plans.map((p) => Number(p.price) || 0)) : cleanListing.price;
      cleanListing.price = minPrice;
      cleanListing.priceLabel = `From ${formatPHP(minPrice)}/mo`;
      cleanListing.wifi = { ...draft.wifi, plans };
    } else if (draft.category === 'food') {
      const menu = (draft.food.menu || []).filter((m) => m.name.trim());
      const prices = menu.map((m) => Number(m.price) || 0);
      const minP = prices.length ? Math.min(...prices) : cleanListing.price;
      const maxP = prices.length ? Math.max(...prices) : minP;
      cleanListing.price = minP;
      cleanListing.priceLabel = minP === maxP ? formatPHP(minP) : `Meals ${formatPHP(minP)} – ${formatPHP(maxP)}`;
      cleanListing.food = { ...draft.food, menu };
    } else {
      cleanListing.priceLabel = formatPHP(cleanListing.price);
      cleanListing.market = { ...draft.market };
    }

    if (editorState.isNew) {
      setListings((prev) => [cleanListing, ...prev]);
      notify(`Created listing ${cleanListing.code}.`);
    } else {
      setListings((prev) => prev.map((item) => (item.code === cleanListing.code ? cleanListing : item)));
      notify(`Saved changes to ${cleanListing.code}.`);
    }
    setEditorState(null);
  };

  // --- QUICK AD STATUS TOGGLES ---
  const togglePin = (ad) => {
    setListings((prev) => prev.map((item) => (item.code === ad.code ? { ...item, pinned: !item.pinned } : item)));
    notify(ad.pinned ? `Unpinned ${ad.code}.` : `Pinned ${ad.code} to top.`);
  };

  const togglePause
