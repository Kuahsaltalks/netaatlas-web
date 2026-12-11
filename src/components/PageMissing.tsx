// "This page does not exist", with two ways on. Used for unknown addresses and for states without a 2027 page.
import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { pageTitle } from '../lib/titles';
import { usePageTitle } from './InnerParts';

export const PageMissing: React.FC = () => {
  const { lang } = useApp();
  const hi = lang === 'hi';
  usePageTitle(pageTitle('missing', lang));
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-editorial text-3xl text-[#13233A]">{hi ? 'यह पेज नहीं मिला' : 'Page not found'}</h1>
      <p className="text-base text-[#526176]">
        {hi ? 'यह पता मौजूद नहीं है। अपने सांसद, विधायक या सरपंच को खोजें।' : 'This address does not exist. Search for your MP, MLA or sarpanch instead.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/" className="inline-flex items-center min-h-[44px] px-5 rounded-xl bg-[#13233A] text-white text-sm font-bold">
          {hi ? 'होम पेज' : 'Home page'}
        </Link>
        <Link to="/netas" className="inline-flex items-center min-h-[44px] px-5 rounded-xl border border-[#E5DFD3] bg-white text-[#13233A] text-sm font-bold">
          {hi ? 'नेता खोजें' : 'Find your neta'}
        </Link>
      </div>
    </div>
  );
};
