// src/components/AdminHub.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  KeyRound,
  RefreshCw,
  CreditCard,
  AlertCircle,
} from 'lucide-react';
import { CLARKHUB_CONFIG, CATEGORIES, AREAS } from '../data/config';
import { supabase } from '../utils/supabase';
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

// Mobile-friendly numeric sanitizers: allow clearing to '' and typing over '0' cleanly
const cleanDigits = (val) => String(val ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
const toDigitsString = (val) =>
  val === '' || val === null || val === undefined ? '' : cleanDigits(val);

function buildMoveInLabel(advMonths, depMonths, utilDep) {
  const adv = Number(advMonths) || 0;
  const dep = Number(depMonths) || 0;
  const util = Number(utilDep) || 0;
  const parts = [];
  if (adv > 0) parts.push(`${adv} Mo Advance`);
  if (dep > 0) parts.push(`${dep} Mo Deposit`);
  if (util > 0) parts.push(`₱${util.toLocaleString()} Utility Dep`);
  return parts.length > 0 ? parts.join(' + ') : 'No Advance / Deposit';
}

function isPinActive(ad) {
  if (!ad) return false;
  if (!ad.pinned) return false;
  if (!ad.pinnedUntil) return true;
  const end = new Date(`${String(ad.pinnedUntil).slice(0, 10)}T23:59:59`);
  if (Number.isNaN(end.getTime())) return true;
  return Date.now() <= end.getTime();
}

function resolvePinExpiry(currentPinnedUntil, pinDays, startFromToday = false) {
  const days = Math.max(1, parseInt(pinDays, 10) || 7);
  const todayISO = getTodayISO();
  const base =
    !startFromToday && currentPinnedUntil && String(currentPinnedUntil) >= todayISO
      ? String(currentPinnedUntil).slice(0, 10)
      : todayISO;
  return stackExpiryDate(base, days);
}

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
    price: '4000',
    priceLabel: '₱4,000/mo',
    pinned: false,
    pinnedUntil: '',
    planType: 'Paid',
    status: 'active',
    publishedAt: today,
    expiresAt: stackExpiryDate(today, 30),
    editsUsed: '0',
    sellerName: '',
    phone: '+639',
    contactPref: 'Call & SMS',
    contactHours: '8:00 AM – 8:00 PM',
    description: '',
    rental: {
      billsSetup: 'All-In / Free Bills',
      moveInAdvanceMonths: '1',
      moveInDepositMonths: '1',
      utilityDeposit: '0',
      moveInLabel: '1 Mo Advance + 1 Mo Deposit',
      amenities: ['24/7 No Curfew', 'Aircon', 'Fiber Wi-Fi'],
      roomTypes: [
        { id: 'r1', name: 'Bedspace / Standard Room', price: '4000', slots: '2', status: 'Available' },
      ],
    },
    laundry: {
      ratePerLoad: '160',
      kgPerLoad: '7',
      comforterRate: '180',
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
      rateList: [{ id: 's1', name: 'Basic Inspection / Leak Fix', price: '350' }],
    },
    wifi: {
      provider: 'Converge',
      installPromo: 'Free Modem + Fast Kabit (Port Check First)',
      slotsAvailable: true,
      coveredBarangays: ['Mabiga', 'Dau', 'Balibago'],
      plans: [{ id: 'w1', name: 'Fiber Plan 1500', speed: '200 Mbps', price: '1500', note: 'Unli Fiber' }],
    },
    food: {
      shift: 'Graveyard Friendly (6PM–6AM)',
      isOpen: true,
      deliveryOptions: ['Maxim / Grab Ready', 'Pickup'],
      menu: [{ id: 'f1', name: 'Silog Meal', price: '100', available: true }],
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
  const adv = toDigitsString(listing.rental?.moveInAdvanceMonths ?? base.rental.moveInAdvanceMonths);
  const dep = toDigitsString(listing.rental?.moveInDepositMonths ?? base.rental.moveInDepositMonths);
  const util = toDigitsString(listing.rental?.utilityDeposit ?? base.rental.utilityDeposit);

  return {
    ...base,
    ...listing,
    pinnedUntil: listing.pinnedUntil ? String(listing.pinnedUntil).slice(0, 10) : '',
    price: toDigitsString(listing.price ?? base.price),
    editsUsed: toDigitsString(listing.editsUsed ?? 0),
    rental: {
      ...base.rental,
      ...(listing.rental || {}),
      moveInAdvanceMonths: adv,
      moveInDepositMonths: dep,
      utilityDeposit: util,
      moveInLabel: listing.rental?.moveInLabel || buildMoveInLabel(adv, dep, util),
      roomTypes: listing.rental?.roomTypes
        ? listing.rental.roomTypes.map((r) => ({
            ...r,
            price: toDigitsString(r.price),
            slots: toDigitsString(r.slots),
          }))
        : base.rental.roomTypes,
    },
    laundry: {
      ...base.laundry,
      ...(listing.laundry || {}),
      ratePerLoad: toDigitsString(listing.laundry?.ratePerLoad ?? base.laundry.ratePerLoad),
      kgPerLoad: toDigitsString(listing.laundry?.kgPerLoad ?? base.laundry.kgPerLoad),
      comforterRate: toDigitsString(listing.laundry?.comforterRate ?? base.laundry.comforterRate),
      services: [...(listing.laundry?.services || base.laundry.services)],
    },
    service: {
      ...base.service,
      ...(listing.service || {}),
      rateList: listing.service?.rateList
        ? listing.service.rateList.map((r) => ({
            ...r,
            price: toDigitsString(r.price),
          }))
        : base.service.rateList,
    },
    wifi: {
      ...base.wifi,
      ...(listing.wifi || {}),
      plans: listing.wifi?.plans
        ? listing.wifi.plans.map((p) => ({
            ...p,
            price: toDigitsString(p.price),
          }))
        : base.wifi.plans,
    },
    food: {
      ...base.food,
      ...(listing.food || {}),
      menu: listing.food?.menu
        ? listing.food.menu.map((m) => ({
            ...m,
            price: toDigitsString(m.price),
          }))
        : base.food.menu,
    },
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
  adminPin,
  onClose,
  onResetDemo,
  onNotify,
}) {
  const [tab, setTab] = useState('ads'); // 'ads' | 'reports' | 'financials' | 'system'
  const [adFilter, setAdFilter] = useState('all'); // 'all' | 'requests' | 'pending' | 'active' | 'expiring' | 'expired' | 'paused'
  const [cloudListings, setCloudListings] = useState(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [search, setSearch] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState('All'); // 'All' | 'Paid' | 'Free Comp' | 'Void'
  const [reportFilter, setReportFilter] = useState('Pending'); // 'Pending' | 'All'

  // Modals inside AdminHub
  const [grantTarget, setGrantTarget] = useState(null);
  const [grantForm, setGrantForm] = useState({
    type: 'Paid', // 'Paid' | 'Free Comp'
    days: 30,
    customDays: '',
    amountPHP: String(CLARKHUB_CONFIG.pricing.standardMonthly),
    method: 'QR Ph / GCash',
    refNumber: '',
    pinAd: false,
    pinDays: 7,
    customPinDays: '',
    pinStartToday: true,
    note: '',
  });
  const [confirmState, setConfirmState] = useState(null);
  const [receiptModal, setReceiptModal] = useState(null);
  const [claimModal, setClaimModal] = useState(null); // { code, title, claimCode }
  const [claimLoadingCode, setClaimLoadingCode] = useState('');
  const [noteModal, setNoteModal] = useState(null); // { ad, note, clearRequest }
  const [savingNote, setSavingNote] = useState(false);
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

  const resolvedAdminPin = String(adminPin || CLARKHUB_CONFIG.adminPin || '').trim();

  // Pull ALL listings directly from Supabase (including pending & payment Ref # requests)
  const fetchCloudListings = useCallback(
    async (silent = false) => {
      if (!resolvedAdminPin) return;
      setSyncingCloud(true);
      try {
        const { data, error } = await supabase.rpc('admin_get_all_listings', {
          pin_attempt: resolvedAdminPin,
        });
        if (error) throw error;
        if (Array.isArray(data)) {
          setCloudListings(data);
          if (!silent) notify(`Synced ${data.length} listings from cloud.`);
        }
      } catch (err) {
        if (!silent) notify(err.message || 'Cloud refresh failed — run admin_get_all_listings SQL first.');
      } finally {
        setSyncingCloud(false);
      }
    },
    [resolvedAdminPin]
  );

  useEffect(() => {
    fetchCloudListings(true);
  }, [fetchCloudListings]);

  const effectiveListings = useMemo(
    () => (Array.isArray(cloudListings) ? cloudListings : listings),
    [cloudListings, listings]
  );

  // Keeps cloudListings, App.jsx state, and Supabase in sync (even for newly submitted pending ads)
  const upsertListingInState = useCallback(
    (updatedItem, syncToCloud = true) => {
      setCloudListings((prev) => {
        if (!Array.isArray(prev)) return prev;
        return prev.some((x) => x.code === updatedItem.code)
          ? prev.map((x) => (x.code === updatedItem.code ? updatedItem : x))
          : [updatedItem, ...prev];
      });
      if (setListings) {
        setListings((prev) =>
          prev.some((x) => x.code === updatedItem.code)
            ? prev.map((x) => (x.code === updatedItem.code ? updatedItem : x))
            : [updatedItem, ...prev]
        );
      }
      if (syncToCloud && resolvedAdminPin) {
        supabase
          .rpc('admin_manage_listings', {
            pin_attempt: resolvedAdminPin,
            upsert_items: [updatedItem],
            delete_codes: [],
          })
          .then(({ error }) => {
            if (error) console.warn('Cloud upsert warning:', error.message);
          });
      }
    },
    [setListings, resolvedAdminPin]
  );

  // --- DERIVED STATS ---
  const summary = useMemo(
    () => calculateFinancialSummary(ledger, effectiveListings, CLARKHUB_CONFIG.pricing.standardMonthly),
    [ledger, effectiveListings]
  );

  const pendingReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'Pending').length,
    [reports]
  );

  const pendingAdsCount = useMemo(
    () => effectiveListings.filter((a) => a.status === 'pending').length,
    [effectiveListings]
  );

  const paymentRequestsCount = useMemo(
    () => effectiveListings.filter((a) => a.paymentRequest?.state === 'submitted').length,
    [effectiveListings]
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
    return effectiveListings
      .filter((ad) => {
        const hasPayReq = ad.paymentRequest?.state === 'submitted';
        const isPending = ad.status === 'pending';
        const life = isPending ? 'pending' : getListingLifecycle(ad);
        if (adFilter === 'requests' && !hasPayReq) return false;
        if (adFilter === 'pending' && !isPending) return false;
        if (adFilter === 'active' && life !== 'active') return false;
        if (adFilter === 'expiring' && life !== 'expiring') return false;
        if (adFilter === 'expired' && life !== 'expired') return false;
        if (adFilter === 'paused' && life !== 'paused' && life !== 'blocked') return false;
        if (!q) return true;
        return (
          ad.code.toLowerCase().includes(q) ||
          ad.title.toLowerCase().includes(q) ||
          ad.area.toLowerCase().includes(q) ||
          ad.phone.toLowerCase().includes(q) ||
          String(ad.paymentRequest?.refNumber || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aScore = (a.paymentRequest?.state === 'submitted' ? 2 : 0) + (a.status === 'pending' ? 1 : 0);
        const bScore = (b.paymentRequest?.state === 'submitted' ? 2 : 0) + (b.status === 'pending' ? 1 : 0);
        return bScore - aScore;
      });
  }, [effectiveListings, adFilter, search]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'All') return ledger;
    return ledger.filter((tx) => tx.type === ledgerFilter);
  }, [ledger, ledgerFilter]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'All') return reports;
    return reports.filter((r) => r.status === 'Pending');
  }, [reports, reportFilter]);

  // --- GRANT / EXTEND ACCESS FLOW (SUPPORTS PRE-FILL FROM OWNER PAYMENT REF #) ---
  const openGrantModal = (listing, prefillReq = null) => {
    const req = prefillReq || (listing.paymentRequest?.state === 'submitted' ? listing.paymentRequest : null);
    setGrantTarget(listing);

    if (req) {
      const isFounding = req.plan === 'founding' || Number(req.amountPHP) === 0;
      const reqDays = Number(req.days);
      const presetDays = [0, 1, 7, 15, 30].includes(reqDays) ? reqDays : 30;
      const customD = [0, 1, 7, 15, 30].includes(reqDays) ? '' : String(reqDays || 30);
      const reqPinDays = Number(req.pinDays) || 7;
      const presetPinDays = [3, 7, 15, 30].includes(reqPinDays) ? reqPinDays : 7;
      const customPinD = [3, 7, 15, 30].includes(reqPinDays) ? '' : String(reqPinDays);

      setGrantForm({
        type: isFounding ? 'Free Comp' : 'Paid',
        days: presetDays,
        customDays: customD,
        amountPHP: String(isFounding ? 0 : req.amountPHP ?? CLARKHUB_CONFIG.pricing.standardMonthly),
        method:
          req.method && ['QR Ph / GCash', 'Maya / Bank', 'Cash'].includes(req.method)
            ? req.method
            : 'QR Ph / GCash',
        refNumber: isFounding ? '' : String(req.refNumber || '').toUpperCase(),
        pinAd: Boolean(req.pinAd),
        pinDays: presetPinDays,
        customPinDays: customPinD,
        pinStartToday: true,
        note: req.ownerNote ? `Owner note: ${req.ownerNote}` : req.planLabel || '',
      });
      return;
    }

    setGrantForm({
      type: 'Paid',
      days: 30,
      customDays: '',
      amountPHP: String(CLARKHUB_CONFIG.pricing.standardMonthly),
      method: 'QR Ph / GCash',
      refNumber: '',
      pinAd: isPinActive(listing),
      pinDays: 7,
      customPinDays: '',
      pinStartToday: true,
      note: '',
    });
  };

  const effectiveGrantDays = useMemo(() => {
    const custom = parseInt(grantForm.customDays, 10);
    if (grantForm.customDays !== '' && Number.isFinite(custom) && custom >= 0) return custom;
    return Number(grantForm.days) || 0;
  }, [grantForm.days, grantForm.customDays]);

  const effectivePinDays = useMemo(() => {
    const custom = parseInt(grantForm.customPinDays, 10);
    if (grantForm.customPinDays !== '' && Number.isFinite(custom) && custom > 0) return custom;
    return Number(grantForm.pinDays) || 7;
  }, [grantForm.pinDays, grantForm.customPinDays]);

  const duplicateRefDetected = useMemo(() => {
    if (grantForm.type !== 'Paid') return false;
    return isDuplicateRef(ledger, grantForm.refNumber);
  }, [grantForm.type, grantForm.refNumber, ledger]);

  const requestGrantConfirmation = () => {
    if (!grantTarget) return;
    if (effectiveGrantDays <= 0 && !grantForm.pinAd) {
      notify('Enter at least 1 day to grant (or enable Top Pin Add-On).');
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

    const newExpiry =
      effectiveGrantDays > 0
        ? stackExpiryDate(grantTarget.expiresAt, effectiveGrantDays)
        : grantTarget.expiresAt || stackExpiryDate(getTodayISO(), 30);
    const amount = grantForm.type === 'Paid' ? Number(grantForm.amountPHP) || 0 : 0;
    const newPinnedUntil = grantForm.pinAd
      ? resolvePinExpiry(grantTarget.pinnedUntil, effectivePinDays, grantForm.pinStartToday)
      : '';

    const summaryLines = [
      `Listing: [${grantTarget.code}] ${grantTarget.title}`,
      `Action: +${effectiveGrantDays} Days (${grantForm.type})`,
      `Expiry: ${formatShortDate(grantTarget.expiresAt)} → ${formatShortDate(newExpiry)}`,
    ];
    if (grantForm.pinAd) {
      summaryLines.push(
        `Top Pin: +${effectivePinDays}d (${grantForm.pinStartToday ? 'from Today' : 'stacked'}) → ends ${formatShortDate(newPinnedUntil)}`
      );
    } else if (isPinActive(grantTarget)) {
      summaryLines.push('Top Pin: Unpinned (removed)');
    }
    summaryLines.push(
      `Amount: ${grantForm.type === 'Paid' ? formatPHP(amount) : '₱0.00 FREE COMP'}`,
      grantForm.type === 'Paid'
        ? `Ref #: ${grantForm.refNumber.trim().toUpperCase()} (${grantForm.method})`
        : `Reason: ${grantForm.note.trim() || 'Admin Free Comp'}`
    );

    setConfirmState({
      tone: grantForm.type === 'Paid' ? 'emerald' : 'amber',
      title: grantForm.type === 'Paid' ? 'Confirm Paid Access Extension' : 'Confirm Free Comp Grant',
      summaryLines,
      confirmLabel: grantForm.type === 'Paid' ? 'Confirm & Log Payment' : 'Confirm Free Comp',
      onConfirm: () => {
        const txId = `TX-${new Date().getFullYear()}-${String(ledger.length + 1).padStart(3, '0')}`;
        const updatedListing = {
          ...grantTarget,
          expiresAt: newExpiry,
          status: 'active',
          planType: grantForm.type,
          pinned: Boolean(grantForm.pinAd),
          pinnedUntil: newPinnedUntil,
          paymentRequest: null,
          adminNote: '',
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
              ? `+${effectiveGrantDays}d Paid Extension${grantForm.pinAd ? ` + Pin (${effectivePinDays}d)` : ''}`
              : `+${effectiveGrantDays}d Admin Free Comp${grantForm.pinAd ? ` + Pin (${effectivePinDays}d)` : ''}`),
        };

        upsertListingInState(updatedListing, true);
        setLedger((prev) => [newTx, ...prev]);
        setGrantTarget(null);
        setConfirmState(null);
        setReceiptModal({ tx: newTx, listing: updatedListing });
        notify(effectiveGrantDays > 0 ? `Approved ${grantTarget.code} (+${effectiveGrantDays} days).` : `Approved Top Pin for ${grantTarget.code} (+${effectivePinDays} days).`);
      },
    });
  };

  // --- TAILORED CATEGORY LISTING EDITOR ---
  const openCreateListing = () => {
    setEditorState({ isNew: true, data: createEmptyListing(effectiveListings) });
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

  const updateRentalMoveInField = (field, rawVal) => {
    const cleaned = cleanDigits(rawVal);
    setEditorState((prev) => {
      const nextRental = { ...prev.data.rental, [field]: cleaned };
      nextRental.moveInLabel = buildMoveInLabel(
        nextRental.moveInAdvanceMonths,
        nextRental.moveInDepositMonths,
        nextRental.utilityDeposit
      );
      return {
        ...prev,
        data: { ...prev.data, rental: nextRental },
      };
    });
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
      pinnedUntil: draft.pinned ? (draft.pinnedUntil || '') : '',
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
      paymentRequest: draft.paymentRequest || null,
      adminNote: draft.adminNote || '',
      hasOwner: Boolean(draft.hasOwner),
    };

    if (draft.category === 'rentals') {
      const rooms = (draft.rental.roomTypes || [])
        .filter((r) => r.name.trim())
        .map((r) => {
          const slots = Number(r.slots) || 0;
          return {
            ...r,
            name: r.name.trim(),
            price: Number(r.price) || 0,
            slots,
            status: slots === 0 ? 'Full' : slots <= 2 ? 'Few Slots' : 'Available',
          };
        });
      const minPrice = rooms.length ? Math.min(...rooms.map((r) => r.price)) : cleanListing.price;
      const moveInAdvanceMonths = Number(draft.rental.moveInAdvanceMonths) || 0;
      const moveInDepositMonths = Number(draft.rental.moveInDepositMonths) || 0;
      const utilityDeposit = Number(draft.rental.utilityDeposit) || 0;
      const moveInLabel =
        (draft.rental.moveInLabel || '').trim() ||
        buildMoveInLabel(moveInAdvanceMonths, moveInDepositMonths, utilityDeposit);

      cleanListing.price = minPrice;
      cleanListing.priceLabel = rooms.length > 1 ? `From ${formatPHP(minPrice)}/mo` : `${formatPHP(minPrice)}/mo`;
      cleanListing.rental = {
        ...draft.rental,
        moveInAdvanceMonths,
        moveInDepositMonths,
        utilityDeposit,
        moveInLabel,
        roomTypes: rooms,
      };
    } else if (draft.category === 'laundry') {
      const rate = Number(draft.laundry.ratePerLoad) || 0;
      const kg = Number(draft.laundry.kgPerLoad) || 7;
      const comforterRate = Number(draft.laundry.comforterRate) || 0;
      cleanListing.price = rate;
      cleanListing.priceLabel = `${formatPHP(rate)} / ${kg}kg load`;
      cleanListing.laundry = {
        ...draft.laundry,
        ratePerLoad: rate,
        kgPerLoad: kg,
        comforterRate,
      };
    } else if (draft.category === 'services') {
      const rates = (draft.service.rateList || [])
        .filter((r) => r.name.trim())
        .map((r) => ({ ...r, name: r.name.trim(), price: Number(r.price) || 0 }));
      const minPrice = rates.length ? Math.min(...rates.map((r) => r.price)) : cleanListing.price;
      cleanListing.price = minPrice;
      cleanListing.priceLabel = `From ${formatPHP(minPrice)} / job`;
      cleanListing.service = { ...draft.service, rateList: rates };
    } else if (draft.category === 'wifi') {
      const plans = (draft.wifi.plans || [])
        .filter((p) => p.name.trim())
        .map((p) => ({ ...p, name: p.name.trim(), price: Number(p.price) || 0 }));
      const minPrice = plans.length ? Math.min(...plans.map((p) => p.price)) : cleanListing.price;
      cleanListing.price = minPrice;
      cleanListing.priceLabel = `From ${formatPHP(minPrice)}/mo`;
      cleanListing.wifi = { ...draft.wifi, plans };
    } else if (draft.category === 'food') {
      const menu = (draft.food.menu || [])
        .filter((m) => m.name.trim())
        .map((m) => ({ ...m, name: m.name.trim(), price: Number(m.price) || 0 }));
      const prices = menu.map((m) => m.price);
      const minP = prices.length ? Math.min(...prices) : cleanListing.price;
      const maxP = prices.length ? Math.max(...prices) : minP;
      cleanListing.price = minP;
      cleanListing.priceLabel = minP === maxP ? formatPHP(minP) : `Meals ${formatPHP(minP)} – ${formatPHP(maxP)}`;
      cleanListing.food = { ...draft.food, menu };
    } else {
      cleanListing.priceLabel = formatPHP(cleanListing.price);
      cleanListing.market = { ...draft.market };
    }

    upsertListingInState(cleanListing, true);
    notify(editorState.isNew ? `Created listing ${cleanListing.code}.` : `Saved changes to ${cleanListing.code}.`);
    setEditorState(null);
  };

  // --- QUICK AD STATUS TOGGLES ---
  const togglePin = (ad) => {
    const active = isPinActive(ad);
    if (active) {
      upsertListingInState({ ...ad, pinned: false, pinnedUntil: '' }, true);
      notify(`Unpinned ${ad.code}.`);
    } else {
      const until = resolvePinExpiry('', 7, true);
      upsertListingInState({ ...ad, pinned: true, pinnedUntil: until }, true);
      notify(`Pinned ${ad.code} for 7 days (until ${formatShortDate(until)}).`);
    }
  };

  const togglePause = (ad) => {
    const wasPending = ad.status === 'pending';
    const nextStatus = ad.status === 'paused' || wasPending ? 'active' : 'paused';
    upsertListingInState(
      {
        ...ad,
        status: nextStatus,
        ...(wasPending ? { paymentRequest: null, adminNote: '' } : {}),
      },
      true
    );
    notify(
      wasPending
        ? `Approved & published ${ad.code}!`
        : nextStatus === 'paused'
        ? `Paused ${ad.code}.`
        : `Resumed ${ad.code}.`
    );
  };

  const handleSaveAdminNote = async () => {
    if (!noteModal?.ad) return;
    if (!resolvedAdminPin) {
      notify('Admin PIN missing in config.');
      return;
    }
    setSavingNote(true);
    try {
      const { data, error } = await supabase.rpc('admin_set_listing_note', {
        pin_attempt: resolvedAdminPin,
        p_ad_code: noteModal.ad.code,
        p_note: noteModal.note.trim(),
        p_clear_payment_request: Boolean(noteModal.clearRequest),
      });
      if (error) throw error;
      if (data?.error) {
        notify(data.error);
        return;
      }
      const updated = data?.listing || {
        ...noteModal.ad,
        adminNote: noteModal.note.trim(),
        paymentRequest: noteModal.clearRequest ? null : noteModal.ad.paymentRequest,
      };
      upsertListingInState(updated, false);
      setNoteModal(null);
      notify(
        noteModal.note.trim()
          ? `Sent note to owner of ${noteModal.ad.code}.`
          : `Cleared Admin note on ${noteModal.ad.code}.`
      );
    } catch (err) {
      notify(err.message || 'Could not save Admin note. Run admin_set_listing_note SQL first.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleGenerateClaimCode = async (ad) => {
    const pinToUse = String(adminPin || CLARKHUB_CONFIG.adminPin || '').trim();
    if (!pinToUse) {
      notify('Admin PIN missing in config.');
      return;
    }
    setClaimLoadingCode(ad.code);
    try {
      const { data, error } = await supabase.rpc('admin_generate_claim_code', {
        pin_attempt: pinToUse,
        p_ad_code: ad.code,
      });
      if (error) throw error;
      if (data?.error) {
        notify(data.error);
        return;
      }
      setClaimModal({
        code: ad.code,
        title: ad.title,
        claimCode: data.claim_code,
      });
    } catch (err) {
      notify(err.message || 'Could not generate Claim Code. Confirm listing exists in Supabase.');
    } finally {
      setClaimLoadingCode('');
    }
  };

  // --- REPORT MODERATION & BLACKLIST ---
  const moderateReport = (report, action) => {
    const linkedAd = effectiveListings.find((a) => a.code === report.adCode);

    if (action === 'dismiss') {
      setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, status: 'Dismissed' } : r)));
      notify(`Dismissed report ${report.id}.`);
      return;
    }

    if (action === 'pause') {
      if (linkedAd) {
        upsertListingInState({ ...linkedAd, status: 'paused' }, true);
      }
      setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, status: 'Paused' } : r)));
      notify(`Paused ${report.adCode} pending verification.`);
      return;
    }

    if (action === 'block') {
      setConfirmState({
        tone: 'red',
        title: 'Remove Ad & Blacklist Number?',
        summaryLines: [
          `Listing: [${report.adCode}] ${report.adTitle}`,
          `Phone: ${linkedAd ? linkedAd.phone : 'No linked phone found'}`,
          `Reason: ${report.reason}`,
          'This hides the listing permanently and blocks the phone number from future ads (No-Refund Policy).',
        ],
        confirmLabel: 'Remove & Block Number',
        onConfirm: () => {
          if (linkedAd) {
            upsertListingInState({ ...linkedAd, status: 'blocked', pinned: false, pinnedUntil: '', paymentRequest: null }, true);
            if (!isPhoneBlacklisted(blacklist, linkedAd.phone)) {
              setBlacklist((prev) => [
                {
                  phone: normalizePhone(linkedAd.phone),
                  reason: `${report.reason} (${report.adCode})`,
                  blockedAt: getTodayISO(),
                },
                ...prev,
              ]);
            }
          }
          setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, status: 'Removed' } : r)));
          setConfirmState(null);
          notify(`Removed ${report.adCode} and blacklisted number.`);
        },
      });
    }
  };

  const addManualBlacklist = () => {
    const clean = normalizePhone(blockPhoneInput);
    if (!clean || clean.length < 11) {
      notify('Enter a valid PH number to blacklist.');
      return;
    }
    if (isPhoneBlacklisted(blacklist, clean)) {
      notify('Number is already blacklisted.');
      return;
    }
    setBlacklist((prev) => [
      { phone: clean, reason: blockReasonInput.trim() || 'Manual Admin Block', blockedAt: getTodayISO() },
      ...prev,
    ]);
    setBlockPhoneInput('');
    setBlockReasonInput('');
    notify(`Blacklisted ${clean}.`);
  };

  // --- VOID LEDGER ENTRY ---
  const requestVoidTx = (tx) => {
    if (tx.type === 'Void') return;
    setConfirmState({
      tone: 'red',
      title: 'Void Ledger Transaction?',
      summaryLines: [
        `Transaction: ${tx.id} (${tx.adCode})`,
        `Original: ${tx.type} • ${formatPHP(tx.amountPHP)} • Ref: ${tx.refNumber}`,
        'The row stays in your audit trail marked VOID and is excluded from Net Cash Collected.',
      ],
      confirmLabel: 'Mark Entry VOID',
      onConfirm: () => {
        setLedger((prev) =>
          prev.map((item) =>
            item.id === tx.id
              ? { ...item, type: 'Void', note: `[VOIDED ${getTodayISO()}] ${item.note}` }
              : item
          )
        );
        setConfirmState(null);
        notify(`Marked ${tx.id} as VOID.`);
      },
    });
  };

  // --- BACKUP & RESTORE ---
  const handleExportJSON = () => {
    exportBackupJSON({ listings: effectiveListings, ledger, reports, blacklist, broadcast, hotlines });
    const nowIso = new Date().toISOString();
    if (setLastBackup) setLastBackup(nowIso);
    notify('Downloaded full JSON backup.');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(parsed.listings) || !Array.isArray(parsed.ledger)) {
          notify('Invalid backup file — missing listings or ledger.');
          return;
        }
        setListings(parsed.listings);
        setLedger(parsed.ledger);
        if (Array.isArray(parsed.reports)) setReports(parsed.reports);
        if (Array.isArray(parsed.blacklist)) setBlacklist(parsed.blacklist);
        if (parsed.broadcast && setBroadcast) setBroadcast(parsed.broadcast);
        if (Array.isArray(parsed.hotlines) && setHotlines) setHotlines(parsed.hotlines);
        notify(`Restored ${parsed.listings.length} listings & ${parsed.ledger.length} ledger rows.`);
      } catch {
        notify('Could not read JSON backup file.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const lifecycleBadge = (ad) => {
    if (ad.status === 'pending') return { text: 'Pending', cls: 'bg-sky-100 text-sky-800 border border-sky-200' };
    const life = getListingLifecycle(ad);
    const daysLeft = getDaysRemaining(ad.expiresAt);
    if (life === 'blocked') return { text: 'Blocked', cls: 'bg-red-100 text-red-700' };
    if (life === 'paused') return { text: 'Paused', cls: 'bg-slate-200 text-slate-700' };
    if (life === 'expired') return { text: 'Expired', cls: 'bg-red-50 text-red-600 border border-red-200' };
    if (life === 'expiring') return { text: `${daysLeft}d left`, cls: 'bg-amber-100 text-amber-800' };
    return { text: `${daysLeft}d left`, cls: 'bg-emerald-100 text-emerald-800' };
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-slate-50 overflow-hidden">
      {/* EXECUTIVE DARK NAVY HEADER */}
      <header className="shrink-0 bg-[#0B192C] text-white px-4 pt-3 pb-2.5 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold leading-tight truncate">Solo Admin Command</h2>
              <p className="text-[11px] text-slate-300 truncate">
                {formatPHP(summary.netCash)} net • {summary.activePaidCount} paid • {summary.activeCompCount} comp
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={syncingCloud}
              onClick={() => fetchCloudListings(false)}
              title="Refresh listings & payment requests from Supabase"
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingCloud ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100"
            >
              <X className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </div>

        {/* 4 ADMIN SUB-TABS */}
        <div className="grid grid-cols-4 gap-1.5 mt-3">
          {[
            { id: 'ads', label: 'Ads', badge: paymentRequestsCount + pendingAdsCount + summary.expiringCount > 0 ? paymentRequestsCount + pendingAdsCount + summary.expiringCount : null, badgeCls: paymentRequestsCount > 0 ? 'bg-emerald-400 text-slate-950' : pendingAdsCount > 0 ? 'bg-sky-400 text-slate-950' : 'bg-amber-500 text-slate-950' },
            { id: 'reports', label: 'Reports', badge: pendingReportsCount > 0 ? pendingReportsCount : null, badgeCls: 'bg-red-500 text-white' },
            { id: 'financials', label: 'Finance', badge: null },
            { id: 'system', label: 'System', badge: backupOverdue ? '!' : null, badgeCls: 'bg-amber-500 text-slate-950' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative py-1.5 px-2 rounded-lg text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-white text-[#0B192C]'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== null && (
                <span className={`ml-1 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold ${item.badgeCls}`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* LOCAL TOAST FALLBACK */}
      {localToast && (
        <div className="absolute top-28 left-4 right-4 z-50 bg-slate-900 text-white text-xs font-medium px-3 py-2 rounded-lg shadow-lg text-center">
          {localToast}
        </div>
      )}

      {/* SCROLLABLE WORKSPACE */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* 7-DAY BACKUP REMINDER */}
        {backupOverdue && tab !== 'system' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {daysSinceBackup === null
                  ? 'No JSON backup yet. Download a backup to protect localStorage.'
                  : `Last backup was ${daysSinceBackup} days ago.`}
              </span>
            </div>
            <button
              type="button"
              onClick={handleExportJSON}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-semibold"
            >
              Backup
            </button>
          </div>
        )}

        {/* ==================== TAB 1: ADS & ACCESS ==================== */}
        {tab === 'ads' && (
          <>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search code, title, area, phone..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F3D5E]"
                />
              </div>
              <button
                type="button"
                onClick={openCreateListing}
                className="shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0F3D5E] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                New Ad
              </button>
            </div>

            {/* STATUS FILTER PILLS */}
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {[
                { id: 'all', label: `All (${effectiveListings.length})` },
                { id: 'requests', label: `Ref # Queue (${paymentRequestsCount})` },
                { id: 'pending', label: `Pending (${pendingAdsCount})` },
                { id: 'active', label: 'Active' },
                { id: 'expiring', label: `Expiring ≤3d (${summary.expiringCount})` },
                { id: 'expired', label: `Expired (${summary.expiredCount})` },
                { id: 'paused', label: 'Paused/Blocked' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAdFilter(f.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    adFilter === f.id
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* LISTING CARDS (VISUAL EXPIRY MONITORING ONLY — NO RENEWAL SMS) */}
            <div className="space-y-2.5">
              {filteredListings.map((ad) => {
                const badge = lifecycleBadge(ad);
                const payReq = ad.paymentRequest?.state === 'submitted' ? ad.paymentRequest : null;
                const payReqIsDup =
                  payReq && payReq.plan !== 'founding' && isDuplicateRef(ledger, payReq.refNumber);
                return (
                  <div
                    key={ad.code}
                    className={`bg-white rounded-xl border p-3 shadow-xs space-y-2 ${
                      payReq ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">
                            {ad.code}
                          </span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-800">
                            {CATEGORY_MAP[ad.category]?.shortLabel || ad.category}
                          </span>
                          {isPinActive(ad) && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              {ad.pinnedUntil ? `Pin → ${formatShortDate(ad.pinnedUntil)}` : 'Pinned'}
                            </span>
                          )}
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${badge.cls}`}>
                            {badge.text}
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-slate-900 mt-1 leading-snug">{ad.title}</h3>
                        <p className="text-[11px] text-slate-500">
                          {ad.area} • {ad.priceLabel} • {ad.phone}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Exp: <strong className="text-slate-700">{formatShortDate(ad.expiresAt)}</strong>
                      </span>
                      <span>
                        {ad.planType} • {ad.hasOwner ? 'Owner Linked' : 'Admin Managed'}
                      </span>
                    </div>

                    {/* OWNER PAYMENT REF # SUBMISSION BANNER */}
                    {payReq && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-[11px] font-extrabold text-emerald-900 flex items-center gap-1">
                              <CreditCard className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              Payment Ref Submitted ({payReq.planLabel || payReq.plan})
                            </p>
                            <p className="text-[11px] text-slate-800">
                              <strong>{formatPHP(payReq.amountPHP || 0)}</strong> • {payReq.method} • Ref:{' '}
                              <span className="font-mono font-extrabold text-[#0F3D5E]">
                                {payReq.refNumber}
                              </span>
                            </p>
                            {payReq.ownerNote && (
                              <p className="text-[10px] text-slate-600">Owner Note: “{payReq.ownerNote}”</p>
                            )}
                            {payReq.submittedAt && (
                              <p className="text-[10px] text-slate-400">Submitted {payReq.submittedAt}</p>
                            )}
                          </div>
                        </div>

                        {payReqIsDup && (
                          <p className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg px-2 py-1 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            Warning: This Reference # already exists in your ledger!
                          </p>
                        )}

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => openGrantModal(ad, payReq)}
                            className="py-1.5 px-2 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Review & Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setNoteModal({
                                ad,
                                note: payReqIsDup
                                  ? `Ref # ${payReq.refNumber} was already used. Please submit a new valid payment Reference #.`
                                  : `Ref # ${payReq.refNumber} not found in GCash/QR Ph yet. Please double-check and re-submit.`,
                                clearRequest: true,
                              })
                            }
                            className="py-1.5 px-2 rounded-lg bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <AlertCircle className="w-3.5 h-3.5" />
                            Reject / Ask Fix
                          </button>
                        </div>
                      </div>
                    )}

                    {/* ACTIVE ADMIN NOTE INDICATOR */}
                    {ad.adminNote && !payReq && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] text-amber-900">
                        <span className="truncate">
                          <strong>Note sent:</strong> {ad.adminNote}
                        </span>
                        <button
                          type="button"
                          onClick={() => setNoteModal({ ad, note: ad.adminNote, clearRequest: false })}
                          className="shrink-0 underline font-bold text-amber-800"
                        >
                          Edit
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-12 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => openGrantModal(ad)}
                        className="col-span-5 py-1.5 px-2 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold flex items-center justify-center gap-1"
                      >
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{ad.status === 'pending' ? 'Approve / Grant' : 'Grant / Extend'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditListing(ad)}
                        className="col-span-2 py-1.5 px-1.5 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-semibold flex items-center justify-center gap-1"
                      >
                        <Edit3 className="w-3 h-3 shrink-0" />
                        <span>Edit</span>
                      </button>
                      <div className="col-span-5 grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          disabled={claimLoadingCode === ad.code}
                          onClick={() => handleGenerateClaimCode(ad)}
                          title="Generate Owner Claim Code"
                          className="py-1.5 rounded-lg flex items-center justify-center bg-sky-50 border border-sky-200 text-[#0F3D5E] disabled:opacity-50"
                        >
                          <KeyRound className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePin(ad)}
                          title="Toggle Top Pin (7d from today)"
                          className={`py-1.5 rounded-lg flex items-center justify-center border ${
                            isPinActive(ad)
                              ? 'bg-amber-50 border-amber-300 text-amber-700'
                              : 'bg-white border-slate-200 text-slate-500'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePause(ad)}
                          title={
                            ad.status === 'pending'
                              ? 'Approve & Go Live'
                              : ad.status === 'paused'
                              ? 'Resume Ad'
                              : 'Pause Ad'
                          }
                          className="py-1.5 rounded-lg flex items-center justify-center bg-white border border-slate-200 text-slate-600"
                        >
                          {ad.status === 'paused' || ad.status === 'pending' ? (
                            <Play className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Pause className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredListings.length === 0 && (
                <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                  No listings match this filter.
                </div>
              )}
            </div>
          </>
        )}

        {/* ==================== TAB 2: REPORTS & BLACKLIST ==================== */}
        {tab === 'reports' && (
          <>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-red-600" />
                Listing Reports ({pendingReportsCount} pending)
              </h3>
              <div className="flex gap-1">
                {['Pending', 'All'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReportFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      reportFilter === f ? 'bg-[#0B192C] text-white' : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredReports.map((rep) => (
                <div key={rep.id} className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-slate-700">
                      {rep.id} • {rep.adCode}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rep.status === 'Pending'
                          ? 'bg-red-100 text-red-700'
                          : rep.status === 'Paused'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{rep.adTitle}</p>
                    <p className="text-[11px] font-semibold text-red-700 mt-0.5">{rep.reason}</p>
                    {rep.note && <p className="text-[11px] text-slate-600 mt-0.5">{rep.note}</p>}
                    <p className="text-[10px] text-slate-400 mt-1">Filed {rep.createdAt}</p>
                  </div>

                  {rep.status === 'Pending' && (
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => moderateReport(rep, 'pause')}
                        className="py-1.5 px-2 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-semibold"
                      >
                        Pause Ad
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateReport(rep, 'dismiss')}
                        className="py-1.5 px-2 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateReport(rep, 'block')}
                        className="py-1.5 px-2 rounded-lg bg-red-600 text-white text-[11px] font-semibold"
                      >
                        Remove & Block
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {filteredReports.length === 0 && (
                <div className="bg-white rounded-xl border border-slate-200 p-5 text-center text-xs text-slate-500">
                  No reports in this queue.
                </div>
              )}
            </div>

            {/* PHONE BLACKLIST MANAGER */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5 text-red-600" />
                Phone Number Blacklist ({blacklist.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Blocks repeat scammers from buying a new ₱100 slot without collecting government IDs.
              </p>

              <div className="space-y-1.5">
                <input
                  value={blockPhoneInput}
                  onChange={(e) => setBlockPhoneInput(e.target.value)}
                  placeholder="+639XX-XXX-XXXX"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
                <div className="flex gap-1.5">
                  <input
                    value={blockReasonInput}
                    onChange={(e) => setBlockReasonInput(e.target.value)}
                    placeholder="Reason (e.g., Deposit scam)"
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={addManualBlacklist}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                  >
                    Block
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                {blacklist.map((entry) => (
                  <div
                    key={entry.phone}
                    className="flex items-center justify-between gap-2 bg-red-50/70 border border-red-100 rounded-lg px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-bold text-red-900">{entry.phone}</p>
                      <p className="text-[11px] text-red-700 truncate">{entry.reason} • {entry.blockedAt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBlacklist((prev) => prev.filter((b) => b.phone !== entry.phone));
                        notify(`Unblocked ${entry.phone}.`);
                      }}
                      className="shrink-0 text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2 py-1 rounded-md"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ==================== TAB 3: FINANCIAL REPORT & LEDGER ==================== */}
        {tab === 'financials' && (
          <>
            {/* KPI GRID */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white rounded-xl border border-slate-200 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Net Cash Collected</p>
                <p className="text-lg font-extrabold text-emerald-700 mt-0.5">{formatPHP(summary.netCash)}</p>
                <p className="text-[10px] text-slate-500">Voided: {formatPHP(summary.voidedTotal)}</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Projected Renewals</p>
                <p className="text-lg font-extrabold text-[#0F3D5E] mt-0.5">{formatPHP(summary.projectedRenewals)}</p>
                <p className="text-[10px] text-slate-500">
                  {summary.expiringCount} expiring + {summary.expiredCount} expired
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Active Slots</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {summary.activePaidCount} Paid • {summary.activeCompCount} Comp
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Free Comp Days</p>
                <p className="text-sm font-bold text-amber-700 mt-0.5">{summary.freeCompDays} days</p>
                <p className="text-[10px] text-slate-500">Excluded from cash</p>
              </div>
            </div>

            {/* CATEGORY REVENUE SPLIT */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800">Cash by Category</h3>
                <button
                  type="button"
                  onClick={() => {
                    exportLedgerToCSV(ledger);
                    notify('Exported ledger CSV.');
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F3D5E] text-white text-[11px] font-semibold"
                >
                  <Download className="w-3 h-3" />
                  Export CSV
                </button>
              </div>
              <div className="space-y-1.5">
                {CATEGORIES.map((cat) => {
                  const val = summary.byCategory[cat.id] || 0;
                  const pct = summary.netCash > 0 ? Math.round((val / summary.netCash) * 100) : 0;
                  return (
                    <div key={cat.id} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{cat.label}</span>
                        <span className="font-semibold text-slate-800">
                          {formatPHP(val)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* TRANSACTION LEDGER */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800">Transaction Ledger</h3>
                <div className="flex gap-1">
                  {['All', 'Paid', 'Free Comp', 'Void'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLedgerFilter(f)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        ledgerFilter === f ? 'bg-[#0B192C] text-white' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredLedger.map((tx) => {
                const linked = effectiveListings.find((l) => l.code === tx.adCode);
                return (
                  <div
                    key={tx.id}
                    className={`bg-white rounded-xl border p-3 space-y-1.5 ${
                      tx.type === 'Void' ? 'border-slate-200 opacity-65' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold text-slate-700">
                        {tx.id} • {tx.adCode}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          tx.type === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : tx.type === 'Free Comp'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-600 line-through'
                        }`}
                      >
                        {tx.type === 'Free Comp' ? '₱0 COMP' : formatPHP(tx.amountPHP)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 truncate">{tx.adTitle}</p>
                    <p className="text-[11px] text-slate-500">
                      +{tx.daysAdded}d • {tx.date} • Ref: <span className="font-mono text-slate-700">{tx.refNumber}</span>
                    </p>
                    {tx.note && <p className="text-[11px] text-slate-500">{tx.note}</p>}

                    <div className="flex gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setReceiptModal({ tx, listing: linked })}
                        className="flex-1 py-1 px-2 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-semibold flex items-center justify-center gap-1"
                      >
                        <Receipt className="w-3 h-3" />
                        Receipt
                      </button>
                      {tx.type !== 'Void' && (
                        <button
                          type="button"
                          onClick={() => requestVoidTx(tx)}
                          className="py-1 px-2.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold"
                        >
                          Void
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== TAB 4: SYSTEM, GITHUB SYNC & BACKUP ==================== */}
        {tab === 'system' && (
          <>
            {/* 1-TAP COPY LISTINGS JS FOR GITHUB */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#0F3D5E]" />
                Publish to GitHub (`src/data/listings.js`)
              </h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Since GitHub Pages is static, copy the generated JS array below and paste it straight into{' '}
                <code className="bg-slate-100 px-1 rounded">src/data/listings.js</code> on GitHub to make your edits live for everyone.
              </p>
              <button
                type="button"
                onClick={() => copyText(generateListingsJsSnippet(effectiveListings), 'Copied src/data/listings.js snippet!')}
                className="w-full py-2 px-3 rounded-xl bg-[#0F3D5E] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                1-Tap Copy Listings JS Array
              </button>
            </div>

            {/* JSON BACKUP & RESTORE */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">Full JSON Backup & Restore</h3>
                <span className="text-[10px] text-slate-500">
                  {lastBackup ? `Last: ${formatShortDate(lastBackup.slice(0, 10))}` : 'Never backed up'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-2 px-3 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJSON}
                  className="hidden"
                />
              </div>
            </div>

            {/* COMMUNITY BROADCAST BANNER CONTROL */}
            {broadcast && setBroadcast && (
              <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-amber-600" />
                    Explore Broadcast Banner
                  </h3>
                  <button
                    type="button"
                    onClick={() => setBroadcast((prev) => ({ ...prev, enabled: !prev.enabled }))}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      broadcast.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {broadcast.enabled ? 'Live ON' : 'Hidden OFF'}
                  </button>
                </div>

                <div className="flex gap-1.5">
                  {['info', 'warning', 'urgent'].map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setBroadcast((prev) => ({ ...prev, severity: sev }))}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-semibold capitalize border ${
                        broadcast.severity === sev
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={broadcast.text}
                  onChange={(e) => setBroadcast((prev) => ({ ...prev, text: e.target.value }))}
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F3D5E]"
                  placeholder="Enter PELCO II advisory, shuttle alert, or promo..."
                />
              </div>
            )}

            {/* RESET DEMO DATA */}
            {onResetDemo && (
              <div className="bg-white rounded-xl border border-red-200 p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-red-700">Reset Local Demo Data</p>
                  <p className="text-[11px] text-slate-500">Restores default listings, ledger & reports.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      tone: 'red',
                      title: 'Reset All Local Data?',
                      summaryLines: [
                        'This clears localStorage edits and restores initial sample files.',
                        'Export a JSON backup first if you have real advertiser entries.',
                      ],
                      confirmLabel: 'Reset Demo Data',
                      onConfirm: () => {
                        onResetDemo();
                        setConfirmState(null);
                        notify('Demo data restored.');
                      },
                    })
                  }
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ==================== MODAL: GRANT / EXTEND ACCESS ==================== */}
      {grantTarget && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-end justify-center p-2">
          <div className="w-full bg-white rounded-2xl shadow-xl max-h-[88%] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-[#0B192C] text-white flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[11px] text-emerald-300 font-mono font-bold">{grantTarget.code}</p>
                <h3 className="text-xs font-bold truncate">{grantTarget.title}</h3>
              </div>
              <button type="button" onClick={() => setGrantTarget(null)} className="p-1 text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              {/* PAID VS FREE COMP */}
              <div className="grid grid-cols-2 gap-2">
                {['Paid', 'Free Comp'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      setGrantForm((prev) => ({
                        ...prev,
                        type: mode,
                        amountPHP: mode === 'Paid' ? String(CLARKHUB_CONFIG.pricing.standardMonthly) : '0',
                      }))
                    }
                    className={`py-2 rounded-xl font-bold border ${
                      grantForm.type === mode
                        ? mode === 'Paid'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {mode === 'Paid' ? 'Paid Renewal / Slot' : '₱0 Free Comp'}
                  </button>
                ))}
              </div>

              {/* QUICK DAYS + CUSTOM */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Days to Stack (0d Pin-Only / +1 / +7 / +15 / +30)</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 1, 7, 15, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setGrantForm((prev) => ({ ...prev, days: d, customDays: '' }))}
                      className={`py-1.5 rounded-lg font-bold border ${
                        grantForm.customDays === '' && grantForm.days === d
                          ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {d === 0 ? '0d' : `+${d}d`}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={grantForm.customDays}
                  onChange={(e) => setGrantForm((prev) => ({ ...prev, customDays: cleanDigits(e.target.value) }))}
                  placeholder="Or enter custom days (e.g., 5, 10, 45)..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {/* LIVE DATE STACK PREVIEW */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-center justify-between">
                <span className="text-slate-500">Current: {formatShortDate(grantTarget.expiresAt)}</span>
                <span className="font-bold text-emerald-700">
                  New: {formatShortDate(effectiveGrantDays > 0 ? stackExpiryDate(grantTarget.expiresAt, effectiveGrantDays) : grantTarget.expiresAt)}
                </span>
              </div>

              {grantForm.type === 'Paid' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Amount (₱)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={grantForm.amountPHP}
                        onChange={(e) => setGrantForm((prev) => ({ ...prev, amountPHP: cleanDigits(e.target.value) }))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Method</label>
                      <select
                        value={grantForm.method}
                        onChange={(e) => setGrantForm((prev) => ({ ...prev, method: e.target.value }))}
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                      >
                        <option>QR Ph / GCash</option>
                        <option>Maya / Bank</option>
                        <option>Cash</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Payment Reference # <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={grantForm.refNumber}
                      onChange={(e) => setGrantForm((prev) => ({ ...prev, refNumber: e.target.value }))}
                      placeholder="e.g., GC-889120 (test dup: GC-884910)"
                      className={`w-full px-3 py-2 border rounded-xl font-mono ${
                        duplicateRefDetected ? 'border-red-500 bg-red-50 text-red-900' : 'border-slate-200'
                      }`}
                    />
                    {duplicateRefDetected && (
                      <p className="text-[11px] font-semibold text-red-600 mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Duplicate Ref # detected! Already logged in your ledger.
                      </p>
                    )}
                  </div>
                </>
              )}

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={grantForm.pinAd}
                    onChange={(e) => setGrantForm((prev) => ({ ...prev, pinAd: e.target.checked }))}
                  />
                  <span className="font-semibold text-amber-900">Pin listing to top of category (+₱50 add-on)</span>
                </label>

                {grantForm.pinAd && (
                  <div className="space-y-1.5 pt-1 border-t border-amber-200/80">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-amber-900">Pin Duration:</span>
                      <div className="flex gap-1">
                        {[3, 7, 15, 30].map((pd) => (
                          <button
                            key={pd}
                            type="button"
                            onClick={() => setGrantForm((prev) => ({ ...prev, pinDays: pd, customPinDays: '' }))}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              grantForm.customPinDays === '' && grantForm.pinDays === pd
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white text-amber-900 border-amber-200'
                            }`}
                          >
                            +{pd}d
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      type="text"
                      inputMode="numeric"
                      value={grantForm.customPinDays}
                      onChange={(e) => setGrantForm((prev) => ({ ...prev, customPinDays: cleanDigits(e.target.value) }))}
                      placeholder="Custom pin days (optional, e.g., 7, 14)"
                      className="w-full px-2.5 py-1.5 text-[11px] bg-white border border-amber-200 rounded-lg"
                    />

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setGrantForm((prev) => ({ ...prev, pinStartToday: true }))}
                        className={`py-1 px-2 rounded-lg text-[10px] font-bold border ${
                          grantForm.pinStartToday
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-amber-900 border-amber-200'
                        }`}
                      >
                        Starts Today ({formatShortDate(getTodayISO())})
                      </button>
                      <button
                        type="button"
                        onClick={() => setGrantForm((prev) => ({ ...prev, pinStartToday: false }))}
                        className={`py-1 px-2 rounded-lg text-[10px] font-bold border ${
                          !grantForm.pinStartToday
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-amber-900 border-amber-200'
                        }`}
                      >
                        Stacks on Current Pin
                      </button>
                    </div>

                    <p className="text-[11px] font-bold text-amber-950">
                      Pin Ends: {formatShortDate(resolvePinExpiry(grantTarget.pinnedUntil, effectivePinDays, grantForm.pinStartToday))}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Note / Reason (Optional)</label>
                <input
                  value={grantForm.note}
                  onChange={(e) => setGrantForm((prev) => ({ ...prev, note: e.target.value }))}
                  placeholder={grantForm.type === 'Paid' ? 'e.g., Dec renewal verified' : 'e.g., Founding trial / 1-day test'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <button
                type="button"
                disabled={duplicateRefDetected}
                onClick={requestGrantConfirmation}
                className="w-full py-2.5 rounded-xl bg-emerald-600 disabled:bg-slate-300 text-white font-bold"
              >
                {effectiveGrantDays > 0 ? `Review & Confirm (+${effectiveGrantDays} Days)` : `Review & Confirm (Pin +${effectivePinDays}d)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: TAILORED CATEGORY EDITOR ==================== */}
      {editorState && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-end justify-center p-2">
          <div className="w-full bg-white rounded-2xl shadow-xl max-h-[90%] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-[#0B192C] text-white flex items-center justify-between">
              <h3 className="text-xs font-bold">
                {editorState.isNew ? `New Listing (${editorState.data.code})` : `Edit ${editorState.data.code}`}
              </h3>
              <button type="button" onClick={() => setEditorState(null)} className="p-1 text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editorState.data.category}
                    onChange={(e) => updateEditorField('category', e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Area</label>
                  <select
                    value={editorState.data.area}
                    onChange={(e) => updateEditorField('area', e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {AREAS.filter((a) => a !== 'All Areas').map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ad Title</label>
                <input
                  value={editorState.data.title}
                  onChange={(e) => updateEditorField('title', e.target.value)}
                  placeholder="e.g., MT Dorm — Aircon Bedspace"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Seller Name</label>
                  <input
                    value={editorState.data.sellerName}
                    onChange={(e) => updateEditorField('sellerName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Public Mobile #</label>
                  <input
                    value={editorState.data.phone}
                    onChange={(e) => updateEditorField('phone', e.target.value)}
                    placeholder="+639..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Pref</label>
                  <select
                    value={editorState.data.contactPref}
                    onChange={(e) => updateEditorField('contactPref', e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option>Call & SMS</option>
                    <option>SMS Only</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Edits Used (of 3)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={editorState.data.editsUsed}
                    onChange={(e) => updateEditorField('editsUsed', cleanDigits(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Landmark</label>
                <input
                  value={editorState.data.landmark}
                  onChange={(e) => updateEditorField('landmark', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={editorState.data.description}
                  onChange={(e) => updateEditorField('description', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {/* --- CATEGORY-SPECIFIC TAILORED FIELDS --- */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                <p className="text-[11px] font-bold uppercase text-[#0F3D5E]">
                  Tailored {CATEGORY_MAP[editorState.data.category]?.label} Details
                </p>

                {/* RENTALS: MOVE-IN TERMS + MULTI-ROOM TYPES */}
                {editorState.data.category === 'rentals' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Bills Setup</label>
                      <select
                        value={editorState.data.rental.billsSetup}
                        onChange={(e) => updateCategorySub('rental', { billsSetup: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                      >
                        <option>All-In / Free Bills</option>
                        <option>Own Submeter / Excl. Bills</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">Advance (Mos)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0"
                          value={editorState.data.rental.moveInAdvanceMonths}
                          onChange={(e) => updateRentalMoveInField('moveInAdvanceMonths', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">Deposit (Mos)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0"
                          value={editorState.data.rental.moveInDepositMonths}
                          onChange={(e) => updateRentalMoveInField('moveInDepositMonths', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">Utility Dep (₱)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0"
                          value={editorState.data.rental.utilityDeposit}
                          onChange={(e) => updateRentalMoveInField('utilityDeposit', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        Move-In Label <span className="font-normal text-slate-400">(auto-fills, editable)</span>
                      </label>
                      <input
                        value={editorState.data.rental.moveInLabel}
                        onChange={(e) => updateCategorySub('rental', { moveInLabel: e.target.value })}
                        placeholder="e.g., 1 Mo Advance + 1 Mo Deposit"
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-700">Room Types & Slots</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCategorySub('rental', {
                              roomTypes: [
                                ...editorState.data.rental.roomTypes,
                                { id: `r-${Date.now()}`, name: 'New Room Type', price: '4500', slots: '1', status: 'Available' },
                              ],
                            })
                          }
                          className="text-[11px] font-bold text-[#0F3D5E]"
                        >
                          + Add Room
                        </button>
                      </div>
                      <div className="grid grid-cols-12 gap-1 text-[10px] font-semibold text-slate-500 px-0.5">
                        <span className="col-span-5">Room Name</span>
                        <span className="col-span-3">₱ / mo</span>
                        <span className="col-span-2">Slots</span>
                        <span className="col-span-2 text-center">Del</span>
                      </div>
                      {editorState.data.rental.roomTypes.map((rm, idx) => (
                        <div key={rm.id || idx} className="grid grid-cols-12 gap-1 items-center">
                          <input
                            value={rm.name}
                            onChange={(e) => {
                              const next = [...editorState.data.rental.roomTypes];
                              next[idx] = { ...rm, name: e.target.value };
                              updateCategorySub('rental', { roomTypes: next });
                            }}
                            placeholder="Room name"
                            className="col-span-5 px-2 py-1 border border-slate-200 rounded bg-white"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={rm.price}
                            onChange={(e) => {
                              const next = [...editorState.data.rental.roomTypes];
                              next[idx] = { ...rm, price: cleanDigits(e.target.value) };
                              updateCategorySub('rental', { roomTypes: next });
                            }}
                            placeholder="₱/mo"
                            className="col-span-3 px-2 py-1 border border-slate-200 rounded bg-white"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={rm.slots}
                            onChange={(e) => {
                              const cleaned = cleanDigits(e.target.value);
                              const slotsNum = Number(cleaned) || 0;
                              const next = [...editorState.data.rental.roomTypes];
                              next[idx] = {
                                ...rm,
                                slots: cleaned,
                                status: slotsNum === 0 ? 'Full' : slotsNum <= 2 ? 'Few Slots' : 'Available',
                              };
                              updateCategorySub('rental', { roomTypes: next });
                            }}
                            placeholder="0"
                            className="col-span-2 px-1.5 py-1 border border-slate-200 rounded bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateCategorySub('rental', {
                                roomTypes: editorState.data.rental.roomTypes.filter((_, i) => i !== idx),
                              })
                            }
                            className="col-span-2 flex justify-center text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* LAUNDRY */}
                {editorState.data.category === 'laundry' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">₱ / Load</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editorState.data.laundry.ratePerLoad}
                          onChange={(e) => updateCategorySub('laundry', { ratePerLoad: cleanDigits(e.target.value) })}
                          placeholder="160"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">kg / Load</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editorState.data.laundry.kgPerLoad}
                          onChange={(e) => updateCategorySub('laundry', { kgPerLoad: cleanDigits(e.target.value) })}
                          placeholder="7"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">Comforter (₱)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editorState.data.laundry.comforterRate}
                          onChange={(e) => updateCategorySub('laundry', { comforterRate: cleanDigits(e.target.value) })}
                          placeholder="180"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={editorState.data.laundry.shopStatus}
                        onChange={(e) => updateCategorySub('laundry', { shopStatus: e.target.value })}
                        className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      >
                        <option>Accepting Loads</option>
                        <option>Busy Today</option>
                        <option>Closed</option>
                      </select>
                      <input
                        value={editorState.data.laundry.turnaround}
                        onChange={(e) => updateCategorySub('laundry', { turnaround: e.target.value })}
                        placeholder="Turnaround"
                        className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* SERVICES (PLUMBING / AIRCON / TRADES) */}
                {editorState.data.category === 'services' && (
                  <div className="space-y-2">
                    <input
                      value={editorState.data.service.tradeType}
                      onChange={(e) => updateCategorySub('service', { tradeType: e.target.value })}
                      placeholder="Trade (e.g., Plumbing & Aircon)"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Service Rate List</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCategorySub('service', {
                            rateList: [...editorState.data.service.rateList, { id: `s-${Date.now()}`, name: 'New Job', price: '400' }],
                          })
                        }
                        className="text-[11px] font-bold text-[#0F3D5E]"
                      >
                        + Add Job
                      </button>
                    </div>
                    {editorState.data.service.rateList.map((job, idx) => (
                      <div key={job.id || idx} className="grid grid-cols-12 gap-1 items-center">
                        <input
                          value={job.name}
                          onChange={(e) => {
                            const next = [...editorState.data.service.rateList];
                            next[idx] = { ...job, name: e.target.value };
                            updateCategorySub('service', { rateList: next });
                          }}
                          className="col-span-7 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={job.price}
                          onChange={(e) => {
                            const next = [...editorState.data.service.rateList];
                            next[idx] = { ...job, price: cleanDigits(e.target.value) };
                            updateCategorySub('service', { rateList: next });
                          }}
                          placeholder="₱"
                          className="col-span-3 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateCategorySub('service', {
                              rateList: editorState.data.service.rateList.filter((_, i) => i !== idx),
                            })
                          }
                          className="col-span-2 flex justify-center text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* WI-FI & FIBER */}
                {editorState.data.category === 'wifi' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={editorState.data.wifi.provider}
                        onChange={(e) => updateCategorySub('wifi', { provider: e.target.value })}
                        className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      >
                        <option>Converge</option>
                        <option>PLDT</option>
                        <option>Globe</option>
                        <option>Other</option>
                      </select>
                      <input
                        value={editorState.data.wifi.installPromo}
                        onChange={(e) => updateCategorySub('wifi', { installPromo: e.target.value })}
                        placeholder="Install promo"
                        className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Featured Plans</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCategorySub('wifi', {
                            plans: [
                              ...editorState.data.wifi.plans,
                              { id: `w-${Date.now()}`, name: 'Fiber Plan', speed: '150 Mbps', price: '1500', note: 'Unli' },
                            ],
                          })
                        }
                        className="text-[11px] font-bold text-[#0F3D5E]"
                      >
                        + Add Plan
                      </button>
                    </div>
                    {editorState.data.wifi.plans.map((pl, idx) => (
                      <div key={pl.id || idx} className="grid grid-cols-12 gap-1 items-center">
                        <input
                          value={pl.name}
                          onChange={(e) => {
                            const next = [...editorState.data.wifi.plans];
                            next[idx] = { ...pl, name: e.target.value };
                            updateCategorySub('wifi', { plans: next });
                          }}
                          placeholder="Plan"
                          className="col-span-5 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          value={pl.speed}
                          onChange={(e) => {
                            const next = [...editorState.data.wifi.plans];
                            next[idx] = { ...pl, speed: e.target.value };
                            updateCategorySub('wifi', { plans: next });
                          }}
                          placeholder="Mbps"
                          className="col-span-3 px-1.5 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={pl.price}
                          onChange={(e) => {
                            const next = [...editorState.data.wifi.plans];
                            next[idx] = { ...pl, price: cleanDigits(e.target.value) };
                            updateCategorySub('wifi', { plans: next });
                          }}
                          placeholder="₱"
                          className="col-span-2 px-1.5 py-1 border border-slate-200 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateCategorySub('wifi', {
                              plans: editorState.data.wifi.plans.filter((_, i) => i !== idx),
                            })
                          }
                          className="col-span-2 flex justify-center text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* FOOD & MENUS */}
                {editorState.data.category === 'food' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        value={editorState.data.food.shift}
                        onChange={(e) => updateCategorySub('food', { shift: e.target.value })}
                        placeholder="Operating shift"
                        className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => updateCategorySub('food', { isOpen: !editorState.data.food.isOpen })}
                        className={`px-2.5 py-1.5 rounded-lg font-bold ${
                          editorState.data.food.isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {editorState.data.food.isOpen ? 'Open' : 'Closed'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Menu Items</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCategorySub('food', {
                            menu: [...editorState.data.food.menu, { id: `f-${Date.now()}`, name: 'New Meal', price: '100', available: true }],
                          })
                        }
                        className="text-[11px] font-bold text-[#0F3D5E]"
                      >
                        + Add Meal
                      </button>
                    </div>
                    {editorState.data.food.menu.map((item, idx) => (
                      <div key={item.id || idx} className="grid grid-cols-12 gap-1 items-center">
                        <input
                          value={item.name}
                          onChange={(e) => {
                            const next = [...editorState.data.food.menu];
                            next[idx] = { ...item, name: e.target.value };
                            updateCategorySub('food', { menu: next });
                          }}
                          className="col-span-7 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={item.price}
                          onChange={(e) => {
                            const next = [...editorState.data.food.menu];
                            next[idx] = { ...item, price: cleanDigits(e.target.value) };
                            updateCategorySub('food', { menu: next });
                          }}
                          placeholder="₱"
                          className="col-span-3 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateCategorySub('food', {
                              menu: editorState.data.food.menu.filter((_, i) => i !== idx),
                            })
                          }
                          className="col-span-2 flex justify-center text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* MARKETPLACE */}
                {editorState.data.category === 'market' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={editorState.data.price}
                      onChange={(e) => updateEditorField('price', cleanDigits(e.target.value))}
                      placeholder="Price (₱)"
                      className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <select
                      value={editorState.data.market.condition}
                      onChange={(e) => updateCategorySub('market', { condition: e.target.value })}
                      className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option>Brand New</option>
                      <option>Like New</option>
                      <option>Good - Used</option>
                    </select>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={saveEditorListing}
                className="w-full py-2.5 rounded-xl bg-[#0F3D5E] text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                {editorState.isNew ? 'Save New Listing' : 'Save Listing Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: PAYMENT ACKNOWLEDGMENT RECEIPT ==================== */}
      {receiptModal && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full bg-white rounded-2xl shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Payment Acknowledgment
              </h3>
              <button type="button" onClick={() => setReceiptModal(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-xl p-3 whitespace-pre-wrap text-slate-800">
              {buildPaymentReceiptText(receiptModal.tx, receiptModal.listing)}
            </pre>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText(buildPaymentReceiptText(receiptModal.tx, receiptModal.listing), 'Receipt copied!')
                }
                className="py-2 rounded-xl bg-[#0F3D5E] text-white text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: REJECT REF # / ADMIN NOTE ==================== */}
      {noteModal && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full bg-white rounded-2xl shadow-xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                Send Admin Note ({noteModal.ad.code})
              </h3>
              <button type="button" onClick={() => setNoteModal(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-slate-600">
              This note appears directly on the owner&apos;s listing card inside <strong>Owner Login</strong> so they can fix their Ref # or details.
            </p>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Ref # not found in GCash/QR Ph. Please double-check and re-submit.',
                'Duplicate Ref #. Please submit a new valid payment Reference #.',
                'Please add exact landmark & complete rates before approval.',
              ].map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setNoteModal((prev) => ({ ...prev, note: preset }))}
                  className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-amber-100"
                >
                  Quick #{idx + 1}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={noteModal.note}
              onChange={(e) => setNoteModal((prev) => ({ ...prev, note: e.target.value }))}
              placeholder="Write short note for owner (or leave blank to clear note)..."
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F3D5E]"
            />

            <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={noteModal.clearRequest}
                onChange={(e) => setNoteModal((prev) => ({ ...prev, clearRequest: e.target.checked }))}
              />
              <span>Clear submitted Payment Ref # so owner can re-submit</span>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingNote}
                onClick={handleSaveAdminNote}
                className="py-2 rounded-xl bg-amber-600 disabled:bg-slate-400 text-white font-bold"
              >
                {savingNote ? 'Saving...' : 'Send Note to Owner'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: OWNER CLAIM CODE ==================== */}
      {claimModal && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full bg-white rounded-2xl shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#0F3D5E]" />
                Owner Claim Code ({claimModal.code})
              </h3>
              <button type="button" onClick={() => setClaimModal(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Send this 1-time code to the verified owner of <strong>{claimModal.title}</strong> so they can link
              and edit their listing anytime under <strong>Advertise → Owner Login</strong>.
            </p>
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-center space-y-1">
              <p className="text-[10px] font-bold uppercase text-sky-700">1-Time Claim Code</p>
              <p className="text-xl font-mono font-extrabold tracking-widest text-[#0F3D5E]">
                {claimModal.claimCode}
              </p>
              <p className="text-[11px] font-mono text-slate-600">Ad Code: {claimModal.code}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copyText(claimModal.claimCode, `Copied claim code ${claimModal.claimCode}!`)}
                className="py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Code
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `CLARKHUB OWNER ACCESS
Listing: ${claimModal.title}
Ad Code: ${claimModal.code}
Claim Code: ${claimModal.claimCode}

How to edit your ad anytime (unlimited):
1. Open ClarkHub → Advertise → Owner Login
2. Create an account (or Sign In)
3. Enter Ad Code (${claimModal.code}) + Claim Code (${claimModal.claimCode}) under "Claim an Existing Ad".`,
                    'Copied full owner instructions!'
                  )
                }
                className="py-2 rounded-xl bg-[#0F3D5E] text-white text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Handoff Msg
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MANDATORY CONFIRMATION POP-UP ==================== */}
      {confirmState && (
        <div className="absolute inset-0 z-[60] bg-slate-950/70 flex items-center justify-center p-4">
          <div className="w-full bg-white rounded-2xl shadow-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">{confirmState.title}</h3>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
              {confirmState.summaryLines.map((line, i) => (
                <p key={i} className="text-xs text-slate-700">
                  {line}
                </p>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmState.onConfirm}
                className={`py-2 rounded-xl text-white text-xs font-bold ${
                  confirmState.tone === 'red'
                    ? 'bg-red-600'
                    : confirmState.tone === 'amber'
                    ? 'bg-amber-600'
                    : 'bg-emerald-600'
                }`}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
