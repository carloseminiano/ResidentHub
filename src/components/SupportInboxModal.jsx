// src/components/SupportInboxModal.jsx
import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Copy,
  Check,
  Lock,
  Unlock,
  MessageCircle,
  Receipt,
  Flag,
  HelpCircle,
  RefreshCw,
  KeyRound,
  SlidersHorizontal,
  PauseCircle,
  PlayCircle,
  Sparkles,
  LogOut,
} from 'lucide-react';
import { supabase } from '../utils/supabase';
import { formatShortDate, safeLoadStorage, safeSaveStorage } from '../utils/helpers';

const INBOX_CREDS_KEY = 'clarkhub_v82_inbox_creds';

const TOPICS = [
  'Listing Support & Manage Ads',
  'Request Payment Receipt',
  'Renew / Top Pin Inquiry',
  'App Concern / Bug',
  'Report a Listing',
];

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export default function SupportInboxModal({ onClose, onNotify }) {
  const [creds, setCreds] = useState(() => safeLoadStorage(INBOX_CREDS_KEY, null));
  const [thread, setThread] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // Setup / Restore form states
  const [mode, setMode] = useState('start'); // 'start' | 'restore'
  const [adCodeInput, setAdCodeInput] = useState('');
  const [topicInput, setTopicInput] = useState(TOPICS[0]);
  const [firstMsgInput, setFirstMsgInput] = useState('');
  const [restoreCode, setRestoreCode] = useState('');
  const [restoreKey, setRestoreKey] = useState('');

  // Active Chat states
  const [messageInput, setMessageInput] = useState('');
  const [manageOpen, setManageOpen] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const feedEndRef = useRef(null);

  const fetchThread = async (targetCreds = creds, silent = false) => {
    if (!targetCreds?.thread_code || !targetCreds?.secret_key) return;
    if (!silent) setLoading(true);
    setError('');
    const { data, error: rpcErr } = await supabase.rpc('get_support_thread', {
      p_thread_code: targetCreds.thread_code,
      p_secret_key: targetCreds.secret_key,
    });
    if (!silent) setLoading(false);

    if (rpcErr || data?.error) {
      setError(data?.error || rpcErr?.message || 'Unable to load inbox.');
      return;
    }
    setThread(data);
  };

  useEffect(() => {
    if (creds) fetchThread(creds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creds]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages?.length]);

  const handleStartThread = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { data, error: rpcErr } = await supabase.rpc('create_support_thread', {
      p_ad_code: adCodeInput.trim() || null,
      p_topic: topicInput,
      p_first_message: firstMsgInput.trim(),
    });
    setLoading(false);

    if (rpcErr || !data?.thread_code) {
      setError(rpcErr?.message || 'Could not start inbox thread. Try again.');
      return;
    }

    const nextCreds = { thread_code: data.thread_code, secret_key: data.secret_key };
    safeSaveStorage(INBOX_CREDS_KEY, nextCreds);
    setCreds(nextCreds);
    onNotify?.(`Private Inbox ${data.thread_code} created!`);
  };

  const handleRestoreThread = async (e) => {
    e.preventDefault();
    if (!restoreCode.trim() || !restoreKey.trim()) {
      setError('Enter both your Thread Code and Secret Key.');
      return;
    }
    const candidate = {
      thread_code: restoreCode.trim().toUpperCase(),
      secret_key: restoreKey.trim().toUpperCase(),
    };
    setLoading(true);
    setError('');
    const { data, error: rpcErr } = await supabase.rpc('get_support_thread', {
      p_thread_code: candidate.thread_code,
      p_secret_key: candidate.secret_key,
    });
    setLoading(false);

    if (rpcErr || data?.error) {
      setError(data?.error || 'Could not find that inbox.');
      return;
    }

    safeSaveStorage(INBOX_CREDS_KEY, candidate);
    setCreds(candidate);
    setThread(data);
    onNotify?.(`Restored Inbox ${candidate.thread_code}.`);
  };

  const handleSendMessage = async (textOverride = null, msgType = 'text') => {
    const body = (textOverride ?? messageInput).trim();
    if (!body || !creds || sending) return;

    setSending(true);
    const { data, error: rpcErr } = await supabase.rpc('send_support_message', {
      p_thread_code: creds.thread_code,
      p_secret_key: creds.secret_key,
      p_body: body,
      p_msg_type: msgType,
    });
    setSending(false);

    if (rpcErr || data?.error) {
      onNotify?.(data?.error || 'Failed to send message.');
      return;
    }

    if (textOverride === null) setMessageInput('');
    fetchThread(creds, true);
  };

  const handleToggleListingStatus = async (newStatus) => {
    if (!creds || togglingStatus) return;
    setTogglingStatus(true);
    const { data, error: rpcErr } = await supabase.rpc('seller_toggle_listing', {
      p_thread_code: creds.thread_code,
      p_secret_key: creds.secret_key,
      p_new_status: newStatus,
    });
    setTogglingStatus(false);

    if (rpcErr || data?.error) {
      onNotify?.(data?.error || 'Could not update listing status.');
      return;
    }

    onNotify?.(`Listing ${thread.ad_code} is now ${newStatus.toUpperCase()}.`);
    fetchThread(creds, true);
  };

  const handleCopyAdLink = async () => {
    if (!thread?.ad_code) return;
    const url = `${window.location.origin}${window.location.pathname}?ad=${encodeURIComponent(thread.ad_code)}`;
    const ok = await copyText(url);
    if (ok) {
      setCopiedLink(true);
      onNotify?.(`Copied ad link for ${thread.ad_code}.`);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const handleCopyCreds = async () => {
    if (!creds) return;
    const text = `ClarkHub Inbox Backup\nThread Code: ${creds.thread_code}\nSecret Key: ${creds.secret_key}`;
    const ok = await copyText(text);
    onNotify?.(ok ? 'Inbox recovery key copied.' : 'Copy failed.');
  };

  const handleSwitchInbox = () => {
    safeSaveStorage(INBOX_CREDS_KEY, null);
    setCreds(null);
    setThread(null);
    setManageOpen(false);
    setError('');
  };

  const listingStatus = thread?.listing?.status || null;
  const isManageAvailable = Boolean(thread?.manage_unlocked);

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/65 flex flex-col justify-end">
      <div className="bg-slate-50 rounded-t-[26px] h-[92%] flex flex-col overflow-hidden shadow-2xl">
        {/* TOP HEADER */}
        <div className="shrink-0 bg-[#0F3D5E] text-white px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-extrabold truncate">
                {thread ? `My Inbox • ${thread.thread_code}` : 'ClarkHub Private Inbox'}
              </h2>
              <p className="text-[10px] text-sky-200 truncate">
                Private to you &amp; Admin • Replies within 12–24 hrs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {thread && (
              <>
                <button
                  type="button"
                  onClick={() => fetchThread(creds)}
                  title="Refresh messages"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleSwitchInbox}
                  title="Switch or close thread"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BODY: EITHER SETUP SCREEN OR LIVE CHAT */}
        {!creds || !thread ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('start');
                  setError('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  mode === 'start' ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-slate-600'
                }`}
              >
                Start New Chat
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('restore');
                  setError('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  mode === 'restore' ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-slate-600'
                }`}
              >
                Restore Inbox
              </button>
            </div>

            {mode === 'start' ? (
              <form onSubmit={handleStartThread} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900">Open a Private Thread</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Manage your ad, request transaction receipts, or report an issue—zero login needed.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Topic</label>
                  <select
                    value={topicInput}
                    onChange={(e) => setTopicInput(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0F3D5E]"
                  >
                    {TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">
                    Ad Code <span className="font-normal text-slate-400">(optional, e.g. CH-101)</span>
                  </label>
                  <input
                    type="text"
                    value={adCodeInput}
                    onChange={(e) => setAdCodeInput(e.target.value.toUpperCase())}
                    placeholder="CH-101"
                    className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0F3D5E]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Message</label>
                  <textarea
                    rows={3}
                    value={firstMsgInput}
                    onChange={(e) => setFirstMsgInput(e.target.value)}
                    placeholder="How can ClarkHub Admin help you today?"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0F3D5E]"
                  />
                </div>

                {error && <p className="text-[11px] font-semibold text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#0F3D5E] text-white text-xs font-extrabold disabled:opacity-60"
                >
                  {loading ? 'Creating Private Inbox...' : 'Open Private Inbox'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRestoreThread} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#0F3D5E]" />
                  <h3 className="text-xs font-extrabold text-slate-900">Restore Saved Inbox</h3>
                </div>
                <p className="text-[11px] text-slate-500">
                  Enter the Thread Code and Secret Key from your previous session.
                </p>

                <input
                  type="text"
                  value={restoreCode}
                  onChange={(e) => setRestoreCode(e.target.value.toUpperCase())}
                  placeholder="Thread Code (e.g. INB-8F2A1)"
                  className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  value={restoreKey}
                  onChange={(e) => setRestoreKey(e.target.value.toUpperCase())}
                  placeholder="6-Character Secret Key"
                  className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-300"
                />

                {error && <p className="text-[11px] font-semibold text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#0F3D5E] text-white text-xs font-extrabold disabled:opacity-60"
                >
                  {loading ? 'Restoring...' : 'Unlock My Inbox'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            {/* PINNED TOP STATUS & MANAGE ADS CARD */}
            <div className="shrink-0 bg-white border-b border-slate-200 p-3 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {thread.ad_code ? (
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-100 text-[#0F3D5E]">
                        {thread.ad_code}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        Support Thread
                      </span>
                    )}

                    {/* MANAGE ADS AVAILABILITY BADGE */}
                    {thread.ad_code && (
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isManageAvailable
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {isManageAvailable ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {isManageAvailable ? 'Manage Ads: Available' : 'Manage Ads: Locked'}
                      </span>
                    )}
                  </div>

                  {thread.listing?.title && (
                    <p className="text-[11px] font-bold text-slate-800 truncate mt-1">
                      {thread.listing.title}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCopyCreds}
                  className="shrink-0 text-[10px] font-bold px-2 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  Save Key
                </button>
              </div>

              {/* PINNED ACTION ROW */}
              {thread.ad_code && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!isManageAvailable}
                    onClick={() => setManageOpen((v) => !v)}
                    className={`py-1.5 px-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                      isManageAvailable
                        ? 'bg-[#0F3D5E] text-white'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    {manageOpen ? 'Close Manage Ads' : 'Manage Ads'}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyAdLink}
                    className="py-1.5 px-2.5 rounded-xl bg-sky-50 text-[#0F3D5E] border border-sky-200 text-[11px] font-bold flex items-center justify-center gap-1.5"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLink ? 'Link Copied' : 'Copy Ad Link'}
                  </button>
                </div>
              )}

              {/* EXPANDABLE INLINE MANAGE ADS PANEL */}
              {manageOpen && isManageAvailable && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700">
                      Current Status:{' '}
                      <span className={listingStatus === 'active' ? 'text-emerald-600' : 'text-amber-600'}>
                        {(listingStatus || 'active').toUpperCase()}
                      </span>
                    </span>
                    {thread.listing?.expiresAt && (
                      <span className="text-[10px] text-slate-400">
                        Exp: {formatShortDate(thread.listing.expiresAt)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {listingStatus === 'active' ? (
                      <button
                        type="button"
                        disabled={togglingStatus}
                        onClick={() => handleToggleListingStatus('paused')}
                        className="py-1.5 px-2 rounded-lg bg-amber-100 text-amber-900 font-bold flex items-center justify-center gap-1"
                      >
                        <PauseCircle className="w-3.5 h-3.5" />
                        Pause / Mark Full
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={togglingStatus}
                        onClick={() => handleToggleListingStatus('active')}
                        className="py-1.5 px-2 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center gap-1"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        Resume Ad
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setManageOpen(false);
                        handleSendMessage(
                          `[REQUEST] Please permanently remove / takedown my listing ${thread.ad_code}.`,
                          'action'
                        );
                      }}
                      className="py-1.5 px-2 rounded-lg bg-white border border-red-200 text-red-600 font-bold"
                    >
                      Request Takedown
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* MESSAGE FEED */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
              {(thread.messages || []).map((msg) => {
                if (msg.sender === 'system') {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <div className="max-w-[92%] bg-slate-200/75 text-slate-700 text-[10px] font-medium px-3 py-1.5 rounded-xl text-center leading-relaxed">
                        {msg.body}
                      </div>
                    </div>
                  );
                }

                if (msg.msg_type === 'receipt') {
                  return (
                    <div key={msg.id} className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-emerald-800 text-[11px] font-extrabold">
                        <Receipt className="w-3.5 h-3.5" />
                        Official Transaction Receipt
                      </div>
                      <pre className="text-[10px] font-mono text-slate-800 whitespace-pre-wrap leading-relaxed bg-white p-2 rounded-xl border border-emerald-100">
                        {msg.body}
                      </pre>
                    </div>
                  );
                }

                const isUser = msg.sender === 'user';
                return (
                  <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#0F3D5E] text-white rounded-br-sm'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                      }`}
                    >
                      {!isUser && (
                        <p className="text-[9px] font-extrabold uppercase tracking-wide text-emerald-600 mb-0.5">
                          ClarkHub Admin
                        </p>
                      )}
                      {msg.body}
                    </div>
                  </div>
                );
              })}
              <div ref={feedEndRef} />
            </div>

            {/* QUICK-ACTION CHIPS + INPUT BAR */}
            <div className="shrink-0 bg-white border-t border-slate-200 p-2.5 space-y-2">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() =>
                    handleSendMessage(
                      `Hi Admin, could you send my transaction receipt here${thread.ad_code ? ` for ${thread.ad_code}` : ''}?`,
                      'action'
                    )
                  }
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold"
                >
                  <Receipt className="w-3 h-3" />
                  Request Receipt
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSendMessage(
                      `Hi Admin, I'd like to renew or add Top Pin${thread.ad_code ? ` for ${thread.ad_code}` : ''}.`,
                      'action'
                    )
                  }
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold"
                >
                  <Sparkles className="w-3 h-3" />
                  Renew / Top Pin
                </button>
                <button
                  type="button"
                  onClick={() => setMessageInput('App / Listing concern: ')}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold"
                >
                  <HelpCircle className="w-3 h-3" />
                  Concern
                </button>
                <button
                  type="button"
                  onClick={() => setMessageInput('Report listing [CH-___]: ')}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold"
                >
                  <Flag className="w-3 h-3" />
                  Report Ad
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Write a message to ClarkHub Admin..."
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0F3D5E]"
                />
                <button
                  type="submit"
                  disabled={sending || !messageInput.trim()}
                  className="p-2.5 rounded-xl bg-[#0F3D5E] text-white disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
