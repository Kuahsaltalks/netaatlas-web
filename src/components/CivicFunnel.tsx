import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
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

/**
 * Breadcrumb path only (Home › State › Seat). The step bar ("Level 4") and the guide line were removed
 * for plain words (handoff C4). currentDepth/guide props are kept so callers don't change.
 */
export const CivicFunnelHeader: React.FC<CivicFunnelHeaderProps> = ({ trail }) => {
  const { lang } = useApp();
  return (
    <nav aria-label={lang === 'hi' ? 'आप यहाँ हैं' : 'You are here'} className="flex flex-wrap items-center gap-x-1 text-sm font-medium text-[#526176]">
      {trail.map((node, idx) => {
        const isLast = idx === trail.length - 1;
        return (
          <React.Fragment key={`${node.labelEn}-${idx}`}>
            {idx > 0 && <ChevronRight className="w-4 h-4 text-[#526176]/60 shrink-0" aria-hidden="true" />}
            {node.to && !isLast ? (
              <Link to={node.to} className="inline-flex items-center min-h-[44px] hover:text-[#C8501F] hover:underline font-semibold transition">
                {lang === 'hi' ? node.labelHi : node.labelEn}
              </Link>
            ) : (
              <span className="inline-flex items-center min-h-[44px] font-bold text-[#13233A]" aria-current="page">
                {lang === 'hi' ? node.labelHi : node.labelEn}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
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
    <section className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#C8501F]">
            {lang === 'hi' ? 'अगला कदम' : 'CONTINUE YOUR CHECK'}
          </span>
          <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[#13233A]">
            {lang === 'hi' ? headingHi : headingEn}
          </h2>
        </div>
        <p className="text-xs text-[#526176] hidden sm:block">{lang === 'hi' ? subHi : subEn}</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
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
              className="group bg-[#FAF8F4] hover:bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-xl p-3.5 flex items-center justify-between gap-3 transition min-w-0"
            >
              <div className="space-y-1 min-w-0">
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${badgeStyle}`}>
                  {lang === 'hi' ? card.badgeHi : card.badgeEn}
                </span>
                <h3 className="font-bold text-sm text-[#13233A] group-hover:text-[#C8501F] transition leading-snug truncate">
                  {lang === 'hi' ? card.titleHi : card.titleEn}
                </h3>
                <p className="text-xs text-[#526176] line-clamp-1">
                  {lang === 'hi' ? card.descHi : card.descEn}
                </p>
              </div>
              <span className={`shrink-0 inline-flex items-center gap-1 text-xs font-bold ${btnStyle}`}>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
