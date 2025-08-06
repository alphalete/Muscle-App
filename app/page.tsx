'use client'

import { useState } from 'react'
import Scene3D from '@/components/Scene3D'
import MuscleModal from '@/components/MuscleModal'
import SearchBar from '@/components/SearchBar'
import ViewToggle from '@/components/ViewToggle'
import LoadingSpinner from '@/components/LoadingSpinner'
import { Muscle } from '@/types/anatomy'

export default function Home() {
  const [selectedMuscle, setSelectedMuscle] = useState<Muscle | null>(null)
  const [viewMode, setViewMode] = useState<'front' | 'back'>('front')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  // Simulate loading time for 3D model
  setTimeout(() => {
    if (isLoading) setIsLoading(false)
  }, 2000)

  if (isLoading) {
    return <LoadingSpinner />
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-gray-900 via-blue-900 to-black">
      {/* Header */}
      <header className="flex justify-between items-center p-4 bg-black/20 backdrop-blur-sm border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">💪</span>
          </div>
          <h1 className="text-2xl font-bold text-white">MuscleMap</h1>
        </div>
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
      <div className="flex-1 relative overflow-hidden">
        <Scene3D 
          viewMode={viewMode}
          selectedMuscle={selectedMuscle}
          onMuscleSelect={setSelectedMuscle}
          searchQuery={searchQuery}
        />
        
        {/* Instructions overlay */}
        {!selectedMuscle && !searchQuery && (
          <div className="absolute top-6 left-6 bg-black/60 backdrop-blur-sm border border-white/20 rounded-lg p-4 max-w-xs">
            <h3 className="text-white font-semibold mb-2">How to use:</h3>
            <ul className="text-white/80 text-sm space-y-1">
              <li>• Click on muscles to learn more</li>
              <li>• Use mouse to rotate and zoom</li>
              <li>• Search for specific muscles</li>
              <li>• Toggle front/back view</li>
            </ul>
          </div>
        )}
      </div>

      {/* Muscle Information Modal */}
      {selectedMuscle && (
        <MuscleModal 
          muscle={selectedMuscle}
          onClose={() => setSelectedMuscle(null)}
        />
      )}

      {/* Footer */}
      <footer className="p-4 text-center text-white/60 text-sm bg-black/20 border-t border-white/10">
        Interactive 3D Muscle Anatomy & Exercise Guide • Built with Next.js & Three.js
      </footer>
    </div>
  )
}