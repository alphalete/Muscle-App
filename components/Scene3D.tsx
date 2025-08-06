'use client'

import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment } from '@react-three/drei'
import { Suspense } from 'react'
import HumanModel from './HumanModel'
import { Muscle } from '@/types/anatomy'

interface Scene3DProps {
  viewMode: 'front' | 'back'
  selectedMuscle: Muscle | null
  onMuscleSelect: (muscle: Muscle | null) => void
  searchQuery: string
}

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center w-full h-full">
      <div className="text-white text-xl">Loading 3D Model...</div>
    </div>
  )
}

export default function Scene3D({ 
  viewMode, 
  selectedMuscle, 
  onMuscleSelect, 
  searchQuery 
}: Scene3DProps) {
  return (
    <div className="w-full h-full muscle-canvas">
      <Canvas
        camera={{ 
          position: viewMode === 'front' ? [0, 1, 3] : [0, 1, -3], 
          fov: 45 
        }}
        gl={{ antialias: true, alpha: true }}
        shadows
      >
        <Suspense fallback={null}>
          <Environment preset="studio" />
          
          {/* Lighting */}
          <ambientLight intensity={0.6} />
          <directionalLight 
            position={[10, 10, 5]} 
            intensity={1} 
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <pointLight position={[-10, -10, -10]} intensity={0.3} />
          
          {/* 3D Human Model */}
          <HumanModel 
            viewMode={viewMode}
            selectedMuscle={selectedMuscle}
            onMuscleSelect={onMuscleSelect}
            searchQuery={searchQuery}
          />
          
          {/* Camera Controls */}
          <OrbitControls 
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={2}
            maxDistance={8}
            maxPolarAngle={Math.PI / 1.8}
            minPolarAngle={Math.PI / 4}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}