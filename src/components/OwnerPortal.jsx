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
} from 'lucide-react';
import { supabase } from '../utils/supabase';
import { CATEGORIES, AREAS } from '../data/config';
import {
  formatShortDate,
  getDaysRemaining,
  getListingLifecycle,
  normalizePhone,
  formatPHP,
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

export default function OwnerPortal({ onListingSaved, onPreviewListing, onNotify }) {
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
      setEditor(null);
      await loadMyListings();
      notify(
        editor.isNew
          ? `Submitted ${data.code}! Send payment/receipt in Inbox so Admin can approve it.`
          : `Saved changes to ${data.code}!`
      );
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
            Edit prices, update available slots/rooms, or pause your listing anytime—unlimited edits after Admin approval.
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
      </div>
    );
  }

  // ==================== VIEW 2: LOGGED-IN OWNER DASHBOARD ====================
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
      {loadingListings ? (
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
            const life = isPending ? 'pending' : getListingLifecycle(ad);
            const daysLeft = getDaysRemaining(ad.expiresAt);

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
                          : life === 'paused'
                          ? 'PAUSED'
                          : life === 'expired'
                          ? 'EXPIRED'
                          : `LIVE • ${daysLeft}d left`}
                      </span>
                      {ad.pinned && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 inline-flex items-center gap-0.5">
                          <Pin className="w-2.5 h-2.5" />
                          Pinned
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

                {isPending && (
                  <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Submitted! Message <strong>{ad.code}</strong> in the <strong>Inbox</strong> tab with your payment
                      ref (or Founding Trial request) to go live.
                    </span>
                  </p>
                )}

                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setEditor({ isNew: false, data: hydrateDraft(ad) })}
                    className="py-2 px-2 rounded-xl bg-[#0F3D5E] text-white font-bold flex items-center justify-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Ad
                  </button>

                  <button
                    type="button"
                    disabled={isPending || ad.status === 'blocked'}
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
                {saving ? 'Saving...' : editor.isNew ? 'Submit Listing' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
