// src/components/ExploreTab.jsx
import React, { useMemo, useState } from 'react';
import {
  Search,
  X,
  Heart,
  MapPin,
  Pin,
  Megaphone,
  Home,
  Shirt,
  Wrench,
  Wifi,
  Utensils,
  ShoppingBag,
  RotateCcw,
  AlertTriangle,
  Info,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import { CLARKHUB_CONFIG, CATEGORIES, AREAS } from '../data/config';
import { formatPHP } from '../utils/helpers';

const CATEGORY_ICONS = {
  rentals: Home,
  laundry: Shirt,
  services: Wrench,
  wifi: Wifi,
  food: Utensils,
  market: ShoppingBag,
};

const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.shortLabel]));

export default function ExploreTab({
  listings = [],
  savedIds = [],
  onToggleSave,
  onOpenListing,
  onAdminTrigger,
  onGoAdvertise,
  broadcast,
  broadcastDismissed,
  onDismissBroadcast,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [subFilter, setSubFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured'); // 'featured' | 'lowest'

  // Stealth search-bar Admin trigger (fires only on Enter / Search submit)
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const cmd = (CLARKHUB_CONFIG.adminSearchCommand || '::ch-admin').trim().toLowerCase();
    if (cmd && searchQuery.trim().toLowerCase() === cmd) {
      setSearchQuery('');
      if (onAdminTrigger) onAdminTrigger();
    }
  };

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    setSubFilter('all');
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedArea('All Areas');
    setSubFilter('all');
    setSortBy('featured');
  };

  // Counts per category for quick scannability
  const categoryCounts = useMemo(() => {
    const counts = { all: listings.length };
    CATEGORIES.forEach((c) => {
      counts[c.id] = listings.filter((l) => l.category === c.id).length;
    });
    return counts;
  }, [listings]);

  // Tailored sub-filter chips based on active category
  const subFilterOptions = useMemo(() => {
    if (selectedCategory === 'rentals') {
      return [
        { id: 'all', label: 'All Rentals' },
        { id: 'all-in', label: 'All-In Bills' },
        { id: 'submeter', label: 'Own Submeter' },
        { id: 'bedspace', label: 'Bedspace' },
        { id: 'solo', label: 'Solo / Studio' },
      ];
    }
    if (selectedCategory === 'laundry') {
      return [
        { id: 'all', label: 'All Laundry' },
        { id: 'pickup', label: 'Free Pickup' },
        { id: 'accepting', label: 'Accepting Loads' },
      ];
    }
    if (selectedCategory === 'services') {
      return [
        { id: 'all', label: 'All Trades' },
        { id: 'plumbing', label: 'Plumbing' },
        { id: 'aircon', label: 'Aircon' },
        { id: 'homeservice', label: 'Home Service' },
      ];
    }
    if (selectedCategory === 'wifi') {
      return [
        { id: 'all', label: 'All Providers' },
        { id: 'Converge', label: 'Converge' },
        { id: 'PLDT', label: 'PLDT' },
        { id: 'Globe', label: 'Globe' },
      ];
    }
    if (selectedCategory === 'food') {
      return [
        { id: 'all', label: 'All Food' },
        { id: 'open', label: 'Open Now' },
        { id: 'graveyard', label: 'Graveyard Shift' },
      ];
    }
    if (selectedCategory === 'market') {
      return [
        { id: 'all', label: 'All Items' },
        { id: 'Brand New', label: 'Brand New' },
        { id: 'Like New', label: 'Like New' },
      ];
    }
    return [];
  }, [selectedCategory]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = listings.filter((ad) => {
      if (selectedCategory !== 'all' && ad.category !== selectedCategory) return false;
      if (selectedArea !== 'All Areas' && ad.area !== selectedArea) return false;

      // Category-specific sub-filters
      if (subFilter !== 'all') {
        if (selectedCategory === 'rentals') {
          const bills = (ad.rental?.billsSetup || '').toLowerCase();
          const roomsText = (ad.rental?.roomTypes || []).map((r) => r.name.toLowerCase()).join(' ');
          if (subFilter === 'all-in' && !bills.includes('all-in')) return false;
          if (subFilter === 'submeter' && !bills.includes('submeter')) return false;
          if (subFilter === 'bedspace' && !roomsText.includes('bedspace') && !roomsText.includes('deck')) return false;
          if (subFilter === 'solo' && !roomsText.includes('solo') && !roomsText.includes('studio') && !roomsText.includes('1br')) return false;
        } else if (selectedCategory === 'laundry') {
          if (subFilter === 'pickup' && !ad.laundry?.pickupAvailable) return false;
          if (subFilter === 'accepting' && ad.laundry?.shopStatus !== 'Accepting Loads') return false;
        } else if (selectedCategory === 'services') {
          const trade = (ad.service?.tradeType || '').toLowerCase();
          const jobs = (ad.service?.rateList || []).map((j) => j.name.toLowerCase()).join(' ');
          if (subFilter === 'plumbing' && !trade.includes('plumb') && !jobs.includes('pipe') && !jobs.includes('leak')) return false;
          if (subFilter === 'aircon' && !trade.includes('aircon') && !jobs.includes('ac')) return false;
          if (subFilter === 'homeservice' && !ad.service?.homeService) return false;
        } else if (selectedCategory === 'wifi') {
          if (ad.wifi?.provider !== subFilter) return false;
        } else if (selectedCategory === 'food') {
          if (subFilter === 'open' && !ad.food?.isOpen) return false;
          if (subFilter === 'graveyard' && !(ad.food?.shift || '').toLowerCase().includes('graveyard')) return false;
        } else if (selectedCategory === 'market') {
          if (ad.market?.condition !== subFilter) return false;
        }
      }

      if (!q) return true;
      const deepText = [
        ad.code,
        ad.title,
        ad.area,
        ad.landmark,
        ad.sellerName,
        ad.description,
        ...(ad.rental?.roomTypes || []).map((r) => r.name),
        ...(ad.service?.rateList || []).map((j) => j.name),
        ...(ad.wifi?.plans || []).map((p) => `${p.name} ${p.speed}`),
        ...(ad.wifi?.coveredBarangays || []),
        ...(ad.food?.menu || []).map((m) => m.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return deepText.includes(q);
    });

    // Always float Pinned ads to top, then apply user sort
    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (sortBy === 'lowest') return (Number(a.price) || 0) - (Number(b.price) || 0);
      return 0;
    });
  }, [listings, searchQuery, selectedCategory, selectedArea, subFilter, sortBy]);

  const broadcastStyle =
    broadcast?.severity === 'urgent'
      ? 'bg-red-50 border-red-200 text-red-900'
      : broadcast?.severity === 'warning'
      ? 'bg-amber-50 border-amber-200 text-amber-900'
      : 'bg-sky-50 border-sky-200 text-[#0F3D5E]';

  const hasActiveFilter =
    searchQuery.trim() !== '' || selectedCategory !== 'all' || selectedArea !== 'All Areas' || subFilter !== 'all';

  return (
    <div className="p-3.5 space-y-3 pb-12">
      {/* DISMISSIBLE ADMIN BROADCAST BANNER */}
      {broadcast?.enabled && !broadcastDismissed && broadcast.text && (
        <div className={`rounded-2xl border px-3 py-2.5 flex items-start gap-2 text-[11px] leading-snug ${broadcastStyle}`}>
          {broadcast.severity === 'urgent' || broadcast.severity === 'warning' ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <p className="flex-1 font-medium">{broadcast.text}</p>
          <button
            type="button"
            onClick={onDismissBroadcast}
            aria-label="Dismiss announcement"
            className="p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* STEALTH SEARCH FORM + AREA SELECTOR */}
      <div className="space-y-2">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bedspace, laundry, plumber, fiber, silog..."
            className="w-full pl-9 pr-9 py-2.5 text-xs bg-white border border-slate-200 rounded-2xl shadow-2xs focus:outline-none focus:border-[#0F3D5E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* AREA & SORT BAR */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full pl-7 pr-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F3D5E]"
            >
              {AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'featured' ? 'lowest' : 'featured'))}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F3D5E]" />
            {sortBy === 'featured' ? 'Featured' : 'Lowest ₱'}
          </button>
        </div>
      </div>

      {/* HORIZONTAL CATEGORY CHIPS */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
            selectedCategory === 'all'
              ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
              : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          All ({categoryCounts.all})
        </button>

        {CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.id] || Home;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                active
                  ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {cat.shortLabel} ({categoryCounts[cat.id] || 0})
            </button>
          );
        })}
      </div>

      {/* TAILORED SUB-FILTERS FOR ACTIVE CATEGORY */}
      {subFilterOptions.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {subFilterOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSubFilter(opt.id)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                subFilter === opt.id
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-50/60 text-emerald-900 border-emerald-200/80'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* RESULTS SUMMARY BAR */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
        <span>
          Showing <strong className="text-slate-800">{filteredListings.length}</strong> live local ad
          {filteredListings.length === 1 ? '' : 's'}
        </span>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-bold text-[#0F3D5E]"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      {/* LISTING FEED */}
      {filteredListings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
          <p className="text-xs font-bold text-slate-800">No active listings match right now</p>
          <p className="text-[11px] text-slate-500">
            Try resetting your filters, or post your own Pampanga listing for ₱
            {CLARKHUB_CONFIG.pricing.standardMonthly}/month.
          </p>
          <div className="flex gap-2 justify-center">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => onGoAdvertise(selectedCategory === 'all' ? 'rentals' : selectedCategory)}
              className="px-3.5 py-2 rounded-xl bg-[#0F3D5E] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Megaphone className="w-3.5 h-3.5" />
              Advertise Here
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredListings.map((ad) => {
            const isSaved = savedIds.includes(ad.code);
            const CatIcon = CATEGORY_ICONS[ad.category] || Home;
            return (
              <article
                key={ad.code}
                onClick={() => onOpenListing(ad)}
                className={`bg-white rounded-2xl border p-3.5 shadow-2xs hover:border-[#0F3D5E]/50 transition cursor-pointer space-y-2.5 ${
                  ad.pinned ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-slate-200'
                }`}
              >
                {/* CARD TOP META */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0F3D5E]">
                      <CatIcon className="w-3 h-3" />
                      {CATEGORY_LABELS[ad.category] || ad.category}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {ad.code}
                    </span>
                    {ad.pinned && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        <Pin className="w-2.5 h-2.5" />
                        Top Pin
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(ad.code);
                    }}
                    aria-label={isSaved ? 'Remove bookmark' : 'Save listing'}
                    className={`p-1.5 -mt-1 -mr-1 rounded-xl ${
                      isSaved ? 'text-red-500 bg-red-50' : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500' : ''}`} />
                  </button>
                </div>

                {/* TITLE, LOCATION & PRICE */}
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 leading-snug">{ad.title}</h3>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      <strong className="text-slate-700">{ad.area}</strong>
                      {ad.landmark ? ` • ${ad.landmark}` : ''}
                    </span>
                  </p>
                </div>

                {/* TAILORED CATEGORY SNAPSHOT STRIP */}
                {ad.category === 'rentals' && ad.rental && (
                  <div className="bg-slate-50 rounded-xl p-2 space-y-1.5 border border-slate-100">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-emerald-800">{ad.rental.billsSetup}</span>
                      <span className="text-slate-500">{ad.rental.roomTypes?.length || 1} room type(s)</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(ad.rental.roomTypes || []).slice(0, 3).map((rm) => (
                        <span
                          key={rm.id || rm.name}
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                            rm.slots === 0 || rm.status === 'Full'
                              ? 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {rm.name}: {formatPHP(rm.price)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {ad.category === 'laundry' && ad.laundry && (
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <span className="font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {ad.laundry.shopStatus}
                    </span>
                    <span className="font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {ad.laundry.turnaround}
                    </span>
                    {ad.laundry.pickupAvailable && (
                      <span className="font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-[#0F3D5E]">
                        Pickup Available
                      </span>
                    )}
                  </div>
                )}

                {ad.category === 'services' && ad.service && (
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <span className="font-bold px-2 py-0.5 rounded-md bg-sky-50 text-[#0F3D5E]">
                      {ad.service.tradeType}
                    </span>
                    {(ad.service.rateList || []).slice(0, 2).map((job) => (
                      <span
                        key={job.id || job.name}
                        className="font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                      >
                        {job.name} ({formatPHP(job.price)})
                      </span>
                    ))}
                  </div>
                )}

                {ad.category === 'wifi' && ad.wifi && (
                  <div className="bg-slate-50 rounded-xl p-2 space-y-1 border border-slate-100">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#0F3D5E]">{ad.wifi.provider} Authorized Agent</span>
                      <span className="font-semibold text-emerald-700">
                        {ad.wifi.slotsAvailable ? 'Ports Open' : 'Check Slots'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(ad.wifi.plans || []).slice(0, 2).map((pl) => (
                        <span
                          key={pl.id || pl.name}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700"
                        >
                          {pl.speed} • {formatPHP(pl.price)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {ad.category === 'food' && ad.food && (
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <span
                      className={`font-bold px-2 py-0.5 rounded-md ${
                        ad.food.isOpen ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {ad.food.isOpen ? 'Open Now' : 'Closed'}
                    </span>
                    <span className="font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {ad.food.shift}
                    </span>
                  </div>
                )}

                {ad.category === 'market' && ad.market && (
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <span className="font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800">
                      {ad.market.condition}
                    </span>
                    <span className="font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {ad.market.fulfillment}
                    </span>
                  </div>
                )}

                {/* CARD FOOTER */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div>
                    <p className="text-sm font-extrabold text-[#0F3D5E]">{ad.priceLabel}</p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {ad.contactPref} • Tap for rates & SMS
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-sky-50 text-[#0F3D5E] text-[11px] font-extrabold">
                    View Details
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* SOFT BOTTOM ADVERTISER CALLOUT */}
      <div className="bg-gradient-to-br from-[#0F3D5E] to-[#0B192C] text-white rounded-2xl p-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-extrabold">Own a dorm, food stall, laundry, or fiber desk?</p>
          <p className="text-[11px] text-sky-200 mt-0.5">
            First 30 days FREE Founding Pass • Regular ₱{CLARKHUB_CONFIG.pricing.standardMonthly}/mo • Zero IDs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onGoAdvertise(selectedCategory === 'all' ? 'rentals' : selectedCategory)}
          className="shrink-0 px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-[11px] font-extrabold"
        >
          Post Ad
        </button>
      </div>
    </div>
  );
}
