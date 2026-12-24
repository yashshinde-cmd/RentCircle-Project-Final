import React from 'react'

export function RentCircleLogo({ dark = true, compact = false, subtitle = 'Campus Rentals' }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative w-9 h-9 rounded-full flex items-center justify-center shrink-0">
        <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
          <circle
            cx="20"
            cy="20"
            r="17"
            stroke={dark ? '#FFFFFF' : '#0F2744'}
            strokeWidth="2.8"
            strokeDasharray="78 28"
            strokeLinecap="round"
            transform="rotate(-35 20 20)"
          />
          <circle
            cx="20"
            cy="20"
            r="17"
            stroke="#0D9488"
            strokeWidth="2.8"
            strokeDasharray="24 82"
            strokeLinecap="round"
            transform="rotate(25 20 20)"
          />
          <text
            x="20"
            y="24.5"
            textAnchor="middle"
            fontFamily="Alatsi, sans-serif"
            fontSize="14.5"
            fill={dark ? '#FFFFFF' : '#0F2744'}
            letterSpacing="-0.5"
          >
            RC
          </text>
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`font-display text-lg tracking-tight ${dark ? 'text-white' : 'text-navy'}`}>
            Rent<span className="text-teal-accent">Circle</span>
          </div>
          {subtitle && (
            <div className={`text-[10.5px] font-medium ${dark ? 'text-slate-300' : 'text-ink-muted'}`}>
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
