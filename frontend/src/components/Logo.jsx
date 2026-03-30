import React from 'react';

export default function Logo({ className = '', variant = 'dark' }) {
  const isDark = variant === 'dark';
  
  return (
    <div className={`font-['Outfit'] leading-none tracking-tight flex items-baseline ${className}`}>
      <span 
        className={`font-bold ${isDark ? 'text-white' : 'text-[#002D1E]'}`} 
        style={{ fontSize: '83.4%' }}
      >
        Octa
      </span>
      <span 
        className="font-black text-[#00FF33]"
      >
        .
      </span>
    </div>
  );
}
