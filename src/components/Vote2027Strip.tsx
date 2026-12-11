// "Voting in early 2027": the five states and the voter list, on the home page and the elections page.
import React from 'react';
import { Link } from 'react-router-dom';
import { IconCalendarEvent, IconChevronRight, IconListCheck } from '@tabler/icons-react';
import { useApp } from '../context/AppContext';
import { VOTING_2027 } from '../lib/words27';

const NAMES: Record<string, [string, string]> = {
  'uttar-pradesh': ['Uttar Pradesh', 'उत्तर प्रदेश'],
  punjab: ['Punjab', 'पंजाब'],
  uttarakhand: ['Uttarakhand', 'उत्तराखंड'],
  manipur: ['Manipur', 'मणिपुर'],
  goa: ['Goa', 'गोवा'],
};

export const Vote2027Strip: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang } = useApp();
  const hi = lang === 'hi';
  return (
    <nav aria-label={hi ? '2027 के चुनाव' : 'Elections in 2027'} className={`rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6 shadow-[0_10px_30px_rgba(15,23,42,0.06)] ${className}`}>
      <div className="flex items-center gap-3">
        <IconCalendarEvent size={26} className="text-[#A8411A] shrink-0" aria-hidden="true" />
        <div>
          <h2 className="text-[19px] sm:text-[21px] font-extrabold leading-tight tracking-tight text-[#13233A]" style={{ fontFamily: 'var(--fd)' }}>
            {hi ? '2027 की शुरुआत में यहाँ चुनाव हैं' : 'These states vote in early 2027'}
          </h2>
          <p className="text-[15px] text-[#526176]">{hi ? 'तारीख, हर सीट, अब तक के उम्मीदवार और वोटर लिस्ट।' : 'Dates, every seat, candidates so far and the voter list.'}</p>
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2.5">
        {VOTING_2027.map((s) => (
          <li key={s}>
            <Link to={`/elections/${s}-2027`} className="inline-flex items-center gap-1.5 min-h-[46px] pl-4 pr-3 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] font-bold text-[15px] text-[#13233A] hover:border-[#C8501F] transition">
              {NAMES[s][hi ? 1 : 0]}
              <IconChevronRight size={17} className="text-[#A8A29E]" aria-hidden="true" />
            </Link>
          </li>
        ))}
        <li>
          <Link to="/voter-list" className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#13233A] font-bold text-[15px] hover:bg-[#1E3352] transition" style={{ color: '#fff' }}>
            <IconListCheck size={19} aria-hidden="true" />
            {hi ? 'वोटर लिस्ट में अपना नाम देखें' : 'Check your name in the voter list'}
          </Link>
        </li>
      </ul>
    </nav>
  );
};
