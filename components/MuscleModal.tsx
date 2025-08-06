'use client'

import { useState, useEffect } from 'react'
import { Muscle } from '@/types/anatomy'
import { X, Bookmark, BookmarkCheck } from 'lucide-react'
import MusclePanel from './MusclePanel'

interface MuscleModalProps {
  muscle: Muscle
  onClose: () => void
}

export default function MuscleModal({ muscle, onClose }: MuscleModalProps) {
  const [isBookmarked, setIsBookmarked] = useState(false)
  
  // Check if muscle is bookmarked on mount
  useEffect(() => {
    const bookmarks = JSON.parse(localStorage.getItem('muscleBookmarks') || '[]')
    setIsBookmarked(bookmarks.includes(muscle.id))
  }, [muscle.id])
  
  const toggleBookmark = () => {
    const bookmarks = JSON.parse(localStorage.getItem('muscleBookmarks') || '[]')
    let updatedBookmarks
    
    if (isBookmarked) {
      updatedBookmarks = bookmarks.filter((id: string) => id !== muscle.id)
    } else {
      updatedBookmarks = [...bookmarks, muscle.id]
    }
    
    localStorage.setItem('muscleBookmarks', JSON.stringify(updatedBookmarks))
    setIsBookmarked(!isBookmarked)
  }

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => {
        // Only close if clicking the backdrop, not the modal content
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="bg-black/90 border border-white/20 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/20">
          <div className="flex items-center gap-4">
            <div 
              className="w-6 h-6 rounded-full"
              style={{ backgroundColor: muscle.color }}
            />
            <div>
              <h2 className="text-2xl font-bold text-white">{muscle.name}</h2>
              <p className="text-white/60 italic">{muscle.scientificName}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={toggleBookmark}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-5 w-5 text-yellow-400" />
              ) : (
                <Bookmark className="h-5 w-5 text-white/60" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title="Close modal"
            >
              <X className="h-6 w-6 text-white" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="h-[calc(90vh-120px)] overflow-hidden">
          <div className="w-full h-full">
            <MusclePanel muscle={muscle} onClose={onClose} />
          </div>
        </div>
      </div>
    </div>
  )
}