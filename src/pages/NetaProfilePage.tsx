import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageCircle,
  FileCheck2,
  Bell,
  Scale,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { loadMlas, loadSansad, RealMLA, RealMP } from '../services/dataLoader';
import { useApp } from '../context/AppContext';

export const NetaProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { openWhatsApp, toggleFollowSeat, followedSeats } = useApp();
  const [mp, setMp] = useState<RealMP | null>(null);
  const [mla, setMla] = useState<RealMLA | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setMp(null);
    setMla(null);
    if (id && id.startsWith('mla-')) {
      loadMlas()
        .then((d) => {
          setMla(d.mlas.find((a) => a.id === id) || null);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      loadSansad()
        .then((d) => {
          setMp(d.mps.find((m) => m.id === id) || d.mps[0] || null);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#526176]">
        Loading verified representative record...
      </div>
    );
  }

  if (!mp && !mla) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-[#13233A]">Representative profile not found</h1>
        <Link to="/netas" className="inline-flex px-5 py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold">
          Browse All MPs &amp; MLAs
        </Link>
      </div>
    );
  }

  const targetId = mp ? mp.id : mla!.id;
  const targetName = mp ? mp.name : mla!.name;
  const targetParty = mp ? mp.party : mla!.party;
  const targetSeat = mp ? mp.seat : mla!.seat;
  const targetState = mp ? mp.state : mla!.state;
  const targetColor = mp ? mp.color : mla!.color;
  const targetSeatSlug = mp ? mp.seatSlug : mla!.seatSlug;
  const isFollowed = followedSeats.includes(targetId);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Link to="/netas" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526176] hover:text-[#13233A]">
          <ArrowLeft className="w-3.5 h-3.5" /> All MPs &amp; MLAs
        </Link>
        {mp ? (
          <Link to="/sansad" className="text-xs font-bold text-[#C8501F] hover:underline">
            Sansad 540 Hemicycle →
          </Link>
        ) : (
          <Link to={`/state/${mla!.stateSlug}`} className="text-xs font-bold text-[#C8501F] hover:underline">
            All {mla!.state} Assembly Seats →
          </Link>
        )}
      </div>

      <div className="bg-white border border-[#E5DFD3] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-extrabold shrink-0"
              style={{ backgroundColor: targetColor }}
            >
              {targetName
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#C8501F]">
                {mp
                  ? 'Member of Parliament • 18th Lok Sabha'
                  : `Member of Legislative Assembly (MLA) • ${mla!.year}${mla!.isByElection ? ' By-Election' : ''}`}
              </div>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#13233A]">{targetName}</h1>
              <p className="text-sm text-[#526176]">
                {mp ? `PC #${mp.constituencyNo}` : `AC #${mla!.constituencyNo}`} · {targetSeat}, {targetState} ·{' '}
                <strong>{mp ? `${mp.partyFull} (${targetParty})` : targetParty}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => toggleFollowSeat(targetId, targetName)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition ${
                isFollowed ? 'bg-[#FDF0E9] border-[#C8501F] text-[#C8501F]' : 'border-[#E5DFD3] text-[#13233A]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              {isFollowed ? 'Following' : 'Follow Leader'}
            </button>
            <button
              onClick={() =>
                openWhatsApp({
                  title: `${targetName} — ${mp ? 'MP' : 'MLA'} (${targetSeat})`,
                  status: `${mp ? '18th Lok Sabha' : `${targetState} Assembly ${mla!.year}`} • ${targetParty}`,
                  leaderLine: `Votes: ${mp ? mp.votes : mla!.votes} (${mp ? mp.voteShare : mla!.voteShare})`,
                  margin: mp ? mp.margin : mla!.margin,
                  source: mp ? 'Parliament of India (sansad.in) & ECI Form 20' : `ECI Form-20 (${mla!.year})`,
                  url: `netaatlas.in/neta/${targetId}`,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#128C7E] text-white text-xs font-bold"
            >
              <MessageCircle className="w-4 h-4" /> Share
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3 tabular">
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">
              {mp ? '2024 Votes' : `${mla!.year} Votes`}
            </div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{mp ? mp.votes : mla!.votes}</div>
            <div className="text-xs text-[#526176]">{mp ? mp.voteShare : mla!.voteShare} share</div>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Win Margin</div>
            <div className="text-lg font-extrabold text-[#0E7A57] mt-0.5">{mp ? mp.margin : mla!.margin}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Seat Turnout</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{mp ? mp.turnout : mla!.turnout}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">
              {mp ? 'Lok Sabha Terms' : 'Education'}
            </div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">
              {mp ? mp.noOfTerms : mla!.education}
            </div>
          </div>
        </div>

        {mp ? (
          <>
            <div className="p-4 rounded-xl border border-[#E5DFD3] space-y-1.5 text-xs">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-[#0E7A57]" /> Official Lok Sabha Profile (sansad.in)
              </div>
              <p className="text-[#526176]">
                Education: <strong>{mp.qualification}</strong> • Profession: <strong>{mp.profession}</strong> • Gender:{' '}
                <strong>{mp.gender}</strong>
                {mp.age ? (
                  <>
                    {' '}
                    • Age: <strong>{mp.age}</strong>
                  </>
                ) : null}
              </p>
              <p className="text-[11px] text-[#526176]">
                Private contact info, residential addresses, and dates of birth are omitted per NetaAtlas privacy standards.
              </p>
            </div>

            {/* Form 26 / ADR Sworn Affidavit Case Disclosure */}
            <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-[#C8501F]" />
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#13233A]">
                      Form 26 Sworn Affidavit — Case Disclosures
                    </h2>
                    <p className="text-[11px] text-[#526176]">
                      Self-declared at ECI nomination &amp; published via ADR summary. Pending cases do not imply guilt.
                    </p>
                  </div>
                </div>
                {mp.affidavitUrl && (
                  <a
                    href={mp.affidavitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5DFD3] text-xs font-bold text-[#13233A] hover:border-[#C8501F]"
                  >
                    Official ADR / Form 26 PDF <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center tabular">
                <div className="p-3 rounded-xl bg-white border border-[#E5DFD3]">
                  <div className="text-[10px] font-bold uppercase text-[#526176]">Declared Cases</div>
                  <div className="text-xl font-extrabold text-[#13233A]">{mp.declaredCases ?? 0}</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E5DFD3]">
                  <div className="text-[10px] font-bold uppercase text-[#526176]">Serious Charges</div>
                  <div className={`text-xl font-extrabold ${mp.hasSeriousDeclared ? 'text-[#C8501F]' : 'text-[#0E7A57]'}`}>
                    {mp.hasSeriousDeclared ? 'Yes (Declared)' : 'None'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E5DFD3]">
                  <div className="text-[10px] font-bold uppercase text-[#526176]">Convictions</div>
                  <div className="text-xl font-extrabold text-[#13233A]">{mp.convictionsDeclared ?? 0}</div>
                </div>
              </div>

              {mp.cases && mp.cases.length > 0 ? (
                <div className="space-y-2.5">
                  {mp.cases.map((c, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-white border border-[#E5DFD3] text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-[#C8501F]" />
                          Case #{idx + 1}: {c.status}
                        </span>
                        {c.chargesFramed && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                            Charges Framed
                          </span>
                        )}
                      </div>
                      {c.court && (
                        <div className="text-[#526176]">
                          <strong>Court / FIR:</strong> {c.court} {c.fir ? `(${c.fir})` : ''}
                        </div>
                      )}
                      {c.acts && (
                        <div className="text-[#526176] leading-relaxed">
                          <strong>Declared Sections:</strong> {c.acts}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#0E7A57] font-medium">
                  Zero pending criminal cases declared in the 2024 ECI Form 26 summary record.
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="p-4 rounded-xl border border-[#E5DFD3] space-y-1.5 text-xs">
            <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[#0E7A57]" /> Verified Assembly Election Record ({mla!.year})
            </div>
            <p className="text-[#526176]">
              Gender: <strong>{mla!.gender}</strong> • Declared Education: <strong>{mla!.education}</strong>
            </p>
          </div>
        )}

        {targetSeatSlug && (
          <Link
            to={`/seat/${targetSeatSlug}`}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
          >
            View Exact Constituency Result ({targetSeat}) →
          </Link>
        )}
      </div>
    </div>
  );
};
