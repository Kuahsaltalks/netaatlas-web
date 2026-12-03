import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Compass, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';

export interface FunnelStepNode {
  labelEn: string;
  labelHi: string;
  to?: string;
}

interface CivicFunnelHeaderProps {
  currentDepth: 1 | 2 | 3 | 4;
  trail: FunnelStepNode[];
  guideEn: string;
  guideHi: string;
}

export const CivicFunnelHeader: React.FC<CivicFunnelHeaderProps> = ({
  currentDepth,
  trail,
  guideEn,
  guideHi,
}) => {
  const { lang } = useApp();

  const ladder = [
    { step: 1, en: '1. India', hi: '1. भारत' },
    { step: 2, en: '2. State / Local', hi: '2. राज्य / क्षेत्र' },
    { step: 3, en: '3. Seat Tally', hi: '3. सीट व वोट' },
    { step: 4, en: '4. Leader Record', hi: '4. नेता हलफनामा' },
  ];

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Clean clickable breadcrumb trail */}
        <nav
          aria-label={lang === 'hi' ? 'गहराई पथ' : 'Exploration Trail'}
          className="flex flex-wrap items-center gap-1 text-xs font-medium text-[#526176]"
        >
          {trail.map((node, idx) => {
            const isLast = idx === trail.length - 1;
            return (
              <React.Fragment key={`${node.labelEn}-${idx}`}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#526176]/60 shrink-0" aria-hidden="true" />}
                {node.to && !isLast ? (
                  <Link
                    to={node.to}
                    className="hover:text-[#C8501F] hover:underline font-semibold transition"
                  >
                    {lang === 'hi' ? node.labelHi : node.labelEn}
                  </Link>
                ) : (
                  <span className="font-bold text-[#13233A]">
                    {lang === 'hi' ? node.labelHi : node.labelEn}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Visual 4-tier ladder showing user how deep they can explore */}
        <div className="hidden md:flex items-center gap-1 bg-[#FAF8F4] px-2 py-1 rounded-xl border border-[#E5DFD3] text-[10px] font-bold">
          <Layers className="w-3 h-3 text-[#C8501F] mr-0.5" aria-hidden="true" />
          {ladder.map((item) => (
            <span
              key={item.step}
              className={`px-2 py-0.5 rounded-lg transition ${
                item.step === currentDepth
                  ? 'bg-[#C8501F] text-white'
                  : item.step < currentDepth
                    ? 'bg-[#E6F4EE] text-[#0E7A57]'
                    : 'text-[#526176]/75'
              }`}
            >
              {lang === 'hi' ? item.hi : item.en}
            </span>
          ))}
        </div>
      </div>

      <div className="text-[11px] sm:text-xs text-[#526176] bg-[#FAF8F4] rounded-xl px-3 py-2 border border-[#E5DFD3]/70 flex items-center gap-2">
        <Compass className="w-3.5 h-3.5 text-[#C8501F] shrink-0" aria-hidden="true" />
        <span>{lang === 'hi' ? guideHi : guideEn}</span>
      </div>
    </div>
  );
};

export interface FunnelDestinationCard {
  badgeEn: string;
  badgeHi: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  ctaEn: string;
  ctaHi: string;
  to: string;
  accent?: 'orange' | 'green' | 'navy';
}

interface CivicNextStepsSectionProps {
  headingEn?: string;
  headingHi?: string;
  subEn?: string;
  subHi?: string;
  cards: FunnelDestinationCard[];
}

export const CivicNextStepsSection: React.FC<CivicNextStepsSectionProps> = ({
  headingEn = 'Continue Exploring Deeper',
  headingHi = 'आगे और गहराई से जानें',
  subEn = 'Follow verified local links below to inspect neighboring seats, representative court affidavits, or your village records.',
  subHi = 'नीचे दिए गए सत्यापित विकल्पों से अगली सीट, नेता का हलफनामा या अपने गाँव का रिकॉर्ड देखें।',
  cards,
}) => {
  const { lang } = useApp();

  if (cards.length === 0) return null;

  return (
    <section className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 shadow-2xs space-y-5">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
          {lang === 'hi' ? 'अगला चरण · गहन जानकारी' : 'NEXT STEP · EXPLORE FURTHER'}
        </div>
        <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A] mt-0.5">
          {lang === 'hi' ? headingHi : headingEn}
        </h2>
        <p className="text-xs sm:text-sm text-[#526176] mt-1">{lang === 'hi' ? subHi : subEn}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const badgeStyle =
            card.accent === 'green'
              ? 'bg-[#E6F4EE] text-[#0E7A57]'
              : card.accent === 'navy'
                ? 'bg-[#13233A]/10 text-[#13233A]'
                : 'bg-[#FDF0E9] text-[#A63E14]';
          const btnStyle =
            card.accent === 'green'
              ? 'text-[#0E7A57]'
              : card.accent === 'navy'
                ? 'text-[#13233A]'
                : 'text-[#C8501F]';

          return (
            <Link
              key={`${card.to}-${card.titleEn}`}
              to={card.to}
              className="group bg-[#FAF8F4] hover:bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition shadow-2xs hover:shadow-md min-w-0"
            >
              <div className="space-y-2 min-w-0">
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeStyle}`}>
                  {lang === 'hi' ? card.badgeHi : card.badgeEn}
                </span>
                <h3 className="font-bold text-base text-[#13233A] group-hover:text-[#C8501F] transition leading-snug">
                  {lang === 'hi' ? card.titleHi : card.titleEn}
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  {lang === 'hi' ? card.descHi : card.descEn}
                </p>
              </div>
              <div className={`pt-2 border-t border-[#E5DFD3] inline-flex items-center justify-between text-xs font-bold ${btnStyle}`}>
                <span>{lang === 'hi' ? card.ctaHi : card.ctaEn}</span>
                <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition" aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
