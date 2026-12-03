// src/utils/helpers.js

// --- DATE & AUTO-EXPIRY MATH (Local timezone safe) ---

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(isoStr) {
  if (!isoStr) return new Date();
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatShortDate(isoStr) {
  if (!isoStr) return '—';
  return parseLocalDate(isoStr).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDaysRemaining(expiresAt) {
  if (!expiresAt) return -1;
  const today = parseLocalDate(getTodayISO());
  const expiry = parseLocalDate(expiresAt);
  const diffMs = expiry.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function stackExpiryDate(currentExpiresAt, daysToAdd) {
  const days = Math.max(1, Number(daysToAdd) || 0);
  const remaining = getDaysRemaining(currentExpiresAt);
  const baseDate = remaining >= 0 ? parseLocalDate(currentExpiresAt) : parseLocalDate(getTodayISO());
  baseDate.setDate(baseDate.getDate() + days);
  const y = baseDate.getFullYear();
  const m = String(baseDate.getMonth() + 1).padStart(2, '0');
  const d = String(baseDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getListingLifecycle(listing) {
  if (!listing) return 'expired';
  if (listing.status === 'blocked') return 'blocked';
  if (listing.status === 'paused') return 'paused';
  const daysLeft = getDaysRemaining(listing.expiresAt);
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 3) return 'expiring';
  return 'active';
}

export function isListingActive(listing) {
  const state = getListingLifecycle(listing);
  return state === 'active' || state === 'expiring';
}

// --- PHONE, BLACKLIST & DIRECT SMS HELPERS ---

export function normalizePhone(phone = '') {
  const raw = String(phone).trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  // Emergency & utility shortcodes (e.g. 911)
  if (digits.length <= 5) return digits;

  // PH mobile: 639XXXXXXXXX (12 digits)
  if (digits.startsWith('639') && digits.length === 12) return `+${digits}`;
  // PH mobile: 09XXXXXXXXX (11 digits)
  if (digits.startsWith('09') && digits.length === 11) return `+63${digits.slice(1)}`;
  // PH mobile without leading 0: 9XXXXXXXXX (10 digits)
  if (digits.startsWith('9') && digits.length === 10) return `+63${digits}`;

  // PH landline with area code: 045XXXXXXX or 02XXXXXXXX (10 digits)
  if (digits.startsWith('0') && digits.length === 10) return `+63${digits.slice(1)}`;
  // PH landline with country code: 6345XXXXXXX or 632XXXXXXXX (11 digits)
  if (digits.startsWith('63') && digits.length === 11) return `+${digits}`;

  // Fallback: preserve leading + if explicitly supplied, otherwise keep raw digits
  return raw.startsWith('+') ? `+${digits}` : digits;
}

export function maskPhone(phone = '') {
  const clean = normalizePhone(phone) || phone;
  if (clean.length < 7) return clean;
  return `${clean.slice(0, 6)} ••• ${clean.slice(-4)}`;
}

export function isPhoneBlacklisted(blacklist = [], phone = '') {
  const target = normalizePhone(phone);
  if (!target) return false;
  return blacklist.some((entry) => normalizePhone(entry.phone) === target);
}

export function buildSmsHref(phone, body = '') {
  const clean = normalizePhone(phone) || phone;
  if (!body) return `sms:${clean}`;
  return `sms:${clean}?body=${encodeURIComponent(body)}`;
}

export function buildTelHref(phone) {
  const clean = String(phone).replace(/[^+\d]/g, '');
  return `tel:${clean}`;
}

export function buildDefaultSmsTemplate(listing, options = {}) {
  if (!listing) return '';
  const tag = `[${listing.code}]`;

  if (listing.category === 'rentals') {
    const room = options.selectedRoom?.name || listing.rental?.roomTypes?.[0]?.name || 'room';
    const price = options.selectedRoom?.price
      ? `₱${options.selectedRoom.price.toLocaleString()}/mo`
      : listing.priceLabel;
    return `Hi! I saw your ClarkHub ad ${tag} (${listing.title}). Is the ${room} (${price}) still available? When can I view it in person?`;
  }

  if (listing.category === 'laundry') {
    const loads = options.loads || 1;
    const comforters = options.comforters || 0;
    const extra = comforters > 0 ? ` + ${comforters} comforter` : '';
    return `Hi! I saw your ClarkHub ad ${tag} (${listing.title}). Are you available for ${loads} load(s)${extra}? My landmark is: [Enter Dorm/Street]`;
  }

  if (listing.category === 'services') {
    const job = options.selectedJob?.name || 'home service / check-up';
    return `Hi! I saw your ClarkHub ad ${tag} (${listing.title}). Are you available for ${job} near ${listing.area}? My address/landmark: [Enter Landmark]`;
  }

  if (listing.category === 'wifi') {
    const plan = options.selectedPlan
      ? `${options.selectedPlan.name} (₱${options.selectedPlan.price}/mo)`
      : 'Fiber plan';
    const brgy = options.selectedBarangay || listing.area;
    return `Hi! I saw your ClarkHub ad ${tag} (${listing.title}). Can you check if a port is available in ${brgy} for ${plan}?`;
  }

  if (listing.category === 'food') {
    const cartItems = options.cartItems || [];
    const landmark = options.landmark || '[Enter Dorm / Clark Gate Landmark]';
    if (cartItems.length > 0) {
      const lines = cartItems.map((c) => `- ${c.qty}x ${c.name} (₱${c.qty * c.price})`).join('\n');
      const total = cartItems.reduce((sum, c) => sum + c.qty * c.price, 0);
      return `Hi! ClarkHub Food Order ${tag} (${listing.title}):\n${lines}\nEst. Subtotal: ₱${total}\nLandmark: ${landmark}\nAvailable now?`;
    }
    return `Hi! I saw your ClarkHub ad ${tag} (${listing.title}). What meals are available right now for delivery to ${landmark}?`;
  }

  return `Hi! I saw your ClarkHub ad ${tag} (${listing.title} - ${listing.priceLabel}). Is this still available?`;
}

// --- FINANCIALS, DUPLICATE REF BLOCKER & EXPORTS ---

export function formatPHP(amount) {
  return `₱${(Number(amount) || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function normalizeRef(ref = '') {
  return String(ref).trim().toUpperCase().replace(/\s+/g, '');
}

export function isDuplicateRef(ledger = [], refNumber = '') {
  const target = normalizeRef(refNumber);
  if (!target) return false;
  return ledger.some(
    (tx) => tx.type === 'Paid' && normalizeRef(tx.refNumber) === target
  );
}

export function calculateFinancialSummary(ledger = [], listings = [], standardMonthly = 100) {
  let netCash = 0;
  let voidedTotal = 0;
  let freeCompDays = 0;
  const byCategory = {};

  ledger.forEach((tx) => {
    const amt = Number(tx.amountPHP) || 0;
    if (tx.type === 'Paid') {
      netCash += amt;
      byCategory[tx.category] = (byCategory[tx.category] || 0) + amt;
    } else if (tx.type === 'Void') {
      voidedTotal += amt;
    } else if (tx.type === 'Free Comp') {
      freeCompDays += Number(tx.daysAdded) || 0;
    }
  });

  const activeListings = listings.filter((ad) => isListingActive(ad));
  const activePaidCount = activeListings.filter((ad) => ad.planType === 'Paid').length;
  const activeCompCount = activeListings.filter((ad) => ad.planType === 'Free Comp').length;
  const expiringCount = listings.filter((ad) => getListingLifecycle(ad) === 'expiring').length;
  const expiredCount = listings.filter((ad) => getListingLifecycle(ad) === 'expired').length;

  return {
    netCash,
    voidedTotal,
    freeCompDays,
    activePaidCount,
    activeCompCount,
    expiringCount,
    expiredCount,
    projectedRenewals: (expiringCount + expiredCount) * standardMonthly,
    byCategory,
  };
}

export function buildPaymentReceiptText(tx, listing) {
  const statusLine = tx.type === 'Free Comp' ? '₱0.00 FREE COMP' : `${formatPHP(tx.amountPHP)} PAID`;
  return [
    '=== CLARKHUB PAYMENT ACKNOWLEDGMENT ===',
    '(Non-VAT • Local Community Bulletin Board)',
    `Receipt ID: ${tx.id}`,
    `Date: ${tx.date}`,
    `Ad Code: ${tx.adCode}`,
    `Listing: ${tx.adTitle}`,
    `Action: +${tx.daysAdded} Days (${tx.type})`,
    `New Expiry: ${listing?.expiresAt ? formatShortDate(listing.expiresAt) : 'Updated'}`,
    `Method / Ref: ${tx.method} • ${tx.refNumber || 'N/A'}`,
    `Amount: ${statusLine}`,
    tx.note ? `Note: ${tx.note}` : null,
    '=======================================',
  ]
    .filter(Boolean)
    .join('\n');
}

function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation so mobile browsers finish initiating the download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportLedgerToCSV(ledger = []) {
  const headers = ['ID', 'Date', 'AdCode', 'Title', 'Category', 'Type', 'DaysAdded', 'AmountPHP', 'Method', 'RefNumber', 'Note'];
  const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = ledger.map((tx) =>
    [
      tx.id,
      tx.date,
      tx.adCode,
      tx.adTitle,
      tx.category,
      tx.type,
      tx.daysAdded,
      tx.amountPHP,
      tx.method,
      tx.refNumber,
      tx.note,
    ]
      .map(escapeCell)
      .join(',')
  );
  // Prepend UTF-8 BOM so Excel renders ₱ cleanly
  const csv = `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
  triggerFileDownload(csv, `clarkhub-ledger-${getTodayISO()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportBackupJSON(payload) {
  const json = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: '8.2',
      ...payload,
    },
    null,
    2
  );
  triggerFileDownload(json, `clarkhub-backup-${getTodayISO()}.json`, 'application/json');
}

export function generateListingsJsSnippet(listings = []) {
  return `// src/data/listings.js (Exported ${getTodayISO()})\n\nexport const INITIAL_LISTINGS = ${JSON.stringify(
    listings,
    null,
    2
  )};\n`;
}

// --- SAFE LOCALSTORAGE HELPERS ---

export function safeLoadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function safeSaveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore private-browsing quota errors
  }
}
