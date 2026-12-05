// src/components/OwnerPortal.jsx
import React, { useEffect, useState } from 'react';
import {
  UserCheck,
  LogOut,
  Plus,
  Edit3,
  Pause,
  Play,
  KeyRound,
  Check,
  X,
  Clock,
  Pin,
  Trash2,
  ExternalLink,
  AlertCircle,
  CreditCard,
  CheckCircle2,
  MessageSquare,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../utils/supabase';
import { CLARKHUB_CONFIG, CATEGORIES, AREAS } from '../data/config';
import {
  formatShortDate,
  getDaysRemaining,
  getListingLifecycle,
  normalizePhone,
  formatPHP,
  buildSmsHref,
} from '../utils/helpers';

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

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
  if (!ad || !ad.pinned) return false;
  if (!ad.pinnedUntil) return true;
  const end = new Date(`${String(ad.pinnedUntil).slice(0, 10)}T23:59:59`);
  if (Number.isNaN(end.getTime())) return true;
  return Date.now() <= end.getTime();
}

function createBlankDraft() {
  return {
    code: '',
    category: 'rentals',
    title: '',
    area: AREAS[1] || 'Mabiga',
    landmark: '',
    price: '4000',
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
      installPromo: 'Free Modem + Fast Kabit',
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

function hydrateDraft(listing) {
  const base = createBlankDraft();
  const adv = toDigitsString(listing.rental?.moveInAdvanceMonths ?? 1);
  const dep = toDigitsString(listing.rental?.moveInDepositMonths ?? 1);
  const util = toDigitsString(listing.rental?.utilityDeposit ?? 0);

  return {
    ...base,
    ...listing,
    price: toDigitsString(listing.price ?? 4000),
    rental: {
      ...base.rental,
      ...(listing.rental || {}),
      moveInAdvanceMonths: adv,
      moveInDepositMonths: dep,
      utilityDeposit: util,
      moveInLabel: listing.rental?.moveInLabel || buildMoveInLabel(adv, dep, util),
      roomTypes: listing.rental?.roomTypes?.length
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
      ratePerLoad: toDigitsString(listing.laundry?.ratePerLoad ?? 160),
      kgPerLoad: toDigitsString(listing.laundry?.kgPerLoad ?? 7),
      comforterRate: toDigitsString(listing.laundry?.comforterRate ?? 180),
    },
    service: {
      ...base.service,
      ...(listing.service || {}),
      rateList: listing.service?.rateList?.length
        ? listing.service.rateList.map((r) => ({ ...r, price: toDigitsString(r.price) }))
        : base.service.rateList,
    },
    wifi: {
      ...base.wifi,
      ...(listing.wifi || {}),
      plans: listing.wifi?.plans?.length
        ? listing.wifi.plans.map((p) => ({ ...p, price: toDigitsString(p.price) }))
        : base.wifi.plans,
    },
    food: {
      ...base.food,
      ...(listing.food || {}),
      menu: listing.food?.menu?.length
        ? listing.food.menu.map((m) => ({ ...m, price: toDigitsString(m.price) }))
        : base.food.menu,
    },
    market: { ...base.market, ...(listing.market || {}) },
  };
}

export default function OwnerPortal({ config, onListingSaved, onPreviewListing, onNotify }) {
  const cfg = config || CLARKHUB_CONFIG;
  const standardFee = cfg?.pricing?.standardMonthly ?? 100;
  const pinFee = cfg?.pricing?.topPinAddOn ?? 50;

  const PAYMENT_PLANS = [
    {
      id: 'founding',
      label: 'Founding Trial',
      sub: '+30 days (₱0)',
      amountPHP: 0,
      days: 30,
      pinAd: false,
      pinDays: 0,
      requiresRef: false,
    },
    {
      id: 'standard',
      label: 'Standard Pass',
      sub: `+30 days (${formatPHP(standardFee)})`,
      amountPHP: standardFee,
      days: 30,
      pinAd: false,
      pinDays: 0,
      requiresRef: true,
    },
    {
      id: 'pinned',
      label: 'Top Pin Pass',
      sub: `+30d + Pin (${formatPHP(standardFee + pinFee)})`,
      amountPHP: standardFee + pinFee,
      days: 30,
      pinAd: true,
      pinDays: 30,
      requiresRef: true,
    },
    {
      id: 'pin_only',
      label: 'Top Pin Add-On',
      sub: `7d Top Pin (${formatPHP(pinFee)})`,
      amountPHP: pinFee,
      days: 0,
      pinAd: true,
      pinDays: 7,
      requiresRef: true,
    },
  ];

  const [session, setSession] = useState(null);
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [myListings, setMyListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);

  // Claim existing listing state
  const [claimAdCode, setClaimAdCode] = useState('');
  const [claimSecret, setClaimSecret] = useState('');
  const [claiming, setClaiming] = useState(false);

  // Editor modal state
  const [editor, setEditor] = useState(null); // { isNew, data }
  const [saving, setSaving] = useState(false);

  // Payment Ref # submission modal state
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({
    planId: 'standard',
    method: 'QR Ph / GCash',
    refNumber: '',
    ownerNote: '',
  });
  const [submittingPay, setSubmittingPay] = useState(false);

  const notify = (msg) => {
    if (onNotify) onNotify(msg);
  };

  // Watch Supabase Auth session
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data?.session || null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession || null);
    });
    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const loadMyListings = async () => {
    if (!session) return;
    setLoadingListings(true);
    try {
      const { data, error } = await supabase.rpc('owner_get_my_listings');
      if (error) throw error;
      setMyListings(Array.isArray(data) ? data : []);
    } catch (err) {
      notify(err.message || 'Could not load your listings.');
    } finally {
      setLoadingListings(false);
    }
  };

  useEffect(() => {
    if (session) {
      loadMyListings();
    } else {
      setMyListings([]);
    }
  }, [session]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 6) {
      notify('Enter a valid email and a password (at least 6 characters).');
      return;
    }
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        if (data?.session) {
          notify('Owner account created! You are signed in.');
        } else {
          notify('Account created! Please sign in now.');
          setAuthMode('signin');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        notify('Signed in to Owner Portal.');
      }
      setPassword('');
    } catch (err) {
      notify(err.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setEditor(null);
    setPayTarget(null);
    notify('Signed out.');
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (!claimAdCode.trim() || !claimSecret.trim()) {
      notify('Enter both your Ad Code (e.g. CH-101) and 6-character Claim Code.');
      return;
    }
    setClaiming(true);
    try {
      const { data, error } = await supabase.rpc('claim_listing_with_code', {
        p_ad_code: claimAdCode.trim().toUpperCase(),
        p_claim_code: claimSecret.trim().toUpperCase(),
      });
      if (error) throw error;
      if (data?.error) {
        notify(data.error);
        return;
      }
      notify(`Claimed ${claimAdCode.trim().toUpperCase()}! You can now edit it anytime.`);
      setClaimAdCode('');
      setClaimSecret('');
      await loadMyListings();
    } catch (err) {
      notify(err.message || 'Failed to claim listing.');
    } finally {
      setClaiming(false);
    }
  };

  const openPaymentModal = (ad) => {
    const existingReq = ad.paymentRequest;
    const defaultPlan =
      existingReq?.plan || (ad.status === 'pending' ? 'founding' : 'standard');
    setPayTarget(ad);
    setPayForm({
      planId: defaultPlan,
      method: existingReq?.method && existingReq.method !== 'Admin Comp' ? existingReq.method : 'QR Ph / GCash',
      refNumber:
        existingReq?.refNumber && existingReq.refNumber !== 'FOUNDING-TRIAL'
          ? existingReq.refNumber
          : '',
      ownerNote: existingReq?.ownerNote || '',
    });
  };

  const handleSubmitPaymentRequest = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    const chosen = PAYMENT_PLANS.find((p) => p.id === payForm.planId) || PAYMENT_PLANS[1];

    if (chosen.requiresRef && payForm.refNumber.trim().length < 4) {
      notify('Please enter your valid Payment Reference # (min 4 characters).');
      return;
    }

    setSubmittingPay(true);
    try {
      const reqPayload = {
        plan: chosen.id,
        planLabel: chosen.label,
        days: chosen.days,
        pinAd: chosen.pinAd,
        pinDays: chosen.pinDays,
        amountPHP: chosen.amountPHP,
        method: chosen.requiresRef ? payForm.method : 'Founding Trial',
        refNumber: chosen.requiresRef
          ? payForm.refNumber.trim().toUpperCase()
          : 'FOUNDING-TRIAL',
        ownerNote: payForm.ownerNote.trim(),
      };

      const { data, error } = await supabase.rpc('owner_submit_payment_request', {
        p_ad_code: payTarget.code,
        p_request: reqPayload,
      });
      if (error) throw error;
      if (data?.error) {
        notify(data.error);
        return;
      }
      if (data?.listing && onListingSaved) onListingSaved(data.listing);
      setPayTarget(null);
      await loadMyListings();
      notify(`Submitted ${chosen.label} request for ${payTarget.code}! Admin will verify shortly.`);
    } catch (err) {
      notify(err.message || 'Could not submit payment reference.');
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleTogglePause = async (ad) => {
    if (ad.status !== 'active' && ad.status !== 'paused') {
      notify('Only active or paused listings can be toggled.');
      return;
    }
    const nextStatus = ad.status === 'paused' ? 'active' : 'paused';
    try {
      const { data, error } = await supabase.rpc('owner_save_listing', {
        p_listing: { code: ad.code, status: nextStatus },
        p_is_new: false,
      });
      if (error) throw error;
      if (data?.error) {
        notify(data.error);
        return;
      }
      if (data?.listing && onListingSaved) onListingSaved(data.listing);
      await loadMyListings();
      notify(nextStatus === 'paused' ? `Paused ${ad.code}.` : `Resumed ${ad.code}.`);
    } catch (err) {
      notify(err.message || 'Could not update listing status.');
    }
  };

  // Editor state helpers
  const updateField = (field, val) => {
    setEditor((prev) => ({ ...prev, data: { ...prev.data, [field]: val } }));
  };

  const updateSub = (subKey, patch) => {
    setEditor((prev) => ({
      ...prev,
      data: { ...prev.data, [subKey]: { ...prev.data[subKey], ...patch } },
    }));
  };

  const updateMoveIn = (field, rawVal) => {
    const cleaned = cleanDigits(rawVal);
    setEditor((prev) => {
      const nextRental = { ...prev.data.rental, [field]: cleaned };
      nextRental.moveInLabel = buildMoveInLabel(
        nextRental.moveInAdvanceMonths,
        nextRental.moveInDepositMonths,
        nextRental.utilityDeposit
      );
      return { ...prev, data: { ...prev.data, rental: nextRental } };
    });
  };

  const handleSaveEditor = async () => {
    if (!editor) return;
    const draft = editor.data;
    if (!draft.title.trim()) {
      notify('Listing title is required.');
      return;
    }
    const cleanPhone = normalizePhone(draft.phone);
    if (!cleanPhone || cleanPhone.length < 11) {
      notify('Enter a valid PH mobile number (+639...).');
      return;
    }

    const payload = {
      code: draft.code,
      category: draft.category,
      title: draft.title.trim(),
      area: draft.area,
      landmark: draft.landmark.trim(),
      price: Number(draft.price) || 0,
      sellerName: draft.sellerName.trim() || 'Local Advertiser',
      phone: cleanPhone,
      contactPref: draft.contactPref || 'Call & SMS',
      contactHours: draft.contactHours.trim() || '8:00 AM – 8:00 PM',
      description: draft.description.trim(),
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
      const minPrice = rooms.length ? Math.min(...rooms.map((r) => r.price)) : payload.price;
      const adv = Number(draft.rental.moveInAdvanceMonths) || 0;
      const dep = Number(draft.rental.moveInDepositMonths) || 0;
      const util = Number(draft.rental.utilityDeposit) || 0;
      payload.price = minPrice;
      payload.priceLabel = rooms.length > 1 ? `From ${formatPHP(minPrice)}/mo` : `${formatPHP(minPrice)}/mo`;
      payload.rental = {
        ...draft.rental,
        moveInAdvanceMonths: adv,
        moveInDepositMonths: dep,
        utilityDeposit: util,
        moveInLabel: (draft.rental.moveInLabel || '').trim() || buildMoveInLabel(adv, dep, util),
        roomTypes: rooms,
      };
    } else if (draft.category === 'laundry') {
      const rate = Number(draft.laundry.ratePerLoad) || 0;
      const kg = Number(draft.laundry.kgPerLoad) || 7;
      payload.price = rate;
      payload.priceLabel = `${formatPHP(rate)} / ${kg}kg load`;
      payload.laundry = {
        ...draft.laundry,
        ratePerLoad: rate,
        kgPerLoad: kg,
        comforterRate: Number(draft.laundry.comforterRate) || 0,
      };
    } else if (draft.category === 'services') {
      const rates = (draft.service.rateList || [])
        .filter((r) => r.name.trim())
        .map((r) => ({ ...r, name: r.name.trim(), price: Number(r.price) || 0 }));
      const minPrice = rates.length ? Math.min(...rates.map((r) => r.price)) : payload.price;
      payload.price = minPrice;
      payload.priceLabel = `From ${formatPHP(minPrice)} / job`;
      payload.service = { ...draft.service, rateList: rates };
    } else if (draft.category === 'wifi') {
      const plans = (draft.wifi.plans || [])
        .filter((p) => p.name.trim())
        .map((p) => ({ ...p, name: p.name.trim(), price: Number(p.price) || 0 }));
      const minPrice = plans.length ? Math.min(...plans.map((p) => p.price)) : payload.price;
      payload.price = minPrice;
      payload.priceLabel = `From ${formatPHP(minPrice)}/mo`;
      payload.wifi = { ...draft.wifi, plans };
    } else if (draft.category === 'food') {
      const menu = (draft.food.menu || [])
        .filter((m) => m.name.trim())
        .map((m) => ({ ...m, name: m.name.trim(), price: Number(m.price) || 0 }));
      const prices = menu.map((m) => m.price);
      const minP = prices.length ? Math.min(...prices) : payload.price;
      const maxP = prices.length ? Math.max(...prices) : minP;
      payload.price = minP;
      payload.priceLabel = minP === maxP ? formatPHP(minP) : `Meals ${formatPHP(minP)} – ${formatPHP(maxP)}`;
      payload.food = { ...draft.food, menu };
    } else {
      payload.priceLabel = formatPHP(payload.price);
      payload.market = { ...draft.market };
    }

    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('owner_save_listing', {
        p_listing: payload,
        p_is_new: editor.isNew,
      });
      if (error) throw error;
      if (data?.error) {
        notify(data.error);
        return;
      }
      if (data?.listing && onListingSaved) onListingSaved(data.listing);
      const savedListing = data?.listing;
      const wasNew = editor.isNew;
      setEditor(null);
      await loadMyListings();
      if (wasNew && savedListing) {
        notify(`Submitted ${data.code}! Now submit your Payment Ref # or Founding Trial request.`);
        openPaymentModal(savedListing);
      } else {
        notify(`Saved changes to ${data.code}!`);
      }
    } catch (err) {
      notify(err.message || 'Could not save listing.');
    } finally {
      setSaving(false);
    }
  };

  // ==================== VIEW 1: SIGN IN / REGISTER ====================
  if (!session) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5 text-xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0F3D5E] bg-sky-50 px-2.5 py-1 rounded-full">
            <UserCheck className="w-3.5 h-3.5" />
            Owner Self-Service Portal (Free)
          </div>
          <h2 className="text-sm font-extrabold text-slate-900 pt-1">
            {authMode === 'signin' ? 'Sign In to Manage Your Listings' : 'Create Your Owner Account'}
          </h2>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Post new ads, submit your payment Reference # directly on your listing, and edit slots, rooms, or rates anytime—unlimited edits.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setAuthMode('signin')}
            className={`py-1.5 rounded-lg font-bold ${
              authMode === 'signin' ? 'bg-white text-[#0F3D5E] shadow-2xs' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('signup')}
            className={`py-1.5 rounded-lg font-bold ${
              authMode === 'signup' ? 'bg-white text-[#0F3D5E] shadow-2xs' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F3D5E]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Password <span className="font-normal text-slate-400">(min 6 chars)</span>
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F3D5E]"
            />
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-2.5 rounded-xl bg-[#0F3D5E] disabled:bg-slate-400 text-white font-extrabold"
          >
            {authLoading
              ? 'Please wait...'
              : authMode === 'signin'
              ? 'Sign In to Owner Portal'
              : 'Create Account & Continue'}
          </button>
        </form>

        <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-2.5 leading-relaxed">
          <strong>Already have a live ad posted by Admin?</strong> Create an account above, then enter your{' '}
          <span className="font-mono font-bold">Ad Code</span> + <span className="font-mono font-bold">Claim Code</span>{' '}
          inside to link it to your phone.
        </p>

        {/* SUPPORT FALLBACK FOR PASSWORD RESET */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px] text-slate-500">
          <span>Forgot password or need help?</span>
          <div className="flex items-center gap-1.5">
            {cfg?.adminPhone && (
              <a
                href={buildSmsHref(cfg.adminPhone, `CLARKHUB OWNER HELP\nEmail: ${email || '[My Email]'}\nIssue: Forgot password / account assistance`)}
                className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1"
              >
                <MessageSquare className="w-3 h-3" />
                SMS
              </a>
            )}
            {cfg?.adminEmail && (
              <a
                href={`mailto:${cfg.adminEmail}?subject=${encodeURIComponent('ClarkHub Owner Account Help')}`}
                className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1"
              >
                <Mail className="w-3 h-3" />
                Email
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== VIEW 2: LOGGED-IN OWNER DASHBOARD ====================
  const selectedPlanObj = PAYMENT_PLANS.find((p) => p.id === payForm.planId) || PAYMENT_PLANS[1];

  return (
    <div className="space-y-3 text-xs">
      {/* ACCOUNT BAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase text-emerald-700">Owner Signed In</p>
          <p className="text-xs font-extrabold text-slate-900 truncate">{session.user?.email}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={loadMyListings}
            disabled={loadingListings}
            title="Refresh Listings"
            className="p-2 rounded-xl bg-slate-100 text-slate-600"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingListings ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setEditor({ isNew: true, data: createBlankDraft() })}
            className="px-3 py-1.5 rounded-xl bg-[#0F3D5E] text-white font-bold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            New Ad
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className="p-2 rounded-xl bg-slate-100 text-slate-600"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* CLAIM EXISTING LISTING BOX */}
      <form
        onSubmit={handleClaimSubmit}
        className="bg-sky-50/70 border border-sky-200 rounded-2xl p-3 space-y-2"
      >
        <p className="text-[11px] font-extrabold text-[#0F3D5E] flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5" />
          Claim an Existing Ad (Posted by Admin)
        </p>
        <div className="grid grid-cols-12 gap-1.5">
          <input
            value={claimAdCode}
            onChange={(e) => setClaimAdCode(e.target.value)}
            placeholder="CH-101"
            className="col-span-5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-mono uppercase"
          />
          <input
            value={claimSecret}
            onChange={(e) => setClaimSecret(e.target.value)}
            placeholder="Claim Code"
            className="col-span-4 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-mono uppercase"
          />
          <button
            type="submit"
            disabled={claiming}
            className="col-span-3 py-1.5 rounded-xl bg-[#0F3D5E] text-white font-bold"
          >
            {claiming ? '...' : 'Claim'}
          </button>
        </div>
      </form>

      {/* MY LISTINGS LIST */}
      {loadingListings && myListings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-slate-500">
          Loading your listings...
        </div>
      ) : myListings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center space-y-2">
          <p className="font-extrabold text-slate-800">No listings linked to this account yet</p>
          <p className="text-[11px] text-slate-500">
            Tap <strong>+ New Ad</strong> above to submit a listing, or enter your <strong>Ad Code + Claim Code</strong>{' '}
            if Admin already posted your ad.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {myListings.map((ad) => {
            const isPending = ad.status === 'pending';
            const isBlocked = ad.status === 'blocked';
            const life = isPending ? 'pending' : getListingLifecycle(ad);
            const daysLeft = getDaysRemaining(ad.expiresAt);
            const hasSubmittedPay = ad.paymentRequest?.state === 'submitted';

            return (
              <div
                key={ad.code}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="font-mono font-extrabold text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                        {ad.code}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          isPending
                            ? 'bg-amber-100 text-amber-900'
                            : life === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : life === 'expiring'
                            ? 'bg-amber-100 text-amber-800'
                            : life === 'paused'
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {isPending
                          ? 'PENDING APPROVAL'
                          : isBlocked
                          ? 'BLOCKED'
                          : life === 'paused'
                          ? 'PAUSED'
                          : life === 'expired'
                          ? 'EXPIRED'
                          : `LIVE • ${daysLeft}d left`}
                      </span>
                      {isPinActive(ad) && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 inline-flex items-center gap-0.5">
                          <Pin className="w-2.5 h-2.5" />
                          {ad.pinnedUntil ? `Pin → ${formatShortDate(ad.pinnedUntil)}` : 'Pinned'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 mt-1">{ad.title}</h3>
                    <p className="text-[11px] text-slate-500">
                      {ad.area} • {ad.priceLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 rounded-xl px-3 py-1.5">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Valid until: <strong className="text-slate-800">{formatShortDate(ad.expiresAt)}</strong>
                  </span>
                  <span className="text-emerald-700 font-bold">Unlimited Edits</span>
                </div>

                {/* ADMIN NOTE / REJECTION FEEDBACK */}
                {ad.adminNote && (
                  <div className="text-[11px] text-amber-950 bg-amber-50 border border-amber-300 rounded-xl p-2.5 space-y-1.5">
                    <p className="font-extrabold flex items-center gap-1 text-amber-800">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      Admin Note (Action Needed):
                    </p>
                    <p className="leading-relaxed">{ad.adminNote}</p>
                    {!isBlocked && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(ad)}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[10px] font-bold"
                      >
                        Re-Submit Payment Ref #
                      </button>
                    )}
                  </div>
                )}

                {/* SUBMITTED PAYMENT REF STATUS */}
                {hasSubmittedPay && (
                  <div className="text-[11px] text-sky-950 bg-sky-50 border border-sky-200 rounded-xl p-2.5 flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-extrabold text-[#0F3D5E] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        Payment Ref Submitted — Pending Admin Review
                      </p>
                      <p className="text-slate-700">
                        <strong>{ad.paymentRequest.planLabel || ad.paymentRequest.plan}</strong> •{' '}
                        {formatPHP(ad.paymentRequest.amountPHP || 0)} • Ref:{' '}
                        <span className="font-mono font-bold text-[#0F3D5E]">
                          {ad.paymentRequest.refNumber}
                        </span>
                      </p>
                      {ad.paymentRequest.ownerNote && (
                        <p className="text-[10px] text-slate-500">Note: {ad.paymentRequest.ownerNote}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openPaymentModal(ad)}
                      className="shrink-0 px-2 py-1 rounded-lg bg-white border border-sky-200 text-[#0F3D5E] text-[10px] font-bold"
                    >
                      Edit Ref
                    </button>
                  </div>
                )}

                {/* PROMPT TO SUBMIT REF # IF PENDING & NOT YET SUBMITTED */}
                {isPending && !hasSubmittedPay && !ad.adminNote && (
                  <div className="text-[11px] text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <span>
                      <strong>Next step:</strong> Submit your Payment Ref # or Founding Trial request so Admin can approve your ad.
                    </span>
                  </div>
                )}

                {/* PRIMARY ACTION: SUBMIT REF # / RENEW / TOP PIN */}
                {!isBlocked && (
                  <button
                    type="button"
                    onClick={() => openPaymentModal(ad)}
                    className={`w-full py-2 px-3 rounded-xl font-extrabold flex items-center justify-center gap-1.5 ${
                      isPending && !hasSubmittedPay
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    {isPending
                      ? hasSubmittedPay
                        ? 'Update Payment Ref #'
                        : 'Submit Payment Ref # / Activate Ad'
                      : 'Renew (+30d) or Add Top Pin (Ref #)'}
                  </button>
                )}

                {/* SECONDARY ACTIONS */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={isBlocked}
                    onClick={() => setEditor({ isNew: false, data: hydrateDraft(ad) })}
                    className="py-2 px-2 rounded-xl bg-[#0F3D5E] disabled:opacity-40 text-white font-bold flex items-center justify-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Ad
                  </button>

                  <button
                    type="button"
                    disabled={isPending || isBlocked}
                    onClick={() => handleTogglePause(ad)}
                    className="py-2 px-2 rounded-xl bg-slate-100 disabled:opacity-40 text-slate-800 font-bold flex items-center justify-center gap-1"
                  >
                    {ad.status === 'paused' ? (
                      <>
                        <Play className="w-3.5 h-3.5 text-emerald-600" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        Pause
                      </>
                    )}
                  </button>

                  {onPreviewListing && (
                    <button
                      type="button"
                      onClick={() => onPreviewListing(ad)}
                      className="py-2 px-2 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Preview
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DIRECT ADMIN FALLBACK FOOTER */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-2 text-[11px] text-slate-600">
        <span>Need account help or have a dispute?</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {cfg?.adminPhone && (
            <a
              href={buildSmsHref(cfg.adminPhone, `CLARKHUB OWNER SUPPORT\nAccount: ${session.user?.email}\nMessage: `)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 font-bold inline-flex items-center gap-1"
            >
              <MessageSquare className="w-3 h-3 text-emerald-600" />
              SMS Admin
            </a>
          )}
          {cfg?.adminEmail && (
            <a
              href={`mailto:${cfg.adminEmail}?subject=${encodeURIComponent(`ClarkHub Support: ${session.user?.email}`)}`}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 font-bold inline-flex items-center gap-1"
            >
              <Mail className="w-3 h-3 text-[#0F3D5E]" />
              Email
            </a>
          )}
        </div>
      </div>

      {/* ==================== MODAL: SUBMIT PAYMENT REF # / ACTIVATE / RENEW ==================== */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end justify-center p-2">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-[#0B192C] text-white flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[11px] text-emerald-300 font-mono font-bold">{payTarget.code}</p>
                <h3 className="text-xs font-bold truncate">Submit Payment Reference #</h3>
              </div>
              <button type="button" onClick={() => setPayTarget(null)} className="p-1 text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPaymentRequest} className="p-4 overflow-y-auto space-y-3 text-xs">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1 text-[11px] text-emerald-950">
                <p className="font-extrabold text-emerald-900">
                  Pay via QR Ph / GCash ({cfg?.qrPhAccountName || 'ClarkHub Admin'})
                </p>
                <p className="leading-relaxed">
                  Send payment first (or choose <strong>Founding Trial</strong> for ₱0), then enter your exact{' '}
                  <strong>Reference #</strong> below. Admin verifies and activates directly from your listing.
                </p>
                {cfg?.adminPhone && (
                  <p className="font-mono font-bold text-emerald-800">GCash / Admin #: {cfg.adminPhone}</p>
                )}
              </div>

              {/* PLAN SELECTOR */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">Select Plan / Add-On</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PAYMENT_PLANS.map((p) => {
                    const active = payForm.planId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPayForm((prev) => ({ ...prev, planId: p.id }))}
                        className={`text-left p-2.5 rounded-xl border transition ${
                          active
                            ? 'bg-sky-50 border-[#0F3D5E] ring-1 ring-[#0F3D5E]'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold text-slate-900">{p.label}</p>
                        <p className="text-[10px] font-semibold text-[#0F3D5E] mt-0.5">{p.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedPlanObj.requiresRef && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                    <select
                      value={payForm.method}
                      onChange={(e) => setPayForm((prev) => ({ ...prev, method: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option>QR Ph / GCash</option>
                      <option>Maya / Bank</option>
                      <option>Cash</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Payment Reference # <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      value={payForm.refNumber}
                      onChange={(e) => setPayForm((prev) => ({ ...prev, refNumber: e.target.value }))}
                      placeholder="e.g., GC-889120 or 00192837465"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:border-[#0F3D5E]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Short Note to Admin (Optional)</label>
                <input
                  value={payForm.ownerNote}
                  onChange={(e) => setPayForm((prev) => ({ ...prev, ownerNote: e.target.value }))}
                  placeholder="e.g., Sent via GCash under Maria C."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={submittingPay}
                className="w-full py-2.5 rounded-xl bg-emerald-600 disabled:bg-slate-400 text-white font-extrabold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                {submittingPay
                  ? 'Submitting...'
                  : selectedPlanObj.requiresRef
                  ? `Submit Ref # for Verification (${formatPHP(selectedPlanObj.amountPHP)})`
                  : 'Request Founding Trial Activation (₱0)'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== OWNER SELF-EDIT / NEW AD MODAL ==================== */}
      {editor && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end justify-center p-2">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-[#0B192C] text-white flex items-center justify-between">
              <h3 className="text-xs font-bold">
                {editor.isNew ? 'Submit New Listing' : `Edit ${editor.data.code} (Unlimited Edits)`}
              </h3>
              <button type="button" onClick={() => setEditor(null)} className="p-1 text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editor.data.category}
                    onChange={(e) => updateField('category', e.target.value)}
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
                    value={editor.data.area}
                    onChange={(e) => updateField('area', e.target.value)}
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
                <label className="block font-semibold text-slate-700 mb-1">Listing Title</label>
                <input
                  value={editor.data.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="e.g., MT Dorm — Aircon Bedspace & Solo Rooms"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Seller / Caretaker</label>
                  <input
                    value={editor.data.sellerName}
                    onChange={(e) => updateField('sellerName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Public Mobile #</label>
                  <input
                    value={editor.data.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+639..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Preference</label>
                  <select
                    value={editor.data.contactPref}
                    onChange={(e) => updateField('contactPref', e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option>Call & SMS</option>
                    <option>SMS Only</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Hours</label>
                  <input
                    value={editor.data.contactHours}
                    onChange={(e) => updateField('contactHours', e.target.value)}
                    placeholder="8:00 AM – 8:00 PM"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nearest Landmark</label>
                <input
                  value={editor.data.landmark}
                  onChange={(e) => updateField('landmark', e.target.value)}
                  placeholder="e.g., 5 mins to Clark Mabalacat Gate"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editor.data.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {/* CATEGORY-SPECIFIC FIELDS */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                <p className="text-[11px] font-bold uppercase text-[#0F3D5E]">
                  {CATEGORY_MAP[editor.data.category]?.label} Rates & Availability
                </p>

                {editor.data.category === 'rentals' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Bills Setup</label>
                      <select
                        value={editor.data.rental.billsSetup}
                        onChange={(e) => updateSub('rental', { billsSetup: e.target.value })}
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
                          value={editor.data.rental.moveInAdvanceMonths}
                          onChange={(e) => updateMoveIn('moveInAdvanceMonths', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">Deposit (Mos)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0"
                          value={editor.data.rental.moveInDepositMonths}
                          onChange={(e) => updateMoveIn('moveInDepositMonths', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">Utility Dep (₱)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0"
                          value={editor.data.rental.utilityDeposit}
                          onChange={(e) => updateMoveIn('utilityDeposit', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Move-In Terms Label</label>
                      <input
                        value={editor.data.rental.moveInLabel}
                        onChange={(e) => updateSub('rental', { moveInLabel: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-700">Room Types & Slots</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSub('rental', {
                              roomTypes: [
                                ...editor.data.rental.roomTypes,
                                { id: `r-${Date.now()}`, name: 'New Room', price: '4500', slots: '1', status: 'Available' },
                              ],
                            })
                          }
                          className="text-[11px] font-bold text-[#0F3D5E]"
                        >
                          + Add Room
                        </button>
                      </div>
                      <div className="grid grid-cols-12 gap-1 text-[10px] font-semibold text-slate-500">
                        <span className="col-span-5">Room</span>
                        <span className="col-span-3">₱ / mo</span>
                        <span className="col-span-2">Slots</span>
                        <span className="col-span-2 text-center">Del</span>
                      </div>
                      {editor.data.rental.roomTypes.map((rm, idx) => (
                        <div key={rm.id || idx} className="grid grid-cols-12 gap-1 items-center">
                          <input
                            value={rm.name}
                            onChange={(e) => {
                              const next = [...editor.data.rental.roomTypes];
                              next[idx] = { ...rm, name: e.target.value };
                              updateSub('rental', { roomTypes: next });
                            }}
                            className="col-span-5 px-2 py-1 border border-slate-200 rounded bg-white"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={rm.price}
                            onChange={(e) => {
                              const next = [...editor.data.rental.roomTypes];
                              next[idx] = { ...rm, price: cleanDigits(e.target.value) };
                              updateSub('rental', { roomTypes: next });
                            }}
                            className="col-span-3 px-2 py-1 border border-slate-200 rounded bg-white"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={rm.slots}
                            onChange={(e) => {
                              const next = [...editor.data.rental.roomTypes];
                              next[idx] = { ...rm, slots: cleanDigits(e.target.value) };
                              updateSub('rental', { roomTypes: next });
                            }}
                            className="col-span-2 px-1.5 py-1 border border-slate-200 rounded bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSub('rental', {
                                roomTypes: editor.data.rental.roomTypes.filter((_, i) => i !== idx),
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

                {editor.data.category === 'laundry' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">₱ / Load</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editor.data.laundry.ratePerLoad}
                          onChange={(e) => updateSub('laundry', { ratePerLoad: cleanDigits(e.target.value) })}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">kg / Load</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editor.data.laundry.kgPerLoad}
                          onChange={(e) => updateSub('laundry', { kgPerLoad: cleanDigits(e.target.value) })}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">Comforter (₱)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editor.data.laundry.comforterRate}
                          onChange={(e) => updateSub('laundry', { comforterRate: cleanDigits(e.target.value) })}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                    <select
                      value={editor.data.laundry.shopStatus}
                      onChange={(e) => updateSub('laundry', { shopStatus: e.target.value })}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option>Accepting Loads</option>
                      <option>Busy Today</option>
                      <option>Closed</option>
                    </select>
                  </div>
                )}

                {editor.data.category === 'services' && (
                  <div className="space-y-2">
                    <input
                      value={editor.data.service.tradeType}
                      onChange={(e) => updateSub('service', { tradeType: e.target.value })}
                      placeholder="Trade (e.g., Plumbing & Aircon)"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Service Rates</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSub('service', {
                            rateList: [...editor.data.service.rateList, { id: `s-${Date.now()}`, name: 'New Job', price: '400' }],
                          })
                        }
                        className="text-[11px] font-bold text-[#0F3D5E]"
                      >
                        + Add Job
                      </button>
                    </div>
                    {editor.data.service.rateList.map((job, idx) => (
                      <div key={job.id || idx} className="grid grid-cols-12 gap-1 items-center">
                        <input
                          value={job.name}
                          onChange={(e) => {
                            const next = [...editor.data.service.rateList];
                            next[idx] = { ...job, name: e.target.value };
                            updateSub('service', { rateList: next });
                          }}
                          className="col-span-7 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={job.price}
                          onChange={(e) => {
                            const next = [...editor.data.service.rateList];
                            next[idx] = { ...job, price: cleanDigits(e.target.value) };
                            updateSub('service', { rateList: next });
                          }}
                          className="col-span-3 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSub('service', {
                              rateList: editor.data.service.rateList.filter((_, i) => i !== idx),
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

                {editor.data.category === 'wifi' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={editor.data.wifi.provider}
                        onChange={(e) => updateSub('wifi', { provider: e.target.value })}
                        className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      >
                        <option>Converge</option>
                        <option>PLDT</option>
                        <option>Globe</option>
                        <option>Other</option>
                      </select>
                      <input
                        value={editor.data.wifi.installPromo}
                        onChange={(e) => updateSub('wifi', { installPromo: e.target.value })}
                        placeholder="Install promo"
                        className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Fiber Plans</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSub('wifi', {
                            plans: [
                              ...editor.data.wifi.plans,
                              { id: `w-${Date.now()}`, name: 'Fiber Plan', speed: '150 Mbps', price: '1500', note: 'Unli' },
                            ],
                          })
                        }
                        className="text-[11px] font-bold text-[#0F3D5E]"
                      >
                        + Add Plan
                      </button>
                    </div>
                    {editor.data.wifi.plans.map((pl, idx) => (
                      <div key={pl.id || idx} className="grid grid-cols-12 gap-1 items-center">
                        <input
                          value={pl.name}
                          onChange={(e) => {
                            const next = [...editor.data.wifi.plans];
                            next[idx] = { ...pl, name: e.target.value };
                            updateSub('wifi', { plans: next });
                          }}
                          className="col-span-5 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          value={pl.speed}
                          onChange={(e) => {
                            const next = [...editor.data.wifi.plans];
                            next[idx] = { ...pl, speed: e.target.value };
                            updateSub('wifi', { plans: next });
                          }}
                          className="col-span-3 px-1.5 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={pl.price}
                          onChange={(e) => {
                            const next = [...editor.data.wifi.plans];
                            next[idx] = { ...pl, price: cleanDigits(e.target.value) };
                            updateSub('wifi', { plans: next });
                          }}
                          className="col-span-2 px-1.5 py-1 border border-slate-200 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSub('wifi', {
                              plans: editor.data.wifi.plans.filter((_, i) => i !== idx),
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

                {editor.data.category === 'food' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        value={editor.data.food.shift}
                        onChange={(e) => updateSub('food', { shift: e.target.value })}
                        placeholder="Operating shift"
                        className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => updateSub('food', { isOpen: !editor.data.food.isOpen })}
                        className={`px-2.5 py-1.5 rounded-lg font-bold ${
                          editor.data.food.isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {editor.data.food.isOpen ? 'Open' : 'Closed'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Menu Items</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSub('food', {
                            menu: [...editor.data.food.menu, { id: `f-${Date.now()}`, name: 'New Meal', price: '100', available: true }],
                          })
                        }
                        className="text-[11px] font-bold text-[#0F3D5E]"
                      >
                        + Add Meal
                      </button>
                    </div>
                    {editor.data.food.menu.map((item, idx) => (
                      <div key={item.id || idx} className="grid grid-cols-12 gap-1 items-center">
                        <input
                          value={item.name}
                          onChange={(e) => {
                            const next = [...editor.data.food.menu];
                            next[idx] = { ...item, name: e.target.value };
                            updateSub('food', { menu: next });
                          }}
                          className="col-span-7 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={item.price}
                          onChange={(e) => {
                            const next = [...editor.data.food.menu];
                            next[idx] = { ...item, price: cleanDigits(e.target.value) };
                            updateSub('food', { menu: next });
                          }}
                          className="col-span-3 px-2 py-1 border border-slate-200 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSub('food', {
                              menu: editor.data.food.menu.filter((_, i) => i !== idx),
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

                {editor.data.category === 'market' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={editor.data.price}
                      onChange={(e) => updateField('price', cleanDigits(e.target.value))}
                      placeholder="Price (₱)"
                      className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <select
                      value={editor.data.market.condition}
                      onChange={(e) => updateSub('market', { condition: e.target.value })}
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
                disabled={saving}
                onClick={handleSaveEditor}
                className="w-full py-2.5 rounded-xl bg-[#0F3D5E] disabled:bg-slate-400 text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saving...' : editor.isNew ? 'Submit Listing & Continue to Payment' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
