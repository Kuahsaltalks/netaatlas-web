import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bell,
  BellRing,
  MessageCircle,
  Copy,
  CheckCircle2,
  ArrowLeft,
  Clock,
  FileCheck2,
} from 'lucide-react';
import { findSeatBySlug, RealSeatRecord } from '../services/dataLoader';
import { useApp } from '../context/AppContext';

export const SeatPage: React.FC = () => {
  const { slug = 'local-2026-rajasthan-bornari' } = useParams<{ slug: string }>();
  const { openWhatsApp, followedSeats, toggleFollowSeat, showToast } = useApp();
  const [seat, setSeat] = useState<RealSeatRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    findSeatBySlug(slug)
      .then((res) => {
        if (!alive) return;
        setSeat(res);
        setLoading(false);
      })
      .catch(() => {
        if (alive) {
          setSeat(null);
          setLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#526176]">
        Loading verified official constituency record...
      </div>
    );
  }

  if (!seat) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-[#13233A]">Seat record not found</h1>
        <p className="text-sm text-[#526176]">
          No verified snapshot record matched <code className="font-mono">{slug}</code>.
        </p>
        <Link
          to="/"
          className="inline-flex px-5 py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold"
        >
          Return to NetaAtlas Home
        </Link>
      </div>
    );
  }

  const isFollowed = followedSeats.includes(seat.slug);

  const handleCopyPermalink = () => {
    navigator.clipboard?.writeText(`https://${seat.permalink}`);
    showToast('Permanent seat URL copied!');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/state/${seat.stateSlug}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526176] hover:text-[#13233A]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All {seat.state} Seats
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono px-3 py-1 rounded-lg bg-white border border-[#E5DFD3] text-[#526176]">
            {seat.permalink}
          </span>
          <button
            onClick={handleCopyPermalink}
            className="p-1.5 rounded-lg bg-white border border-[#E5DFD3] text-[#526176] hover:text-[#13233A]"
            title="Copy permanent link"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E5DFD3] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E7A57] text-white text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {seat.statusLabel}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F4EFE6] text-xs font-semibold text-[#526176]">
                {seat.level} {seat.year}
              </span>
              {seat.constituencyNo > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] text-xs font-mono text-[#526176]">
                  Seat #{seat.constituencyNo}
                </span>
              )}
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#13233A]">
              {seat.title}
            </h1>
            <p className="text-sm text-[#526176]">
              State:{' '}
              <Link to={`/state/${seat.stateSlug}`} className="font-bold text-[#C8501F] hover:underline">
                {seat.state}
              </Link>{' '}
              • Category: <strong className="text-[#13233A]">{seat.seatType}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => toggleFollowSeat(seat.slug, seat.title)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition ${
                isFollowed
                  ? 'bg-[#FDF0E9] border-[#C8501F] text-[#C8501F]'
                  : 'bg-[#FAF8F4] border-[#E5DFD3] text-[#13233A] hover:border-[#13233A]'
              }`}
            >
              {isFollowed ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
              {isFollowed ? 'Following Seat' : 'Follow Seat Alerts'}
            </button>

            <button
              onClick={() =>
                openWhatsApp({
                  title: `${seat.title} (${seat.state}) — ${seat.level} ${seat.year}`,
                  status: seat.statusLabel,
                  leaderLine: `Winner: ${seat.leaderName} (${seat.leaderParty})`,
                  margin: seat.margin,
                  source: `${seat.sourceName} (${seat.checkedAt})`,
                  url: seat.permalink,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#128C7E] hover:bg-[#0f766a] text-white text-xs font-bold transition shadow-xs"
            >
              <MessageCircle className="w-4 h-4" />
              Share on WhatsApp
            </button>
          </div>
        </div>

        {/* Winner Highlight Box */}
        <div className="grid md:grid-cols-12 gap-4 p-5 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] items-center tabular">
          <div className="md:col-span-5 flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0"
              style={{ backgroundColor: seat.leaderPartyColor }}
            >
              {seat.leaderName
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')}
            </div>
            <div>
              <div className="text-xs font-semibold text-[#526176]">Declared Winner</div>
              <div className="font-editorial text-2xl font-semibold text-[#13233A]">{seat.leaderName}</div>
              <div className="text-xs font-semibold text-[#526176]">{seat.leaderParty}</div>
            </div>
          </div>

          <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-[#E5DFD3] pt-3 md:pt-0 md:pl-5">
            <div className="text-xs text-[#526176]">Margin</div>
            <div className="text-2xl font-extrabold text-[#0E7A57]">{seat.margin}</div>
            <div className="text-xs text-[#526176]">{seat.marginPct} of valid votes</div>
          </div>

          <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-[#E5DFD3] pt-3 md:pt-0 md:pl-5 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#13233A]">
              <FileCheck2 className="w-4 h-4 text-[#0E7A57] shrink-0" />
              <span>{seat.sourceName}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#526176]">
              <Clock className="w-3.5 h-3.5" />
              <span>{seat.checkedAt}</span>
            </div>
          </div>
        </div>

        {/* Turnout KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular">
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Electors</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{seat.electors}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Valid Votes</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{seat.totalVotes}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Turnout</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{seat.turnout}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Total Candidates</div>
            <div className="text-lg font-extrabold text-[#526176] mt-0.5">{seat.totalCandidates}</div>
          </div>
        </div>

        {seat.affidavit && (
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-bold text-[#13233A]">
                Form 26 Sworn Affidavit Disclosure (2024 Winner)
              </div>
              <div className="text-[#526176]">
                Declared cases: <strong>{seat.affidavit.declaredCases}</strong> · Serious charges:{' '}
                <strong>{seat.affidavit.hasSeriousDeclared ? 'Yes (declared)' : 'None'}</strong> · Convictions:{' '}
                <strong>{seat.affidavit.convictionsDeclared}</strong>
              </div>
            </div>
            <a
              href={seat.affidavit.affidavitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white border border-[#E5DFD3] hover:border-[#C8501F] font-bold text-[#13233A]"
            >
              View Official ADR / Form 26 PDF →
            </a>
          </div>
        )}

        {/* Real Candidate Breakdown Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#13233A]">
              Candidates &amp; Vote Share
            </h2>
            <span className="text-xs text-[#526176]">Missing/unopposed figures remain blank (—)</span>
          </div>
          <div className="border border-[#E5DFD3] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm tabular">
                <thead className="bg-[#F4EFE6] border-b border-[#E5DFD3] text-[11px] uppercase text-[#526176]">
                  <tr>
                    <th className="px-4 py-3 font-bold">#</th>
                    <th className="px-4 py-3 font-bold">Candidate</th>
                    <th className="px-4 py-3 font-bold">Party</th>
                    <th className="px-4 py-3 font-bold text-right">Votes</th>
                    <th className="px-4 py-3 font-bold">Share</th>
                    <th className="px-4 py-3 font-bold text-right">Follow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD3]">
                  {seat.candidates.map((c) => (
                    <tr key={`${c.rank}-${c.name}`} className={c.isWinner ? 'bg-[#E6F4EE]/35' : ''}>
                      <td className="px-4 py-3 font-mono text-xs text-[#526176]">{c.rank}</td>
                      <td className="px-4 py-3 font-bold text-[#13233A]">
                        {c.name}
                        {c.isWinner && (
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-[#0E7A57] text-white text-[10px] font-bold">
                            Winner
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.partyColor }} />
                          {c.party}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">
                        {c.votes ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        {c.share !== null ? (
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 rounded-full bg-[#F4EFE6] overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${c.share}%`, backgroundColor: c.partyColor }} />
                            </div>
                            <span className="text-xs font-semibold">{c.share}%</span>
                          </div>
                        ) : (
                          <span className="text-xs text-[#526176]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => toggleFollowSeat(`${seat.slug}-${c.rank}`, c.name)}
                          className="p-1.5 rounded-lg border border-[#E5DFD3] hover:bg-[#FAF8F4]"
                          title={`Follow ${c.name}`}
                        >
                          <Bell className="w-3.5 h-3.5 text-[#526176]" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#526176]">
        <span>
          Validation status: <strong className="text-[#0E7A57]">{seat.validationPassed ? 'Sum-check verified' : 'Held for review'}</strong>
        </span>
        <Link to="/methodology" className="font-bold text-[#C8501F] hover:underline">
          Report a correction with official record →
        </Link>
      </div>
    </div>
  );
};
