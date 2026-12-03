// src/components/LocalHubTab.jsx
import React, { useMemo, useState } from 'react';
import {
  Phone,
  Search,
  Copy,
  ThumbsUp,
  AlertTriangle,
  MessageSquare,
  Mail,
  X,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { HOTLINE_AREAS, HOTLINE_TYPES } from '../data/hotlines';
import { buildTelHref, buildSmsHref } from '../utils/helpers';

export default function LocalHubTab({
  hotlines = [],
  upvotedHotlineIds = [],
  onToggleUpvote,
  config,
  onNotify,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [selectedType, setSelectedType] = useState('All');

  const filteredHotlines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hotlines.filter((hl) => {
      if (selectedArea !== 'All Areas' && !(hl.areas || []).includes(selectedArea)) return false;
      if (selectedType !== 'All' && hl.type !== selectedType) return false;
      if (!q) return true;
      const blob = [
        hl.title,
        hl.type,
        ...(hl.areas || []),
        ...(hl.phones || []).map((p) => `${p.label} ${p.number}`),
        ...(hl.details || []).map((d) => `${d.label} ${d.value}`),
      ]
        .join(' ')
        .toLowerCase();
      return blob.includes(q);
    });
  }, [hotlines, searchQuery, selectedArea, selectedType]);

  const copyPhone = async (number) => {
    try {
      await navigator.clipboard.writeText(number);
      onNotify(`Copied ${number}`);
    } catch {
      onNotify(`Number: ${number}`);
    }
  };

  const suggestBody =
    'Hi ClarkHub, I want to suggest or update a Pampanga hotline/utility entry:\nName/Office: [Enter Office]\nArea: [Clark / Mabalacat / Angeles]\nNumber/Info: [Enter Details]';

  return (
    <div className="p-3.5 space-y-3 pb-12">
      {/* URGENT 24/7 QUICK-DIAL EMERGENCY BANNER */}
      <div className="bg-red-600 text-white rounded-2xl p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-200" />
          <div>
            <h2 className="text-sm font-extrabold leading-tight">Emergency Quick Dial (24/7)</h2>
            <p className="text-[11px] text-red-100 mt-0.5">
              Always free & accessible offline once opened. State your barangay & nearest Clark Gate first.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={buildTelHref('911')}
            className="py-2 px-3 rounded-xl bg-white text-red-700 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs"
          >
            <Phone className="w-3.5 h-3.5" />
            Call 911 Now
          </a>
          <a
            href={buildTelHref('045-599-9000')}
            className="py-2 px-3 rounded-xl bg-red-800/80 border border-red-400/50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5" />
            CDC Clark 24/7
          </a>
        </div>
      </div>

      {/* SEARCH & AREA/TYPE FILTERS */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search police, ambulance, PELCO II, hospital, shuttle..."
            className="w-full pl-9 pr-8 py-2.5 text-xs bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-[#0F3D5E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {HOTLINE_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setSelectedArea(area)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                selectedArea === area
                  ? 'bg-[#0F3D5E] text-white border-[#0F3D5E]'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {area}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {HOTLINE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                selectedType === type
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* HOTLINE CARDS */}
      <div className="space-y-2.5">
        {filteredHotlines.map((hl) => {
          const isUpvoted = upvotedHotlineIds.includes(hl.id);
          const outdatedSms = `HOTLINE UPDATE [${hl.id}] (${hl.title}):\nIssue: [Wrong number / Busy / New number is...]`;

          return (
            <div
              key={hl.id}
              className={`bg-white rounded-2xl border p-3.5 space-y-2.5 shadow-2xs ${
                hl.isEmergency ? 'border-red-200/80' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        hl.isEmergency ? 'bg-red-100 text-red-700' : 'bg-sky-50 text-[#0F3D5E]'
                      }`}
                    >
                      {hl.type}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Checked {hl.verifiedDate}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-1">{hl.title}</h3>
                  <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    {(hl.areas || []).join(' • ')}
                  </p>
                </div>
              </div>

              {/* 1-TAP PHONE NUMBERS */}
              {hl.phones?.length > 0 && (
                <div className="space-y-1.5">
                  {hl.phones.map((p) => (
                    <div
                      key={`${hl.id}-${p.number}`}
                      className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-500 truncate">{p.label}</p>
                        <p className="text-xs font-mono font-extrabold text-slate-900">{p.number}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => copyPhone(p.number)}
                          title="Copy number"
                          className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={buildTelHref(p.number)}
                          className={`px-3 py-1.5 rounded-lg text-white text-[11px] font-bold flex items-center gap-1 ${
                            hl.isEmergency ? 'bg-red-600' : 'bg-[#0F3D5E]'
                          }`}
                        >
                          <Phone className="w-3 h-3" />
                          Call
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* EXTRA DETAILS / COMMUTE TIPS */}
              {hl.details?.length > 0 && (
                <div className="space-y-1 text-[11px] bg-slate-50/70 rounded-xl p-2.5 border border-slate-100">
                  {hl.details.map((d, idx) => (
                    <p key={idx} className="text-slate-600 leading-snug">
                      <strong className="text-slate-800">{d.label}:</strong> {d.value}
                    </p>
                  ))}
                </div>
              )}

              {/* ONE-VOTE-PER-DEVICE CONFIRMATION & OUTDATED FLAG */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                <button
                  type="button"
                  onClick={() => onToggleUpvote(hl.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition ${
                    isUpvoted
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" />
                  Confirmed Working ({hl.upvotes || 0})
                </button>

                <a
                  href={buildSmsHref(config.adminPhone, outdatedSms)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-red-600"
                >
                  Outdated?
                </a>
              </div>
            </div>
          );
        })}

        {filteredHotlines.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
            No hotlines match that filter.
          </div>
        )}
      </div>

      {/* SUGGEST A MISSING HOTLINE CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
        <div>
          <h3 className="text-xs font-extrabold text-slate-900">Missing a Barangay or Utility Hotline?</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Help fellow Clark, Mabalacat & Angeles residents — send a quick update with zero login needed.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <a
            href={buildSmsHref(config.adminPhone, suggestBody)}
            className="py-2 px-3 rounded-xl bg-[#0F3D5E] text-white font-bold flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Suggest via SMS
          </a>
          <a
            href={`mailto:${config.adminEmail}?subject=${encodeURIComponent(
              'ClarkHub Hotline Suggestion'
            )}&body=${encodeURIComponent(suggestBody)}`}
            className="py-2 px-3 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5" />
            Suggest via Email
          </a>
        </div>
      </div>
    </div>
  );
}
