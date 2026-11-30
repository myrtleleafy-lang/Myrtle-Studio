import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLife } from '../context/LifeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useLife();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#DFD8CA] dark:border-[#262C3D] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg hover:border-[#111318] dark:hover:border-[#60A5FA] hover:text-[#111318] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
    >
      {isDark ? <Sun className="w-3.5 h-3.5 text-[#FBBF24]" /> : <Moon className="w-3.5 h-3.5" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
};
