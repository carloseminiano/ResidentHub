// src/components/ListingModals.jsx
import React, { useMemo, useState } from 'react';
import {
  X,
  Heart,
  Share2,
  MapPin,
  Clock,
  ShieldAlert,
  Phone,
  MessageSquare,
  Copy,
  Check,
  Flag,
  ShieldCheck,
  Plus,
  Minus,
  Sparkles,
  Wifi,
  Utensils,
  Wrench,
  Home,
  ShoppingBag,
  Mail,
} from 'lucide-react';
import {
  formatShortDate,
  formatPHP,
  maskPhone,
  normalizePhone,
  buildSmsHref,
  buildTelHref,
  buildDefaultSmsTemplate,
} from '../utils/helpers';

const REPORT_REASONS = [
  'Room Full / Outdated Slots',
  'Wrong Price / Hidden Fees',
  'Wrong Hours / Closed',
  'Suspected Scam / Asking Advance Fee',
  'Unreachable Number',
  'Other',
];

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* ==========================================================================
   1. LISTING DETAIL MODAL
   ========================================================================== */
export function ListingDetailModal({
  listing,
  isSaved,
  onToggleSave,
  onClose,
  onOpenContact,
  onOpenReport,
  onOpenPrivacy,
  onNotify,
}) {
  // Interactive category states
  const [selectedRoomId, setSelectedRoomId] = useState(
    () => listing.rental?.roomTypes?.find((r) => r.status !== 'Full')?.id || listing.rental?.roomTypes?.[0]?.id || ''
  );
  const [loads, setLoads] = useState(1);
  const [comforters, setComforters] = useState(0);
  const [selectedJobId, setSelectedJobId] = useState(() => listing.service?.rateList?.[0]?.id || '');
  const [selectedPlanId, setSelectedPlanId] = useState(() => listing.wifi?.plans?.[0]?.id || '');
  const [selectedBarangay, setSelectedBarangay] = useState(
    () => listing.wifi?.coveredBarangays?.[0] || listing.area || ''
  );
  const [cart, setCart] = useState({});
  const [landmark, setLandmark] = useState('');

  const selectedRoom = useMemo(
    () => listing.rental?.roomTypes?.find((r) => r.id === selectedRoomId) || null,
    [listing, selectedRoomId]
  );

  const selectedJob = useMemo(
    () => listing.service?.rateList?.find((j) => j.id === selectedJobId) || null,
    [listing, selectedJobId]
  );

  const selectedPlan = useMemo(
    () => listing.wifi?.plans?.find((p) => p.id === selectedPlanId) || null,
    [listing, selectedPlanId]
  );

  const cartItems = useMemo(() => {
    if (!listing.food?.menu) return [];
    return listing.food.menu
      .filter((item) => (cart[item.id] || 0) > 0)
      .map((item) => ({ ...item, qty: cart[item.id] }));
  }, [listing, cart]);

  const cartTotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cartItems]
  );

  const laundryEstimate = useMemo(() => {
    if (!listing.laundry) return 0;
    return loads * (listing.laundry.ratePerLoad || 0) + comforters * (listing.laundry.comforterRate || 0);
  }, [listing, loads, comforters]);

  const updateCartQty = (itemId, delta) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[itemId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?ad=${encodeURIComponent(listing.code)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${listing.title} — ClarkHub`,
          text: `${listing.title} (${listing.priceLabel}) in ${listing.area}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to clipboard copy if user cancels or share fails
      }
    }
    const ok = await copyText(shareUrl);
    onNotify?.(ok ? `Copied link for ${listing.code}.` : `Share code: ${listing.code}`);
  };

  const handleProceedContact = () => {
    if (listing.category === 'rentals') {
      onOpenContact({ selectedRoom });
    } else if (listing.category === 'laundry') {
      onOpenContact({ loads, comforters });
    } else if (listing.category === 'services') {
      onOpenContact({ selectedJob });
    } else if (listing.category === 'wifi') {
      onOpenContact({ selectedPlan, selectedBarangay });
    } else if (listing.category === 'food') {
      onOpenContact({ cartItems, landmark: landmark.trim() });
    } else {
      onOpenContact({});
    }
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/60 flex flex-col justify-end">
      <div className="bg-slate-50 rounded-t-[26px] max-h-[92%] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="shrink-0 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {listing.code}
            </span>
            {listing.pinned && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                Top Pick
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSave}
              aria-label={isSaved ? 'Remove from Saved' : 'Save listing'}
              className={`p-2 rounded-xl border transition ${
                isSaved
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share listing"
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Title & Price */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
            <h2 className="text-base font-extrabold text-slate-900 leading-snug">{listing.title}</h2>
            <p className="text-sm font-extrabold text-[#0F3D5E]">{listing.priceLabel}</p>

            <div className="space-y-1 pt-1 text-[11px] text-slate-600">
              <p className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-800">{listing.area}</strong>
                  {listing.landmark ? ` — ${listing.landmark}` : ''}
                </span>
              </p>
              {listing.contactHours && (
                <p className="flex items-start gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{listing.contactHours}</span>
                </p>
              )}
            </div>

            {listing.description && (
              <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
                {listing.description}
              </p>
            )}
          </div>

          {/* RENTALS SECTION */}
          {listing.category === 'rentals' && listing.rental && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5 text-[#0F3D5E]" />
                  Room &amp; Move-In Details
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {listing.rental.billsSetup}
                </span>
              </div>

              {listing.rental.moveInLabel && (
                <p className="text-[11px] text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                  <strong className="text-slate-800">Move-in terms:</strong> {listing.rental.moveInLabel}
                </p>
              )}

              {listing.rental.roomTypes?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Select a unit to inquire
                  </p>
                  {listing.rental.roomTypes.map((room) => {
                    const isSelected = room.id === selectedRoomId;
                    const isFull = room.status === 'Full' || room.slots === 0;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        disabled={isFull}
                        onClick={() => setSelectedRoomId(room.id)}
                        className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                          isFull
                            ? 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                            : isSelected
                            ? 'bg-sky-50 border-[#0F3D5E] ring-1 ring-[#0F3D5E]'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">{room.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {isFull ? 'Currently Full' : `${room.slots} slot(s) • ${room.status}`}
                          </p>
                        </div>
                        <span className="text-xs font-extrabold text-[#0F3D5E]">
                          {formatPHP(room.price)}/mo
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {listing.rental.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {listing.rental.amenities.map((item) => (
                    <span
                      key={item}
                      className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-100 text-slate-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* LAUNDRY SECTION */}
          {listing.category === 'laundry' && listing.laundry && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#0F3D5E]" />
                  Quick Laundry Estimator
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  {listing.laundry.shopStatus}
                </span>
              </div>

              {listing.laundry.pickupNote && (
                <p className="text-[11px] text-slate-600 bg-sky-50/70 rounded-xl px-3 py-2 border border-sky-100">
                  {listing.laundry.pickupNote} • <strong>{listing.laundry.turnaround}</strong>
                </p>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Standard Loads ({listing.laundry.kgPerLoad}kg)
                    </p>
                    <p className="text-[10px] text-slate-500">{formatPHP(listing.laundry.ratePerLoad)} / load</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLoads((v) => Math.max(1, v - 1))}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-extrabold w-5 text-center">{loads}</span>
                    <button
                      type="button"
                      onClick={() => setLoads((v) => v + 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {listing.laundry.comforterRate > 0 && (
                  <div className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Comforters / Blankets</p>
                      <p className="text-[10px] text-slate-500">{formatPHP(listing.laundry.comforterRate)} each</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setComforters((v) => Math.max(0, v - 1))}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold w-5 text-center">{comforters}</span>
                      <button
                        type="button"
                        onClick={() => setComforters((v) => v + 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="font-semibold text-slate-600">Estimated Total</span>
                  <span className="font-extrabold text-[#0F3D5E]">{formatPHP(laundryEstimate)}</span>
                </div>
              </div>
            </div>
          )}

          {/* SERVICES SECTION */}
          {listing.category === 'services' && listing.service && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-[#0F3D5E]" />
                Select Service / Base Rate
              </h3>

              <div className="space-y-1.5">
                {listing.service.rateList?.map((job) => {
                  const isSelected = job.id === selectedJobId;
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => setSelectedJobId(job.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-sky-50 border-[#0F3D5E] ring-1 ring-[#0F3D5E]'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-800">{job.name}</span>
                      <span className="text-xs font-extrabold text-[#0F3D5E] shrink-0">
                        {formatPHP(job.price)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {listing.service.coveredAreas?.length > 0 && (
                <p className="text-[11px] text-slate-500 pt-1">
                  <strong>Covered areas:</strong> {listing.service.coveredAreas.join(', ')}
                </p>
              )}
            </div>
          )}

          {/* WIFI SECTION */}
          {listing.category === 'wifi' && listing.wifi && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-[#0F3D5E]" />
                  {listing.wifi.provider} Plans
                </h3>
                {listing.wifi.slotsAvailable && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Ports Open
                  </span>
                )}
              </div>

              {listing.wifi.installPromo && (
                <p className="text-[11px] text-sky-900 bg-sky-50 rounded-xl px-3 py-2 border border-sky-100">
                  {listing.wifi.installPromo}
                </p>
              )}

              {listing.wifi.coveredBarangays?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Select your Barangay for port check
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {listing.wifi.coveredBarangays.map((brgy) => (
                      <button
                        key={brgy}
                        type="button"
                        onClick={() => setSelectedBarangay(brgy)}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition ${
                          selectedBarangay === brgy
                            ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {brgy}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                {listing.wifi.plans?.map((plan) => {
                  const isSelected = plan.id === selectedPlanId;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-sky-50 border-[#0F3D5E] ring-1 ring-[#0F3D5E]'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">{plan.name}</p>
                        <p className="text-[10px] text-slate-500">
                          {plan.speed} {plan.note ? `• ${plan.note}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-[#0F3D5E] shrink-0">
                        {formatPHP(plan.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FOOD SECTION */}
          {listing.category === 'food' && listing.food && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-[#0F3D5E]" />
                  Build SMS Order
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  {listing.food.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>

              <div className="space-y-1.5">
                {listing.food.menu?.map((item) => {
                  const qty = cart[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                        <p className="text-[11px] font-semibold text-[#0F3D5E]">{formatPHP(item.price)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-extrabold w-4 text-center">{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          className="w-7 h-7 rounded-lg bg-[#0F3D5E] text-white flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Optional: Your dorm / Clark gate landmark"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0F3D5E]"
              />

              {cartItems.length > 0 && (
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                  <span className="font-semibold text-slate-600">
                    Order Subtotal ({cartItems.reduce((s, i) => s + i.qty, 0)} items)
                  </span>
                  <span className="font-extrabold text-[#0F3D5E]">{formatPHP(cartTotal)}</span>
                </div>
              )}
            </div>
          )}

          {/* MARKETPLACE SECTION */}
          {listing.category === 'market' && listing.market && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2 text-xs">
              <h3 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-[#0F3D5E]" />
                Item Details
              </h3>
              <p className="text-slate-600">
                <strong className="text-slate-800">Condition:</strong> {listing.market.condition}
              </p>
              <p className="text-slate-600">
                <strong className="text-slate-800">Meetup / Delivery:</strong> {listing.market.fulfillment}
              </p>
              {listing.market.warrantyNote && (
                <p className="text-slate-600">
                  <strong className="text-slate-800">Notes:</strong> {listing.market.warrantyNote}
                </p>
              )}
            </div>
          )}

          {/* Seller Meta & Safety Footer */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">
                Posted by <strong className="text-slate-800">{listing.sellerName}</strong>
              </span>
              <span className="text-slate-400">Live until {formatShortDate(listing.expiresAt)}</span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onOpenReport}
                className="inline-flex items-center gap-1 text-red-600 font-semibold hover:underline"
              >
                <Flag className="w-3.5 h-3.5" />
                Report Ad
              </button>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="inline-flex items-center gap-1 text-slate-500 font-semibold hover:underline"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Takedown / Privacy
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="shrink-0 bg-white border-t border-slate-200 p-3.5">
          <button
            type="button"
            onClick={handleProceedContact}
            className="w-full py-3 rounded-xl bg-[#0F3D5E] hover:bg-[#0c314c] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <MessageSquare className="w-4 h-4" />
            Contact {listing.sellerName} ({listing.contactPref || 'SMS'})
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   2. DIRECT CONTACT SHEET
   ========================================================================== */
export function DirectContactSheet({ listing, context = {}, onClose, onNotify }) {
  const [message, setMessage] = useState(() => buildDefaultSmsTemplate(listing, context));
  const [copiedPhone, setCopiedPhone] = useState(false);

  const normalized = normalizePhone(listing.phone);
  const canCall = listing.contactPref !== 'SMS Only';

  const handleCopyPhone = async () => {
    const ok = await copyText(normalized || listing.phone);
    if (ok) {
      setCopiedPhone(true);
      onNotify?.('Phone number copied.');
      setTimeout(() => setCopiedPhone(false), 1800);
    }
  };

  const handleCopyMessage = async () => {
    const ok = await copyText(message);
    onNotify?.(ok ? 'Inquiry message copied.' : 'Unable to copy message.');
  };

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/65 flex flex-col justify-end">
      <div className="bg-white rounded-t-[26px] p-4 space-y-3.5 shadow-2xl max-h-[88%] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Contact {listing.sellerName}</h3>
            <p className="text-[11px] text-slate-500">
              {listing.code} • {listing.contactPref || 'Call & SMS'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Phone Number Box */}
        <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Direct Number</p>
            <p className="text-xs font-mono font-extrabold text-slate-900">
              {normalized || maskPhone(listing.phone)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyPhone}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700"
          >
            {copiedPhone ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedPhone ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* Editable SMS Template */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-slate-700">Pre-filled SMS Inquiry</label>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="text-[10px] font-bold text-[#0F3D5E] hover:underline"
            >
              Copy text
            </button>
          </div>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0F3D5E]"
          />
        </div>

        {/* Anti-Scam Notice */}
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <strong>Safety tip:</strong> Inspect rooms or items in person first. Never send GCash reservation fees
            before viewing.
          </p>
        </div>

        {/* Action Buttons */}
        <div className={`grid gap-2 ${canCall ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <a
            href={buildSmsHref(listing.phone, message)}
            className="py-2.5 rounded-xl bg-[#0F3D5E] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4" />
            Send SMS
          </a>
          {canCall && (
            <a
              href={buildTelHref(listing.phone)}
              className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Phone className="w-4 h-4" />
              Call Now
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   3. REPORT LISTING MODAL
   ========================================================================== */
export function ReportListingModal({ listing, onClose, onSubmit }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ listing, reason, note });
  };

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[360px] bg-white rounded-2xl shadow-2xl p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Report Listing</h3>
            <p className="text-[11px] text-slate-500 truncate">
              {listing.code} — {listing.title}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-700">Reason</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0F3D5E]"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-700">Details (optional)</label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Share what happened so Admin can verify quickly..."
            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0F3D5E]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
          >
            Submit Report
          </button>
        </div>
      </form>
    </div>
  );
}

/* ==========================================================================
   4. PRIVACY & TAKEDOWN MODAL
   ========================================================================== */
export function PrivacyTakedownModal({ listing, config, onClose }) {
  const takedownSms = listing
    ? `Hi ClarkHub Admin, I am requesting a takedown or correction for ad ${listing.code} (${listing.title}). Reason: `
    : `Hi ClarkHub Admin, I have a privacy or listing inquiry regarding ClarkHub.`;

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
      <div className="w-full max-w-[370px] bg-white rounded-2xl shadow-2xl p-4 space-y-3 max-h-[88%] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-[#0F3D5E] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Privacy &amp; Community Rules</h3>
              <p className="text-[10px] text-slate-500">
                {config.appName} v{config.version} • Zero-Login Directory
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 text-[11px] text-slate-600 leading-relaxed">
          <p>
            <strong className="text-slate-900">Zero Account Tracking:</strong> ClarkHub requires no login. Saved
            listings and hotline confirmations are stored locally on your own device browser.
          </p>
          <p>
            <strong className="text-slate-900">Direct-to-Seller Bulletin Board:</strong> ClarkHub does not process
            rent, food, or service payments. Always verify rooms, items, and technicians in person before paying.
          </p>
          <p>
            <strong className="text-slate-900">Fast Takedown &amp; Corrections:</strong> If your number or property
            is listed without consent, or if an ad needs urgent removal, message the operator directly.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-[11px]">
          <p className="font-bold text-slate-800">
            {listing ? `Request Takedown for ${listing.code}` : 'Contact ClarkHub Operator'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={buildSmsHref(config.adminPhone, takedownSms)}
              className="py-2 rounded-lg bg-[#0F3D5E] text-white font-bold flex items-center justify-center gap-1"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              SMS Admin
            </a>
            <a
              href={`mailto:${config.adminEmail}?subject=${encodeURIComponent(
                listing ? `ClarkHub Takedown Request: ${listing.code}` : 'ClarkHub Privacy / Support'
              )}`}
              className="py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center gap-1"
            >
              <Mail className="w-3.5 h-3.5" />
              Email Admin
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
        >
          Close
        </button>
      </div>
    </div>
  );
}
