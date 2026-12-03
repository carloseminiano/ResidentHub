// src/App.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Heart,
  Megaphone,
  PhoneCall,
  Info,
  ArrowUp,
  X,
  Lock,
  Trash2,
  AlertTriangle,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import {
  CLARKHUB_CONFIG,
  CATEGORIES,
  STORAGE_KEYS,
  INITIAL_LEDGER,
  INITIAL_REPORTS,
  INITIAL_BLACKLIST,
} from './data/config';
import { INITIAL_LISTINGS } from './data/listings';
import { INITIAL_HOTLINES } from './data/hotlines';
import {
  getTodayISO,
  isListingActive,
  getListingLifecycle,
  formatShortDate,
  safeLoadStorage,
  safeSaveStorage,
} from './utils/helpers';
import { supabase } from './utils/supabase';

// Matches src/components/ExploreTabs.jsx (change to './components/ExploreTab' if you rename the file)
import ExploreTab from './components/ExploreTabs';
import AdvertiseTab from './components/AdvertiseTab';
import LocalHubTab from './components/LocalHubTab';
import AdminHub from './components/AdminHub';
import SupportInboxModal from './components/SupportInboxModal';
import {
  ListingDetailModal,
  DirectContactSheet,
  ReportListingModal,
  PrivacyTakedownModal,
} from './components/ListingModals';

const SEED_SIG_KEYS = {
  listings: 'clarkhub_v82_listings_sig',
  hotlines: 'clarkhub_v82_hotlines_sig',
  broadcast: 'clarkhub_v82_broadcast_sig',
};
const HOTLINE_UPVOTES_KEY = 'clarkhub_v82_hotline_upvotes';
const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.shortLabel]));

/**
 * Generates a lightweight FNV-1a hash of a full seed dataset.
 * Any edit pushed to GitHub (titles, menus, room slots, hotlines, or broadcast)
 * automatically refreshes returning visitors without wiping their Saved bookmarks.
 */
