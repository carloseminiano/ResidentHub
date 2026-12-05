// src/components/AdvertiseTab.jsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Megaphone,
  Search,
  CheckCircle2,
  Clock,
  Copy,
  MessageSquare,
  Mail,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Edit3,
  Trash2,
  Sparkles,
  FileText,
  UserCheck,
} from 'lucide-react';
import { CATEGORIES, AREAS } from '../data/config';
import OwnerPortal from './OwnerPortal';
import {
  formatShortDate,
  getDaysRemaining,
  getListingLifecycle,
  buildSmsHref,
  formatPHP,
} from '../utils/helpers';

// Mobile-friendly numeric sanitizer: allows clearing to '' and typing over '0' cleanly
const cleanDigits = (val) => String(val ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');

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

const PLANS = [
  {
    id: 'founding',
    label: 'Founding Trial',
    priceText: '₱0 / 30d',
    detail: 'First 30 days free for early Pampanga sellers',
  },
  {
    id: 'standard',
    label: 'Standard Pass',
    priceText: '₱100 / 30d',
    detail: '1 active ad + up to 3 free edits',
  },
  {
    id: 'pinned',
    label: 'Top Pin Pass',
    priceText: '₱150 / 30d',
    detail: 'Standard Pass + pinned above category',
  },
];

export default function AdvertiseTab({
  allListings = [],
  config,
  initialCategory = 'rentals',
  onListingSaved,
  onPreviewListing,
  onOpenPrivacy,
  onNotify,
}) {
  const [subTab, setSubTab] = useState('post'); // 'post' | 'owner' | 'track'

  // --- CHECK MY AD STATE ---
  const [lookupInput, setLookupInput] = useState('');
  const [trackedCode, setTrackedCode] = useState('');

  // --- AD SUBMISSION BUILDER STATE ---
  const [planId, setPlanId] = useState('founding');
  const [category, setCategory] = useState(initialCategory || 'rentals');
  const [area, setArea] = useState(AREAS[1] || 'Mabiga');
  const [title, setTitle] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactPref, setContactPref] = useState('Call & SMS');
  const [landmark, setLandmark] = useState('');
  const [extraField1, setExtraField1] = useState('');
  const [extraField2, setExtraField2] = useState('');
  const [billsSetup, setBillsSetup] = useState('All-In / Free Bills');
  const [moveInAdvanceMonths, setMoveInAdvanceMonths] = useState('1');
  const [moveInDepositMonths, setMoveInDepositMonths] = useState('1');
  const [utilityDeposit, setUtilityDeposit] = useState('0');
  const [agreedRules, setAgreedRules] = useState(false);

  useEffect(() => {
    if (initialCategory) setCategory(initialCategory);
  }, [initialCategory]);

  // Lookup matching listing (including expired/paused so owners see exact status)
  const trackedListing = useMemo(() => {
    const clean = trackedCode.trim().toLowerCase();
    if (!clean) return null;
    return allListings.find((ad) => ad.code.toLowerCase() === clean) || 'NOT_FOUND';
  }, [trackedCode, allListings]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    setTrackedCode(lookupInput.trim().toUpperCase());
  };

  const copyText = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(msg);
    } catch {
      onNotify('Copy failed — please copy manually.');
    }
  };

  const handleCopyAdShareLink = (code) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('ad', code);
      copyText(url.toString(), `Copied direct link for ${code}!`);
    } catch {
      copyText(code, `Copied code ${code}!`);
    }
  };

  // Tailored placeholder prompts per category
  const categoryPrompts = useMemo(() => {
    switch (category) {
      case 'rentals':
        return {
          f1Label: 'Room Types & Monthly Rates',
          f1Placeholder: 'e.g., Upper Deck ₱4,000 (3 slots), Solo Room ₱6,500 (1 slot)',
          f2Label: 'Amenities / House Rules (Optional)',
          f2Placeholder: 'e.g., 24/7 No curfew, Aircon, Fiber Wi-Fi, CCTV',
        };
      case 'laundry':
        return {
          f1Label: 'Rate per Load & Comforter Price',
          f1Placeholder: 'e.g., ₱160 / 7kg wash-dry-fold, Comforter ₱180',
          f2Label: 'Pickup Coverage & Turnaround',
          f2Placeholder: 'e.g., Free pickup in Mabiga & Dau • Same-day / 24hrs',
        };
      case 'services':
        return {
          f1Label: 'Trade & Base Service Rate List',
          f1Placeholder: 'e.g., Plumbing leak fix ₱350, Window AC clean ₱500',
          f2Label: 'Covered Areas & Hours',
          f2Placeholder: 'e.g., Home service Mabiga, Dau, Balibago • 7AM–9PM',
        };
      case 'wifi':
        return {
          f1Label: 'Provider & Featured Fiber Plans',
          f1Placeholder: 'e.g., Converge Surf2Sawa ₱700, FiberX 1500 (200 Mbps)',
          f2Label: 'Install Promo & Covered Barangays',
          f2Placeholder: 'e.g., Free modem + port check • Mabiga, Dau, Balibago',
        };
      case 'food':
        return {
          f1Label: 'Fixed Regular Menu & Prices',
          f1Placeholder: 'e.g., Tapsilog ₱110, Sisig ₱125, Iced Coffee ₱65',
          f2Label: 'Operating Shift & Delivery',
          f2Placeholder: 'e.g., Graveyard 6PM–6AM • Free nearby dorms / Maxim',
        };
      default:
        return {
          f1Label: 'Price & Condition',
          f1Placeholder: 'e.g., ₱2,400 • Like New (with 3-day test)',
          f2Label: 'Meetup Point / Delivery',
          f2Placeholder: 'e.g., SM City Clark / Main Gate meetup',
        };
    }
  }, [category]);

  const moveInPreview = useMemo(
    () => buildMoveInLabel(moveInAdvanceMonths, moveInDepositMonths, utilityDeposit),
    [moveInAdvanceMonths, moveInDepositMonths, utilityDeposit]
  );

  // Compose clean, structured submission text for SMS / Email / Copy
  const composedSubmission = useMemo(() => {
    const selectedPlan = PLANS.find((p) => p.id === planId) || PLANS[0];
    const catObj = CATEGORIES.find((c) => c.id === category);
    const lines = [
      `CLARKHUB AD SUBMISSION (${selectedPlan.label} — ${selectedPlan.priceText})`,
      `Category: ${catObj?.label || category}`,
      `Area: ${area}`,
      `Ad Title: ${title.trim() || '[Enter Title]'}`,
      `Seller Name: ${sellerName.trim() || '[Enter Name]'}`,
      `Public Mobile #: ${phone.trim() || '[09XX-XXX-XXXX]'} (${contactPref})`,
      `Landmark: ${landmark.trim() || '[Nearest Gate / Street]'}`,
      `${categoryPrompts.f1Label}: ${extraField1.trim() || '[Enter Rates/Details]'}`,
    ];

    if (category === 'rentals') {
      lines.push(`Bills Setup: ${billsSetup}`);
      lines.push(`Move-In Terms: ${moveInPreview}`);
    }

    lines.push(`${categoryPrompts.f2Label}: ${extraField2.trim() || '[Enter Terms/Hours]'}`);
    lines.push(`Policy: Confirmed no prohibited items & non-refundable once live.`);
    return lines.join('\n');
  }, [
    planId,
    category,
    area,
    title,
    sellerName,
    phone,
    contactPref,
    landmark,
    extraField1,
    extraField2,
    billsSetup,
    moveInPreview,
    categoryPrompts,
  ]);

  const lifecycleMeta = (ad) => {
    const life = getListingLifecycle(ad);
    const days = getDaysRemaining(ad.expiresAt);
    if (life === 'active') return { label: `ACTIVE • ${days} days left`, cls: 'bg-emerald-100 text-emerald-800' };
    if (life === 'expiring') return { label: `EXPIRING SOON • ${days} day(s) left`, cls: 'bg-amber-100 text-amber-900' };
    if (life === 'paused') return { label: 'PAUSED BY ADMIN', cls: 'bg-slate-200 text-slate-700' };
    if (life === 'blocked') return { label: 'REMOVED / BLOCKED', cls: 'bg-red-100 text-red-700' };
    return { label: 'EXPIRED (HIDDEN FROM EXPLORE)', cls: 'bg-red-50 text-red-700 border border-red-200' };
  };

  const canSendSubmission = agreedRules && title.trim().length > 0 && phone.trim().length >= 10;

  return (
    <div className="p-3.5 space-y-3.5 pb-12">
      {/* SEGMENTED SWITCHER: POST AD | OWNER LOGIN | CHECK AD */}
      <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => setSubTab('post')}
          className={`py-2 px-1 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition ${
            subTab === 'post' ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-slate-600'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5 shrink-0" />
          <span>Post Ad</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('owner')}
          className={`py-2 px-1 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition ${
            subTab === 'owner' ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-slate-600'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Owner Login</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('track')}
          className={`py-2 px-1 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition ${
            subTab === 'track' ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-slate-600'
          }`}
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span>Check Ad</span>
        </button>
      </div>

      {/* ==================== SUB-TAB 0: OWNER SELF-SERVICE PORTAL ==================== */}
      {subTab === 'owner' && (
        <OwnerPortal
          config={config}
          onListingSaved={onListingSaved}
          onPreviewListing={onPreviewListing}
          onNotify={onNotify}
        />
      )}

      {/* ==================== SUB-TAB 1: ZERO-LOGIN CHECK MY AD ==================== */}
      {subTab === 'track' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Zero-Login Ad Status Tracker</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Enter your Ad Code (e.g., <span className="font-mono font-bold">CH-101</span>) to check live
                expiry, remaining edits, or request an update via SMS.
              </p>
            </div>

            <form onSubmit={handleLookupSubmit} className="flex gap-2">
              <input
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Enter Ad Code (CH-101)"
                className="flex-1 px-3 py-2 text-xs font-mono uppercase border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F3D5E]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0F3D5E] text-white text-xs font-bold"
              >
                Check
              </button>
            </form>

            {/* QUICK SAMPLE CODES */}
            <div className="flex items-center flex-wrap gap-1.5 text-[10px]">
              <span className="text-slate-400">Try sample:</span>
              {['CH-101', 'CH-102', 'CH-105', 'CH-109'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setLookupInput(sample);
                    setTrackedCode(sample);
                  }}
                  className="font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 hover:bg-sky-100 hover:text-[#0F3D5E]"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          {trackedListing === 'NOT_FOUND' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center text-xs text-amber-900">
              No listing found for <strong className="font-mono">{trackedCode}</strong>. Check your text
              acknowledgment for the exact code.
            </div>
          )}

          {trackedListing && trackedListing !== 'NOT_FOUND' && (() => {
            const meta = lifecycleMeta(trackedListing);
            const editsLeft = Math.max(
              0,
              (config.pricing.freeEditsPerCycle || 3) - (trackedListing.editsUsed || 0)
            );
            const editSms = `EDIT REQUEST [${trackedListing.code}]\nListing: ${trackedListing.title}\nChange requested: [Describe price, slot, or detail update]\n(Sent from registered listing number)`;
            const renewSms = `RENEW AD [${trackedListing.code}]\nListing: ${trackedListing.title}\nPlan: ₱${config.pricing.standardMonthly} / 30 Days (or ₱${config.pricing.standardMonthly + config.pricing.topPinAddOn} w/ Top Pin)\nPayment Ref #: [Paste QR Ph / GCash Ref]`;
            const removeSms = `MARK FULL / REMOVE [${trackedListing.code}]\nListing: ${trackedListing.title}\nPlease hide/remove my listing early.`;

            return (
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3 shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full ${meta.cls}`}>
                      {meta.label}
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900 mt-1.5">{trackedListing.title}</h3>
                    <p className="text-[11px] text-slate-500">
                      {trackedListing.code} • {trackedListing.area} • {trackedListing.priceLabel}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px]">
                  <div>
                    <p className="text-[10px] text-slate-400">Published</p>
                    <p className="font-bold text-slate-800">{formatShortDate(trackedListing.publishedAt)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Expires</p>
                    <p className="font-bold text-slate-800">{formatShortDate(trackedListing.expiresAt)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Free Edits</p>
                    <p className="font-bold text-emerald-700">
                      {editsLeft} of {config.pricing.freeEditsPerCycle} left
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 bg-sky-50/70 border border-sky-100 rounded-xl px-3 py-2">
                  <strong>Lead Tracker Tip:</strong> Every resident SMS from ClarkHub starts with{' '}
                  <span className="font-mono font-bold text-[#0F3D5E]">[{trackedListing.code}]</span> so you can
                  track inquiries straight inside your phone inbox.
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onPreviewListing(trackedListing)}
                    className="py-2 px-3 rounded-xl bg-[#0F3D5E] text-white font-bold flex items-center justify-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Preview Ad
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyAdShareLink(trackedListing.code)}
                    className="py-2 px-3 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Link
                  </button>
                  <a
                    href={buildSmsHref(config.adminPhone, editSms)}
                    className="py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex items-center justify-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Request Edit
                  </a>
                  <a
                    href={buildSmsHref(config.adminPhone, renewSms)}
                    className="py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold flex items-center justify-center gap-1"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Renew (+30d)
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => setSubTab('owner')}
                  className="w-full py-2 rounded-xl bg-sky-50 border border-sky-200 text-[#0F3D5E] text-[11px] font-bold flex items-center justify-center gap-1"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Are you the owner? Sign in to edit slots & rates anytime
                </button>

                <a
                  href={buildSmsHref(config.adminPhone, removeSms)}
                  className="w-full py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[11px] font-bold flex items-center justify-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Mark Full / Sold / Remove Early (Free)
                </a>
              </div>
            );
          })()}
        </div>
      )}

      {/* ==================== SUB-TAB 2: ADVERTISE BUILDER (₱100/MO) ==================== */}
      {subTab === 'post' && (
        <div className="space-y-3">
          {/* HERO RATE BANNER */}
          <div className="bg-gradient-to-br from-[#0F3D5E] to-[#0B192C] text-white rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              Zero Passwords • Zero Government IDs • Zero Commission
            </div>
            <h2 className="text-sm font-extrabold leading-snug">
              Post Your Clark / Mabalacat / Angeles Listing
            </h2>
            <p className="text-[11px] text-sky-200 leading-relaxed">
              Reach Clark BPO workers & students directly on SMS. Listings auto-expire on Day 31 — no hidden
              subscriptions or referral cuts.
            </p>
            <button
              type="button"
              onClick={() => setSubTab('owner')}
              className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-white"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-300" />
              Have an Owner Account? Sign in for unlimited edits
            </button>
          </div>

          {/* 3 SIMPLE PLAN CARDS */}
          <div className="grid grid-cols-3 gap-1.5">
            {PLANS.map((p) => {
              const active = planId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanId(p.id)}
                  className={`text-left p-2.5 rounded-xl border transition ${
                    active
                      ? 'bg-sky-50 border-[#0F3D5E] ring-1 ring-[#0F3D5E]'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <p className="text-[10px] font-bold text-slate-500">{p.label}</p>
                  <p className="text-xs font-extrabold text-[#0F3D5E] mt-0.5">{p.priceText}</p>
                  <p className="text-[10px] text-slate-500 leading-tight mt-1">{p.detail}</p>
                </button>
              );
            })}
          </div>

          {/* TAILORED AD FORM */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3 text-xs">
            <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#0F3D5E]" />
              Build Your Ad Details
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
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
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Area</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  {AREAS.filter((a) => a !== 'All Areas').map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Listing / Business Title <span className="text-red-500">*</span>
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sunrise Dorm — Aircon Bedspace & Solo Rooms"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Seller / Caretaker</label>
                <input
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="e.g., Ate Ana"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Public Mobile # <span className="text-red-500">*</span>
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09XX-XXX-XXXX"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Contact Preference</label>
                <select
                  value={contactPref}
                  onChange={(e) => setContactPref(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option>Call & SMS</option>
                  <option>SMS Only</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nearest Landmark</label>
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g., 5 mins to Dau Gate"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            {/* CATEGORY-SPECIFIC DETAILS */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#0F3D5E]">
                Tailored Details for {CATEGORIES.find((c) => c.id === category)?.label}
              </p>

              {category === 'rentals' && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Bills Setup</label>
                    <select
                      value={billsSetup}
                      onChange={(e) => setBillsSetup(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      <option>All-In / Free Bills</option>
                      <option>Own Submeter / Excl. Bills</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 mb-1">Advance (Mos)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={moveInAdvanceMonths}
                        onChange={(e) => setMoveInAdvanceMonths(cleanDigits(e.target.value))}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 mb-1">Deposit (Mos)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={moveInDepositMonths}
                        onChange={(e) => setMoveInDepositMonths(cleanDigits(e.target.value))}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 mb-1">Utility Dep (₱)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={utilityDeposit}
                        onChange={(e) => setUtilityDeposit(cleanDigits(e.target.value))}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-600 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    Move-In Terms: <strong className="text-[#0F3D5E]">{moveInPreview}</strong>
                  </p>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {categoryPrompts.f1Label}
                </label>
                <input
                  value={extraField1}
                  onChange={(e) => setExtraField1(e.target.value)}
                  placeholder={categoryPrompts.f1Placeholder}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {categoryPrompts.f2Label}
                </label>
                <input
                  value={extraField2}
                  onChange={(e) => setExtraField2(e.target.value)}
                  placeholder={categoryPrompts.f2Placeholder}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            {/* PAYMENT INSTRUCTIONS FOR PAID PLANS */}
            {planId !== 'founding' && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1 text-[11px] text-emerald-950">
                <p className="font-extrabold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Payment Info ({planId === 'pinned' ? formatPHP(config.pricing.standardMonthly + config.pricing.topPinAddOn) : formatPHP(config.pricing.standardMonthly)} / 30 Days)
                </p>
                <p>
                  Send your details first — we will reply with our <strong>{config.qrPhAccountName}</strong> QR
                  Ph code and activate your ad code within 12–24 hours after payment verification.
                </p>
              </div>
            )}

            {/* PROHIBITED ITEMS & NO-REFUND BOX */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2 text-[11px] text-amber-950">
              <p className="font-extrabold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Ad Rules & No-Refund Policy
              </p>
              <p className="leading-relaxed">
                <strong>Strictly prohibited:</strong> Loans/lending/sangla, illegal items, adult services, or
                fake/misleading prices. Fees are <strong>non-refundable</strong> once published, and ads reported
                as scams may be removed without refund.{' '}
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="underline font-bold text-[#0F3D5E]"
                >
                  Read full EN/Taglish rules
                </button>
                .
              </p>

              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedRules}
                  onChange={(e) => setAgreedRules(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="font-bold text-slate-900">
                  I agree to the Ad Rules & No-Refund Policy and confirm my mobile number may be displayed
                  publicly on this ad.
                </span>
              </label>
            </div>

            {/* SUBMISSION ACTIONS */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {canSendSubmission ? (
                  <a
                    href={buildSmsHref(config.adminPhone, composedSubmission)}
                    className="py-2.5 px-3 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center gap-1.5 text-center"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Send via SMS
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNotify('Fill in Title, Mobile #, and tick the Ad Rules box first.')}
                    className="py-2.5 px-3 rounded-xl bg-slate-200 text-slate-500 font-bold flex items-center justify-center gap-1.5"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Send via SMS
                  </button>
                )}

                {canSendSubmission ? (
                  <a
                    href={`mailto:${config.adminEmail}?subject=${encodeURIComponent(
                      `ClarkHub Ad Submission: ${title}`
                    )}&body=${encodeURIComponent(composedSubmission)}`}
                    className="py-2.5 px-3 rounded-xl bg-[#0F3D5E] text-white font-extrabold flex items-center justify-center gap-1.5 text-center"
                  >
                    <Mail className="w-4 h-4" />
                    Send via Email
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNotify('Fill in Title, Mobile #, and tick the Ad Rules box first.')}
                    className="py-2.5 px-3 rounded-xl bg-slate-200 text-slate-500 font-bold flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-4 h-4" />
                    Send via Email
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => copyText(composedSubmission, 'Copied formatted ad submission!')}
                className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Formatted Ad Text
              </button>
            </div>

            <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1 pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Zero government IDs required • Manual review within 12–24 hrs
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
