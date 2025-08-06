'use client'

import { RotateCcw, User } from 'lucide-react'

interface ViewToggleProps {
  viewMode: 'front' | 'back'
  onViewChange: (mode: 'front' | 'back') => void
}

export default function ViewToggle({ viewMode, onViewChange }: ViewToggleProps) {
  return (
    <div className="flex items-center gap-1 bg-white/10 rounded-lg p-1">
      <button
        onClick={() => onViewChange('front')}
        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
          viewMode === 'front'
            ? 'bg-blue-500 text-white shadow-lg'
            : 'text-white/80 hover:text-white hover:bg-white/5'
        }`}
      >
        <User className="h-4 w-4" />
        Front
      </button>
      <button
        onClick={() => onViewChange('back')}
        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
          viewMode === 'back'
            ? 'bg-blue-500 text-white shadow-lg'
            : 'text-white/80 hover:text-white hover:bg-white/5'
        }`}
      >
        <RotateCcw className="h-4 w-4" />
        Back
      </button>
    </div>
  )
}