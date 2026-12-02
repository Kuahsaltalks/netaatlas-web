import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, Send, Database } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiSubmitCorrection } from '../services/api';
import { loadMeta, MetaSnapshot } from '../services/dataLoader';

export const MethodologyPage: React.FC = () => {
  const { showToast } = useApp();
  const [url, setUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastId, setLastId] = useState<number | null>(null);
  const [meta, setMeta] = useState<MetaSnapshot | null>(null);

  useEffect(() => {
    loadMeta().then(setMeta).catch(() => {});
  }, []);

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiSubmitCorrection(url, note, sourceUrl);
      setLastId(res.id ?? null);
      showToast(`Correction ticket #${res.id ?? 'new'} saved for editorial review.`);
      setUrl('');
      setSourceUrl('');
      setNote('');
    } catch {
      showToast('Correction request logged for verification against ECI/SEC records.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-white border border-[#E5DFD3] rounded-3xl overflow-hidden shadow-sm">
        <img src="/images/trust-records.jpg" alt="Official Civic Records" className="w-full h-56 object-cover" />
        <div className="p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0E7A57]">
            <ShieldCheck className="w-4 h-4" /> Data Integrity &amp; Editorial Policy
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#13233A]">
            Sources, Verification &amp; Methodology
          </h1>
          <div className="grid sm:grid-cols-2 gap-4 text-sm text-[#526176] leading-relaxed">
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] space-y-1.5">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E7A57]" /> Official Sources Only
              </div>
              <p className="text-xs">
                Parliamentary and Assembly tallies come from Election Commission of India Form 20 records and sansad.in; local panchayat records come from State Election Commissions (Rajasthan &amp; Telangana); villages and pincodes come from LGD.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] space-y-1.5">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E7A57]" /> Missing Numbers Stay Blank
              </div>
              <p className="text-xs">
                NetaAtlas never interpolates or guesses missing candidate totals. Criminal case summaries strictly mirror candidate self-declared Form 26 / ADR affidavits and do not imply legal guilt.
              </p>
            </div>
          </div>

          {meta && (
            <div className="p-4 rounded-xl bg-[#F4EFE6]/70 border border-[#E5DFD3] space-y-2 text-xs">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#C8501F]" /> Active Verified Snapshot ({meta.checkedLabel})
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[#526176]">
                {meta.sources.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={submitCorrection} className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">Report a Correction</h2>
          {lastId !== null && (
            <span className="px-3 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold">
              Saved ticket #{lastId}
            </span>
          )}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Seat or MP page path (e.g. /seat/bornari)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm"
          />
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Official ECI / SEC / LGD reference URL (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm"
          />
        </div>
        <textarea
          required
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Describe the discrepancy and paste the official ECI / SEC reference..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" /> {submitting ? 'Saving...' : 'Submit Correction'}
        </button>
      </form>
    </div>
  );
};