function hashSeed(data) {
  const str = JSON.stringify(data);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function loadSyncedStorage(storageKey, sigKey, initialData) {
  const currentSig = hashSeed(initialData);
  const savedSig = safeLoadStorage(sigKey, null);

  if (savedSig !== currentSig) {
    safeSaveStorage(sigKey, currentSig);
    safeSaveStorage(storageKey, initialData);
    return initialData;
  }
  return safeLoadStorage(storageKey, initialData);
}

export default function App() {
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'saved' | 'advertise' | 'localhub'
  const [advertisePresetCat, setAdvertisePresetCat] = useState('rentals');

  // --- PERSISTENT APP STATE ---
  const [listings, setListingsState] = useState(() =>
    loadSyncedStorage(STORAGE_KEYS.listings, SEED_SIG_KEYS.listings, INITIAL_LISTINGS)
  );
  const [ledger, setLedger] = useState(() => safeLoadStorage(STORAGE_KEYS.ledger, INITIAL_LEDGER));
  const [reports, setReports] = useState(() => safeLoadStorage(STORAGE_KEYS.reports, INITIAL_REPORTS));
  const [blacklist, setBlacklist] = useState(() => safeLoadStorage(STORAGE_KEYS.blacklist, INITIAL_BLACKLIST));
  const [savedIds, setSavedIds] = useState(() => safeLoadStorage(STORAGE_KEYS.saved, []));
  const [hotlines, setHotlines] = useState(() =>
    loadSyncedStorage(STORAGE_KEYS.hotlines, SEED_SIG_KEYS.hotlines, INITIAL_HOTLINES)
  );
  const [upvotedHotlineIds, setUpvotedHotlineIds] = useState(() => safeLoadStorage(HOTLINE_UPVOTES_KEY, []));
  const [broadcast, setBroadcast] = useState(() =>
    loadSyncedStorage(STORAGE_KEYS.broadcast, SEED_SIG_KEYS.broadcast, CLARKHUB_CONFIG.initialBroadcast)
  );
  const [lastBackup, setLastBackup] = useState(() => safeLoadStorage(STORAGE_KEYS.lastBackup, null));

  // --- EPHEMERAL UI STATE ---
  const [broadcastDismissed, setBroadcastDismissed] = useState(false);
  const [deepLinkNotice, setDeepLinkNotice] = useState('');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [toast, setToast] = useState('');

  // --- SHARED MODALS ---
  const [selectedListing, setSelectedListing] = useState(null);
  const [contactState, setContactState] = useState(null); // { listing, context }
  const [reportTarget, setReportTarget] = useState(null);
  const [privacyContext, setPrivacyContext] = useState(null); // null (closed) | { listing: obj|null }
  const [inboxOpen, setInboxOpen] = useState(false);
  const [verifiedAdminPin, setVerifiedAdminPin] = useState('');

  // --- STEALTH ADMIN PIN GATE ---
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);

  const mainRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Sync changes to localStorage
  useEffect(() => safeSaveStorage(STORAGE_KEYS.listings, listings), [listings]);
  useEffect(() => safeSaveStorage(STORAGE_KEYS.ledger, ledger), [ledger]);
  useEffect(() => safeSaveStorage(STORAGE_KEYS.reports, reports), [reports]);
  useEffect(() => safeSaveStorage(STORAGE_KEYS.blacklist, blacklist), [blacklist]);
  useEffect(() => safeSaveStorage(STORAGE_KEYS.saved, savedIds), [savedIds]);
  useEffect(() => safeSaveStorage(STORAGE_KEYS.hotlines, hotlines), [hotlines]);
  useEffect(() => safeSaveStorage(HOTLINE_UPVOTES_KEY, upvotedHotlineIds), [upvotedHotlineIds]);
  useEffect(() => safeSaveStorage(STORAGE_KEYS.broadcast, broadcast), [broadcast]);
  useEffect(() => safeSaveStorage(STORAGE_KEYS.lastBackup, lastBackup), [lastBackup]);

    // Fetch live listings from Supabase on initial load + listen for instant updates
  useEffect(() => {
    async function loadCloudListings() {
      const { data, error } = await supabase.from('listings').select('data');
      if (error) {
        console.error('Supabase load error:', error);
        return;
      }
      if (data) {
        setListingsState(data.map((row) => row.data));
      }

    }
    loadCloudListings();

    // Instant live listener for any add, edit, or delete from other devices
    const channel = supabase
      .channel('public:listings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'listings' },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const updatedListing = payload.new.data;
            setListingsState((prev) => {
              const exists = prev.some((l) => l.code === updatedListing.code);
              return exists
                ? prev.map((l) => (l.code === updatedListing.code ? updatedListing : l))
                : [updatedListing, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            const deletedCode = payload.old.code;
            setListingsState((prev) => prev.filter((l) => l.code !== deletedCode));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);


  // Wrapper around setListings: public inserts new ads; edits/deletes require Admin PIN on server
  const setListings = (updater) => {
    setListingsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const prevMap = new Map(prev.map((item) => [item.code, item]));

      // 1. Brand-new listings (publicly allowed)
      const newRows = next
        .filter((item) => !prevMap.has(item.code))
        .map((item) => ({
          code: item.code,
          data: item,
          updated_at: new Date().toISOString(),
        }));

      if (newRows.length > 0) {
        supabase.from('listings').insert(newRows).then(({ error }) => {
          if (error) console.error('Supabase insert error:', error);
        });
      }

      // 2. Edited existing listings (Admin PIN protected)
      const editedItems = next.filter((item) => {
        const oldItem = prevMap.get(item.code);
        return oldItem && JSON.stringify(oldItem) !== JSON.stringify(item);
      });

      // 3. Deleted listings (Admin PIN protected)
      const nextCodes = new Set(next.map((item) => item.code));
      const deletedCodes = prev
        .filter((item) => !nextCodes.has(item.code))
        .map((item) => item.code);

      if (editedItems.length > 0 || deletedCodes.length > 0) {
        supabase
          .rpc('admin_manage_listings', {
            pin_attempt: verifiedAdminPin || pinInput,
            upsert_items: editedItems,
            delete_codes: deletedCodes,
          })
          .then(({ error }) => {
            if (error) {
              console.error('Supabase admin sync error:', error);
              notify('Cloud update blocked: unlock Admin Hub with valid PIN first.');
            }
          });
      }

      return next;
    });
  };

  // Cleanup toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2600);
  };

  // Handle shareable ?ad=CH-101 deep links on initial page load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const adCode = params.get('ad');
      if (!adCode) return;
      const found = listings.find((l) => l.code.toLowerCase() === adCode.trim().toLowerCase());
      if (!found) {
        setDeepLinkNotice(`Listing "${adCode.toUpperCase()}" was not found on ClarkHub.`);
        return;
      }
      if (!isListingActive(found)) {
        setDeepLinkNotice(`Ad ${found.code} (${found.title}) has expired or is currently unavailable.`);
        return;
      }
      setSelectedListing(found);
    } catch {
      // Ignore malformed URL params
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep ?ad=CODE synced cleanly in browser URL when opening/closing a listing
  const updateUrlAdParam = (code) => {
    try {
      const url = new URL(window.location.href);
      if (code) url.searchParams.set('ad', code);
      else url.searchParams.delete('ad');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history restrictions in sandboxed previews
    }
  };

  const handleOpenListing = (listing) => {
    setSelectedListing(listing);
    if (listing?.code) updateUrlAdParam(listing.code);
  };

  const handleCloseListing = () => {
    setSelectedListing(null);
    updateUrlAdParam(null);
  };

  // Auto-scroll to top on tab switch
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'auto' });
      setShowBackToTop(false);
    }
  }, [activeTab]);

  const handleScroll = (e) => {
    setShowBackToTop(e.currentTarget.scrollTop > 280);
  };

  const scrollToTop = () => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- DERIVED LISTS ---
  const liveListings = useMemo(() => listings.filter((ad) => isListingActive(ad)), [listings]);

  const savedEntries = useMemo(() => {
    return savedIds
      .map((code) => listings.find((l) => l.code === code))
      .filter(Boolean);
  }, [savedIds, listings]);

  const activeSavedCount = useMemo(
    () => savedEntries.filter((l) => isListingActive(l)).length,
    [savedEntries]
  );

  // --- SHARED ACTIONS ---
  const handleToggleSave = (code) => {
    setSavedIds((prev) => {
      const exists = prev.includes(code);
      notify(exists ? `Removed ${code} from Saved.` : `Saved ${code} on this device.`);
      return exists ? prev.filter((id) => id !== code) : [code, ...prev];
    });
  };

  const handleToggleHotlineUpvote = (hotlineId) => {
    const alreadyUpvoted = upvotedHotlineIds.includes(hotlineId);
    setUpvotedHotlineIds((prev) =>
      alreadyUpvoted ? prev.filter((id) => id !== hotlineId) : [...prev, hotlineId]
    );
    setHotlines((prev) =>
      prev.map((hl) =>
        hl.id === hotlineId
          ? { ...hl, upvotes: Math.max(0, (hl.upvotes || 0) + (alreadyUpvoted ? -1 : 1)) }
          : hl
      )
    );
    notify(alreadyUpvoted ? 'Removed confirmation.' : 'Thanks! Marked hotline as working.');
  };

  const handleSubmitReport = ({ listing, reason, note }) => {
    const newReport = {
      id: `REP-${String(reports.length + 1).padStart(3, '0')}`,
      createdAt: getTodayISO(),
      adCode: listing.code,
      adTitle: listing.title,
      reason,
      note: note.trim(),
      status: 'Pending',
    };
    setReports((prev) => [newReport, ...prev]);
    setReportTarget(null);
    notify(`Report ${newReport.id} filed for Admin review.`);
  };

  const handleGoAdvertise = (categoryId = 'rentals') => {
    setAdvertisePresetCat(categoryId);
    setActiveTab('advertise');
  };

  // Stealth Admin trigger called from ExploreTab search form submit
  const handleAdminTrigger = () => {
    setPinInput('');
    setPinError('');
    setPinModalOpen(true);
  };

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === String(CLARKHUB_CONFIG.adminPin)) {
      setPinModalOpen(false);
      setVerifiedAdminPin(pinInput.trim());
      setPinInput('');
      setPinError('');
      setAdminOpen(true);
    } else {
      setPinError('Incorrect PIN. Try again.');
    }
  };

  const handleResetDemo = () => {
    setListings(INITIAL_LISTINGS);
    setLedger(INITIAL_LEDGER);
    setReports(INITIAL_REPORTS);
    setBlacklist(INITIAL_BLACKLIST);
    setHotlines(INITIAL_HOTLINES);
    setBroadcast(CLARKHUB_CONFIG.initialBroadcast);
    setBroadcastDismissed(false);
    safeSaveStorage(SEED_SIG_KEYS.listings, hashSeed(INITIAL_LISTINGS));
    safeSaveStorage(SEED_SIG_KEYS.hotlines, hashSeed(INITIAL_HOTLINES));
    safeSaveStorage(SEED_SIG_KEYS.broadcast, hashSeed(CLARKHUB_CONFIG.initialBroadcast));
  };

  // Keep selectedListing live if Admin edits it while previewing
  const activeSelectedListing = useMemo(() => {
    if (!selectedListing) return null;
    return listings.find((l) => l.code === selectedListing.code) || selectedListing;
  }, [selectedListing, listings]);

  return (
    <div className="min-h-[100dvh] w-full bg-slate-200 md:py-4 flex items-center justify-center">
      {/* LOCKED MOBILE VIEWPORT SHELL */}
      <div className="w-full max-w-[430px] h-[100dvh] md:h-[850px] md:max-h-[92vh] bg-slate-50 md:rounded-[28px] md:shadow-2xl md:border md:border-slate-300 flex flex-col overflow-hidden relative">
        {/* FIXED TOP HEADER */}
        <header className="shrink-0 bg-[#0F3D5E] text-white px-4 py-3 flex items-center justify-between gap-2 shadow-xs z-20">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight">{CLARKHUB_CONFIG.appName}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Free Browse
              </span>
            </div>
            <p className="text-[11px] text-sky-200/90 leading-tight truncate">{CLARKHUB_CONFIG.subtitle}</p>
          </div>

    <div className="shrink-0 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInboxOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-[11px] font-bold text-emerald-200 border border-emerald-400/30 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Inbox
            </button>
            <button
              type="button"
              onClick={() => setPrivacyContext({ listing: null })}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white border border-white/15 transition"
            >
              <Info className="w-3.5 h-3.5 text-emerald-300" />
              Rules
            </button>
          </div>

        </header>

        {/* DEEP-LINK EXPIRED / NOT FOUND BANNER */}
        {deepLinkNotice && (
          <div className="shrink-0 bg-amber-50 border-b border-amber-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-amber-900">
            <span className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="truncate">{deepLinkNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setDeepLinkNotice('');
                updateUrlAdParam(null);
              }}
              className="p-1 text-amber-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* SCROLLABLE CENTER WORKSPACE */}
        <main ref={mainRef} onScroll={handleScroll} className="flex-1 overflow-y-auto relative">
          {activeTab === 'explore' && (
            <ExploreTab
              listings={liveListings}
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              onOpenListing={handleOpenListing}
              onAdminTrigger={handleAdminTrigger}
              onGoAdvertise={handleGoAdvertise}
              broadcast={broadcast}
              broadcastDismissed={broadcastDismissed}
              onDismissBroadcast={() => setBroadcastDismissed(true)}
            />
          )}

          {activeTab === 'saved' && (
            <section className="p-3.5 space-y-3 pb-10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Saved on This Device</h2>
                  <p className="text-[11px] text-slate-500">
                    Stored privately in your phone browser — zero login required.
                  </p>
                </div>
                {savedEntries.length > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-[#0F3D5E]">
                    {activeSavedCount} active
                  </span>
                )}
              </div>

              {savedEntries.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-7 text-center space-y-2.5">
                  <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Heart className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">No saved listings yet</p>
                  <p className="text-[11px] text-slate-500">
                    Tap the heart icon on any dorm, laundry, service, Wi-Fi, or food ad to bookmark it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="px-4 py-2 rounded-xl bg-[#0F3D5E] text-white text-xs font-bold"
                  >
                    Browse Explore
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {savedEntries.map((ad) => {
                    const active = isListingActive(ad);
                    const life = getListingLifecycle(ad);
                    return (
                      <div
                        key={ad.code}
                        className={`bg-white rounded-2xl border p-3.5 shadow-xs space-y-2 ${
                          active ? 'border-slate-200' : 'border-red-200 bg-red-50/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                {ad.code}
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-[#0F3D5E]">
                                {CATEGORY_LABELS[ad.category] || ad.category}
                              </span>
                              {!active && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                                  {life === 'expired' ? 'Expired' : 'Unavailable'}
                                </span>
                              )}
                            </div>
                            <h3 className="text-xs font-bold text-slate-900 mt-1">{ad.title}</h3>
                            <p className="text-[11px] text-slate-500">
                              {ad.area} • <strong className="text-slate-700">{ad.priceLabel}</strong>
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleSave(ad.code)}
                            title="Remove from Saved"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {active ? (
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                            <span className="text-[10px] text-slate-400">
                              Live until {formatShortDate(ad.expiresAt)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenListing(ad)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F3D5E] text-white text-[11px] font-semibold"
                            >
                              View Details
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between pt-1 border-t border-red-100 text-[11px] text-red-700">
                            <span>This listing is no longer active on Explore.</span>
                            <button
                              type="button"
                              onClick={() => handleToggleSave(ad.code)}
                              className="font-bold underline"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === 'advertise' && (
            <AdvertiseTab
              allListings={listings}
              config={CLARKHUB_CONFIG}
              initialCategory={advertisePresetCat}
              onPreviewListing={handleOpenListing}
              onOpenPrivacy={() => setPrivacyContext({ listing: null })}
              onNotify={notify}
            />
          )}

          {activeTab === 'localhub' && (
            <LocalHubTab
              hotlines={hotlines}
              upvotedHotlineIds={upvotedHotlineIds}
              onToggleUpvote={handleToggleHotlineUpvote}
              config={CLARKHUB_CONFIG}
              onNotify={notify}
            />
          )}
        </main>

        {/* FLOATING BACK TO TOP PILL */}
        {showBackToTop && !activeSelectedListing && !adminOpen && (
          <button
            type="button"
            onClick={scrollToTop}
            className="absolute bottom-[74px] right-3.5 z-20 flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0F3D5E] text-white text-[11px] font-bold shadow-lg"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            Top
          </button>
        )}

        {/* UNIFIED GLOBAL TOAST */}
        {toast && (
          <div className="absolute bottom-[76px] left-3.5 right-3.5 z-[70] pointer-events-none flex justify-center">
            <div className="bg-slate-900 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xl text-center max-w-full">
              {toast}
            </div>
          </div>
        )}

        {/* FIXED 4-TAB BOTTOM NAVIGATION BAR */}
        <nav className="shrink-0 bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1 z-20">
          {[
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'saved', label: 'Saved', icon: Heart, badge: activeSavedCount > 0 ? activeSavedCount : null },
            { id: 'advertise', label: 'Advertise', icon: Megaphone, highlight: true },
            { id: 'localhub', label: 'Local Hub', icon: PhoneCall },
          ].map((nav) => {
            const Icon = nav.icon;
            const isActive = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  isActive
                    ? 'bg-sky-50 text-[#0F3D5E]'
                    : nav.highlight
                    ? 'text-amber-700 hover:bg-amber-50/70'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                  {nav.badge !== null && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0F3D5E] text-white text-[10px] font-bold flex items-center justify-center">
                      {nav.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] mt-0.5 ${isActive ? 'font-extrabold' : 'font-semibold'}`}>
                  {nav.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* ==================== SHARED MODALS (CONTAINED IN PHONE FRAME) ==================== */}
        {activeSelectedListing && (
          <ListingDetailModal
            listing={activeSelectedListing}
            isSaved={savedIds.includes(activeSelectedListing.code)}
            onToggleSave={() => handleToggleSave(activeSelectedListing.code)}
            onClose={handleCloseListing}
            onOpenContact={(context) => setContactState({ listing: activeSelectedListing, context })}
            onOpenReport={() => setReportTarget(activeSelectedListing)}
            onOpenPrivacy={() => setPrivacyContext({ listing: activeSelectedListing })}
            onNotify={notify}
          />
        )}

        {contactState && (
          <DirectContactSheet
            listing={contactState.listing}
            context={contactState.context}
            onClose={() => setContactState(null)}
            onNotify={notify}
          />
        )}

        {reportTarget && (
          <ReportListingModal
            listing={reportTarget}
            onClose={() => setReportTarget(null)}
            onSubmit={handleSubmitReport}
          />
        )}

        {privacyContext && (
          <PrivacyTakedownModal
            listing={privacyContext.listing}
            config={CLARKHUB_CONFIG}
            onClose={() => setPrivacyContext(null)}
          />
        )}

        {inboxOpen && (
          <SupportInboxModal
            onClose={() => setInboxOpen(false)}
            onNotify={notify}
          />
        )}

        {/* STEALTH ADMIN PIN GATE MODAL */}
        {pinModalOpen && (
          <div className="absolute inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-5">
            <form
              onSubmit={handlePinSubmit}
              className="w-full max-w-[320px] bg-white rounded-2xl shadow-2xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#0B192C] text-emerald-400 flex items-center justify-center">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-900">Operator Access</h3>
                    <p className="text-[10px] text-slate-500">Enter operator PIN to continue</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="password"
                autoFocus
                autoComplete="off"
                maxLength={20}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError('');
                }}
                placeholder="Enter PIN"
                className="w-full text-center tracking-[0.25em] text-base font-bold py-2.5 px-3 border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B192C]"
              />

              {pinError && <p className="text-[11px] font-semibold text-red-600 text-center">{pinError}</p>}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 rounded-xl bg-[#0B192C] text-white text-xs font-bold"
                >
                  Unlock
                </button>
              </div>
            </form>
          </div>
        )}

        {/* HIDDEN SOLO ADMIN COMMAND CENTER OVERLAY */}
        {adminOpen && (
          <AdminHub
            listings={listings}
            setListings={setListings}
            ledger={ledger}
            setLedger={setLedger}
            reports={reports}
            setReports={setReports}
            blacklist={blacklist}
            setBlacklist={setBlacklist}
            broadcast={broadcast}
            setBroadcast={setBroadcast}
            hotlines={hotlines}
            setHotlines={setHotlines}
            lastBackup={lastBackup}
            setLastBackup={setLastBackup}
            onClose={() => setAdminOpen(false)}
            onResetDemo={handleResetDemo}
            onNotify={notify}
          />
        )}
      </div>
    </div>
  );
}
