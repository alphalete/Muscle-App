'use client'

import { useState } from 'react'
import { Muscle, Exercise } from '@/types/anatomy'
import { X, ChevronDown, ChevronUp, Dumbbell, User } from 'lucide-react'

interface MusclePanelProps {
  muscle: Muscle
  onClose: () => void
}

export default function MusclePanel({ muscle, onClose }: MusclePanelProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'exercises'>('info')
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null)
  
  const bodyweightExercises = muscle.exercises.filter(ex => ex.type === 'bodyweight')
  const resistanceExercises = muscle.exercises.filter(ex => ex.type === 'resistance')

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-500'
      case 'intermediate': return 'bg-yellow-500' 
      case 'advanced': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  const ExerciseCard = ({ exercise }: { exercise: Exercise }) => {
    const isExpanded = expandedExercise === exercise.id
    
    return (
      <div className="bg-white/5 rounded-lg p-4 mb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {exercise.type === 'bodyweight' ? (
              <User className="h-4 w-4 text-blue-400" />
            ) : (
              <Dumbbell className="h-4 w-4 text-orange-400" />
            )}
            <h4 className="font-semibold text-white">{exercise.name}</h4>
            <span className={`px-2 py-1 rounded-full text-xs text-white ${getDifficultyColor(exercise.difficulty)}`}>
              {exercise.difficulty}
            </span>
          </div>
          <button
            onClick={() => setExpandedExercise(isExpanded ? null : exercise.id)}
            className="p-1 hover:bg-white/10 rounded"
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4 text-white" />
            ) : (
              <ChevronDown className="h-4 w-4 text-white" />
            )}
          </button>
        </div>
        
        <p className="text-white/80 text-sm mb-2">{exercise.description}</p>
        
        {exercise.equipment && exercise.equipment.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {exercise.equipment.map((eq, idx) => (
              <span key={idx} className="px-2 py-1 bg-white/10 text-white text-xs rounded">
                {eq.replace('-', ' ')}
              </span>
            ))}
          </div>
        )}
        
        {isExpanded && (
          <div className="mt-3 space-y-3">
            <div>
              <h5 className="font-medium text-white mb-1">Instructions:</h5>
              <ol className="text-white/80 text-sm space-y-1">
                {exercise.instructions.map((instruction, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-blue-400 min-w-[1rem]">{idx + 1}.</span>
                    <span>{instruction}</span>
                  </li>
                ))}
              </ol>
            </div>
            
            {exercise.tips && exercise.tips.length > 0 && (
              <div>
                <h5 className="font-medium text-white mb-1">Tips:</h5>
                <ul className="text-white/80 text-sm space-y-1">
                  {exercise.tips.map((tip, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-yellow-400">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="w-96 bg-black/80 backdrop-blur-sm border-l border-white/20 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/20">
        <div>
          <h2 className="text-xl font-bold text-white">{muscle.name}</h2>
          <p className="text-white/60 text-sm italic">{muscle.scientificName}</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <X className="h-5 w-5 text-white" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/20">
        <button
          onClick={() => setActiveTab('info')}
          className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'info' 
              ? 'text-white border-b-2 border-blue-400' 
              : 'text-white/60 hover:text-white'
          }`}
        >
          Information
        </button>
        <button
          onClick={() => setActiveTab('exercises')}
          className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'exercises' 
              ? 'text-white border-b-2 border-blue-400' 
              : 'text-white/60 hover:text-white'
          }`}
        >
          Exercises ({muscle.exercises.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'info' ? (
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-white mb-2">Description</h3>
              <p className="text-white/80 text-sm">{muscle.description}</p>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-2">Function</h3>
              <p className="text-white/80 text-sm">{muscle.function}</p>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-2">Origin</h3>
              <p className="text-white/80 text-sm">{muscle.origin}</p>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-2">Insertion</h3>
              <p className="text-white/80 text-sm">{muscle.insertion}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {bodyweightExercises.length > 0 && (
              <div>
                <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                  <User className="h-4 w-4 text-blue-400" />
                  Bodyweight Exercises ({bodyweightExercises.length})
                </h3>
                {bodyweightExercises.map(exercise => (
                  <ExerciseCard key={exercise.id} exercise={exercise} />
                ))}
              </div>
            )}
            
            {resistanceExercises.length > 0 && (
              <div>
                <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-orange-400" />
                  Resistance Exercises ({resistanceExercises.length})
                </h3>
                {resistanceExercises.map(exercise => (
                  <ExerciseCard key={exercise.id} exercise={exercise} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}