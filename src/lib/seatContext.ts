// Gathers what the sentences about one assembly seat need (src/lib/words27.js), from the state's results and the 2027 facts.
// scripts/make-pages.mjs does the same from the raw files, and both hand the result to the same sentences.
import { houseSize } from '../data/assemblies';
import { partyFullName, partyShort } from '../data/party';
import { stateName } from '../data/stateNamesHi';
import type { RealSeatRecord } from '../services/dataLoader';
import type { Language } from './lang';
import { isNota, partyInWords, rankCandidates, resultsOfSeat, toNum } from './seats';
import { changeOf, depositsLost, tidyPlace, voteOf, type Facts27, type SeatContext } from './words27';

/** Today in India, "2026-12-11". */
export const todayIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

const fem = (sex: string | null | undefined) => sex === 'F' || sex === 'Female';

/** All votes ÷ all voters of the state's last general election (a by-election is compared with the same year's). */
export function stateTurnout(seats: RealSeatRecord[], year: string): number | null {
  const full = seats
    .filter((x) => x.level === 'Assembly' && x.year === year && !x.isByElection)
    .map((x) => [toNum(x.totalVotes), toNum(x.electors)] as const)
    .filter(([a, b]) => a && b);
  return full.length > 3 ? (full.reduce((a, x) => a + x[0]!, 0) / full.reduce((a, x) => a + x[1]!, 0)) * 100 : null;
}

export function seatContext(r: RealSeatRecord, seats: RealSeatRecord[], file: Facts27, lang: Language): SeatContext {
  const all = resultsOfSeat(seats, r);
  const general = [...all].reverse().find((x) => !x.isByElection) || r;
  const { real } = rankCandidates(r);
  const w = real[0];
  const second = real[1];
  const unopposed = r.status === 'unopposed';
  const cast = toNum(r.totalVotes);
  const voters = toNum(r.electors);
  const margin = unopposed ? null : (r.marginNum ?? (w.votesNum !== null && second?.votesNum != null ? w.votesNum - second.votesNum : null));
  const gw = rankCandidates(general).real[0];
  const short = (code: string) => partyShort(code, lang);
  const house = houseSize(r.stateSlug, seats.filter((x) => x.level === 'Assembly' && !x.isByElection && x.year === general.year).length);
  return {
    lang,
    today: todayIso(),
    place: tidyPlace(general.title),
    placeEn: tidyPlace((general as { titleEn?: string }).titleEn || general.title),
    st: stateName(r.state, lang),
    house,
    no: general.constituencyNo,
    type: r.seatType,
    genYear: general.year,
    termEnds: file.termEnds[r.stateSlug],
    vote: voteOf(file, r.stateSlug, general.constituencyNo, lang),
    res: {
      year: r.year,
      bye: Boolean(r.isByElection),
      unopposed,
      name: w.name,
      f: fem(w.sex),
      party: short(w.party),
      partyFull: lang === 'hi' ? short(w.party) : partyFullName(w.party),
      partyName: partyInWords(w.party, lang),
      votes: w.votesNum,
      margin,
      share: margin !== null && cast ? (margin / cast) * 100 : null,
      voteShare: w.share ?? (cast && w.votesNum ? (w.votesNum / cast) * 100 : null),
      cast,
      voters,
      turnout: cast && voters && cast <= voters ? (cast / voters) * 100 : null,
      avg: r.isByElection ? null : stateTurnout(seats, r.year),
      people: unopposed ? null : real.length,
      lost: depositsLost(r.candidates.map((k) => ({ votes: k.votesNum, won: k.isWinner, nota: isNota(k) }))),
      ru: !unopposed && second && second.votesNum !== null ? { name: second.name, f: fem(second.sex), party: short(second.party), partyName: partyInWords(second.party, lang), votes: second.votesNum } : null,
    },
    change: changeOf(file, r.slug, r.year, r.isByElection),
    gen: r.isByElection && general !== r ? { year: general.year, name: gw.name, f: fem(gw.sex), party: short(gw.party) } : null,
  };
}
