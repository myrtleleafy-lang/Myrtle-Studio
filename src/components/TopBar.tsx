import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useLife } from '../context/LifeContext';
import type { PrimarySection } from '../types/models';

interface TopBarProps {
  activeSection: PrimarySection;
  onNavigate: (section: PrimarySection) => void;
  onOpenQuickCreate: () => void;
}

const NAV_ITEMS: Array<{ id: PrimarySection; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'diaries', label: 'Diaries' },
  { id: 'creative', label: 'Creative' },
  { id: 'cards', label: 'Cards' },
  { id: 'connections', label: 'Connections' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onNavigate,
  onOpenQuickCreate,
}) => {
  const { profile, isOwner, loginOwner } = useLife();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id: PrimarySection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 dark:bg-[#13161F]/95 backdrop-blur-md border-b border-[#E3DDD2] dark:border-[#262C3D]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="text-lg font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
        >
          {profile.displayName || 'Myrtle Studio'}
        </button>

        {/* Zone 2: Clean single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[#111318] dark:text-[#F4F0E8] font-semibold'
                    : 'text-[#625D53] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#1D4ED8] dark:bg-[#3B82F6]"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {isOwner ? (
            <button
              type="button"
              onClick={onOpenQuickCreate}
              className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              New Entry
            </button>
          ) : (
            <button
              type="button"
              onClick={loginOwner}
              className="px-4 py-2 text-xs font-medium bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] rounded-lg hover:opacity-90 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Owner Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 text-[#111318] dark:text-[#F4F0E8] hover:bg-[#EFEAE0] dark:hover:bg-[#1E2433] rounded-lg border border-[#E3DDD2] dark:border-[#262C3D] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Compact Mobile Drawer */}
      {mobileOpen ? (
        <div className="md:hidden border-t border-[#E3DDD2] dark:border-[#262C3D] bg-[#FFFDF9] dark:bg-[#13161F] px-6 py-4 flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-left py-2.5 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] font-semibold'
                    : 'text-[#5A554C] dark:text-[#A39E93] hover:bg-[#EFEAE0] dark:hover:bg-[#1E2433] hover:text-[#111318] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </header>
  );
};
