export interface Muscle {
  id: string
  name: string
  scientificName: string
  description: string
  origin: string
  insertion: string
  function: string
  exercises: Exercise[]
  position: {
    x: number
    y: number
    z: number
  }
  color: string
  group: 'upper' | 'lower' | 'core'
}

export interface Exercise {
  id: string
  name: string
  type: 'bodyweight' | 'resistance'
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  description: string
  instructions: string[]
  tips: string[]
  musclesTargeted: string[]
  equipment?: string[]
  imageUrl?: string
}

export interface MuscleGroup {
  id: string
  name: string
  muscles: Muscle[]
  color: string
}

export type ViewMode = 'front' | 'back'