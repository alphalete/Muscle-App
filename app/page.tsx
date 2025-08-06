'use client'

import { useState } from 'react'
import Scene3D from '@/components/Scene3D'
import MusclePanel from '@/components/MusclePanel'
import SearchBar from '@/components/SearchBar'
import ViewToggle from '@/components/ViewToggle'
import { Muscle, Exercise } from '@/types/anatomy'

export default function Home() {
  const [selectedMuscle, setSelectedMuscle] = useState<Muscle | null>(null)
  const [viewMode, setViewMode] = useState<'front' | 'back'>('front')
  const [searchQuery, setSearchQuery] = useState('')

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-gray-900 via-blue-900 to-black">
      {/* Header */}
      <header className="flex justify-between items-center p-4 bg-black/20 backdrop-blur-sm">
        <h1 className="text-2xl font-bold text-white">MuscleMap</h1>
        <div className="flex items-center gap-4">
          <SearchBar 
            value={searchQuery} 
            onChange={setSearchQuery}
            onMuscleSelect={setSelectedMuscle}
          />
          <ViewToggle 
            viewMode={viewMode} 
            onViewChange={setViewMode} 
          />
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* 3D Scene */}
        <div className="flex-1 relative">
          <Scene3D 
            viewMode={viewMode}
            selectedMuscle={selectedMuscle}
            onMuscleSelect={setSelectedMuscle}
            searchQuery={searchQuery}
          />
        </div>

        {/* Muscle Information Panel */}
        {selectedMuscle && (
          <MusclePanel 
            muscle={selectedMuscle}
            onClose={() => setSelectedMuscle(null)}
          />
        )}
      </div>

      {/* Footer */}
      <footer className="p-4 text-center text-white/60 text-sm bg-black/20">
        Interactive 3D Muscle Anatomy & Exercise Guide
      </footer>
    </div>
  )
}