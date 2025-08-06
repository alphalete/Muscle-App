'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import { Muscle } from '@/types/anatomy'
import muscleData from '@/data/muscles.json'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  onMuscleSelect: (muscle: Muscle | null) => void
}

export default function SearchBar({ value, onChange, onMuscleSelect }: SearchBarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [filteredMuscles, setFilteredMuscles] = useState<Muscle[]>([])
  const searchRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Filter muscles based on search query
  useEffect(() => {
    if (value.trim() === '') {
      setFilteredMuscles([])
      setIsOpen(false)
      return
    }

    const filtered = muscleData.muscles.filter(muscle =>
      muscle.name.toLowerCase().includes(value.toLowerCase()) ||
      muscle.scientificName.toLowerCase().includes(value.toLowerCase()) ||
      muscle.description.toLowerCase().includes(value.toLowerCase())
    ) as Muscle[]

    setFilteredMuscles(filtered)
    setIsOpen(filtered.length > 0)
  }, [value])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelectMuscle = (muscle: Muscle) => {
    onChange(muscle.name)
    onMuscleSelect(muscle)
    setIsOpen(false)
  }

  const clearSearch = () => {
    onChange('')
    onMuscleSelect(null)
    inputRef.current?.focus()
  }

  return (
    <div ref={searchRef} className="relative w-64">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-white/60" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search muscles..."
          className="w-full pl-10 pr-10 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/60 focus:outline-none search-input"
          onFocus={() => {
            if (filteredMuscles.length > 0) {
              setIsOpen(true)
            }
          }}
        />
        {value && (
          <button
            onClick={clearSearch}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 p-0.5 hover:bg-white/10 rounded"
          >
            <X className="h-4 w-4 text-white/60" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && filteredMuscles.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-black/95 backdrop-blur-sm border border-white/20 rounded-lg shadow-2xl max-h-60 overflow-y-auto z-[60]">
          {filteredMuscles.map((muscle) => (
            <button
              key={muscle.id}
              onClick={() => handleSelectMuscle(muscle)}
              className="w-full px-4 py-3 text-left hover:bg-white/10 transition-colors group border-b border-white/5 last:border-b-0"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white font-medium">{muscle.name}</div>
                  <div className="text-white/60 text-sm italic">{muscle.scientificName}</div>
                </div>
                <div 
                  className="w-3 h-3 rounded-full ring-1 ring-white/20"
                  style={{ backgroundColor: muscle.color }}
                />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}