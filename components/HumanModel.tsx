'use client'

import { useRef, useState, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Box, Sphere } from '@react-three/drei'
import * as THREE from 'three'
import { Muscle } from '@/types/anatomy'
import muscleData from '@/data/muscles.json'

interface HumanModelProps {
  viewMode: 'front' | 'back'
  selectedMuscle: Muscle | null
  onMuscleSelect: (muscle: Muscle | null) => void
  searchQuery: string
}

interface MuscleGeometry {
  position: [number, number, number]
  size: [number, number, number]
  muscle: Muscle
  color: string
}

export default function HumanModel({ 
  viewMode, 
  selectedMuscle, 
  onMuscleSelect, 
  searchQuery 
}: HumanModelProps) {
  const groupRef = useRef<THREE.Group>(null)
  const { raycaster, camera, gl, scene } = useThree()
  const [hoveredMuscle, setHoveredMuscle] = useState<string | null>(null)
  
  // Convert muscle data to 3D geometry positions with better anatomical placement
  const muscleGeometries: MuscleGeometry[] = muscleData.muscles.map(muscle => {
    let size: [number, number, number] = [0.3, 0.4, 0.2]
    let position = [muscle.position.x, muscle.position.y, muscle.position.z]
    
    // Customize size and position based on muscle type for better anatomical accuracy
    switch (muscle.id) {
      case 'chest':
        size = [0.7, 0.5, 0.3]
        position = [0, 1.3, 0.25]  // Center chest, front-facing
        break
      case 'biceps':
        size = [0.2, 0.35, 0.15]
        position = [0.45, 1.2, 0.2]  // Right arm, front-facing  
        break
      case 'triceps':
        size = [0.2, 0.35, 0.15]
        position = [0.45, 1.2, -0.2]  // Right arm, back-facing
        break
      case 'shoulders':
        size = [0.5, 0.25, 0.3]
        position = [0, 1.65, 0.1]  // Top of torso
        break
      case 'quadriceps':
        size = [0.3, 0.7, 0.2]
        position = [0.22, 0.2, 0.2]  // Front thigh, right leg
        break
      case 'latissimus':
        size = [0.6, 0.7, 0.15]
        position = [0, 1.0, -0.3]  // Back torso, wide lat spread
        break
    }
    
    return {
      position: position as [number, number, number],
      size,
      muscle: muscle as Muscle,
      color: muscle.color
    }
  })

  // Animate the model rotation based on view mode
  useFrame(() => {
    if (groupRef.current) {
      const targetRotation = viewMode === 'front' ? 0 : Math.PI
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotation,
        0.05
      )
    }
  })

  // Handle mouse clicks on muscles
  const handlePointerDown = (event: any, muscle: Muscle) => {
    event.stopPropagation()
    onMuscleSelect(muscle)
  }

  // Handle mouse hover for muscle highlighting
  const handlePointerOver = (event: any, muscleId: string) => {
    event.stopPropagation()
    setHoveredMuscle(muscleId)
    gl.domElement.style.cursor = 'pointer'
  }

  const handlePointerOut = () => {
    setHoveredMuscle(null)
    gl.domElement.style.cursor = 'grab'
  }

  // Filter muscles based on search query
  const getFilteredMuscles = () => {
    if (!searchQuery) return muscleGeometries
    
    return muscleGeometries.filter(item => 
      item.muscle.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.muscle.scientificName.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }

  const filteredMuscles = getFilteredMuscles()

  return (
    <group ref={groupRef}>
      {/* Simple body outline - torso */}
      <Box args={[0.8, 1.6, 0.4]} position={[0, 1, 0]}>
        <meshStandardMaterial color="#2a2a2a" transparent opacity={0.1} />
      </Box>
      
      {/* Head */}
      <Sphere args={[0.25]} position={[0, 2.2, 0]}>
        <meshStandardMaterial color="#2a2a2a" transparent opacity={0.1} />
      </Sphere>
      
      {/* Arms - Mirrored for both sides */}
      <Box args={[0.2, 0.8, 0.2]} position={[0.5, 1.2, 0]}>
        <meshStandardMaterial color="#2a2a2a" transparent opacity={0.1} />
      </Box>
      <Box args={[0.2, 0.8, 0.2]} position={[-0.5, 1.2, 0]}>
        <meshStandardMaterial color="#2a2a2a" transparent opacity={0.1} />
      </Box>
      
      {/* Legs - Mirrored for both sides */}
      <Box args={[0.25, 1.2, 0.25]} position={[0.2, -0.2, 0]}>
        <meshStandardMaterial color="#2a2a2a" transparent opacity={0.1} />
      </Box>
      <Box args={[0.25, 1.2, 0.25]} position={[-0.2, -0.2, 0]}>
        <meshStandardMaterial color="#2a2a2a" transparent opacity={0.1} />
      </Box>

      {/* Muscle Groups */}
      {filteredMuscles.map((item, index) => {
        const isSelected = selectedMuscle?.id === item.muscle.id
        const isHovered = hoveredMuscle === item.muscle.id
        const isHighlighted = searchQuery && 
          (item.muscle.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           item.muscle.scientificName.toLowerCase().includes(searchQuery.toLowerCase()))
        
        let opacity = 0.7
        let scale = 1
        
        if (isSelected) {
          opacity = 1
          scale = 1.1
        } else if (isHovered) {
          opacity = 0.9
          scale = 1.05
        } else if (isHighlighted) {
          opacity = 0.9
        } else if (searchQuery) {
          opacity = 0.3
        }

        const muscles = [
          // Primary muscle
          <Box
            key={`${item.muscle.id}-${index}`}
            args={item.size}
            position={item.position}
            scale={scale}
            onPointerDown={(e) => handlePointerDown(e, item.muscle)}
            onPointerOver={(e) => handlePointerOver(e, item.muscle.id)}
            onPointerOut={handlePointerOut}
          >
            <meshStandardMaterial 
              color={item.color}
              transparent
              opacity={opacity}
              emissive={isSelected || isHovered ? item.color : '#000000'}
              emissiveIntensity={isSelected ? 0.3 : isHovered ? 0.1 : 0}
            />
          </Box>
        ]

        // Add mirrored muscle for arms (biceps, triceps)
        if (item.muscle.id === 'biceps' || item.muscle.id === 'triceps') {
          const mirroredPosition: [number, number, number] = [
            -item.position[0], // Mirror X position
            item.position[1],
            item.position[2]
          ]
          
          muscles.push(
            <Box
              key={`${item.muscle.id}-mirrored-${index}`}
              args={item.size}
              position={mirroredPosition}
              scale={scale}
              onPointerDown={(e) => handlePointerDown(e, item.muscle)}
              onPointerOver={(e) => handlePointerOver(e, item.muscle.id)}
              onPointerOut={handlePointerOut}
            >
              <meshStandardMaterial 
                color={item.color}
                transparent
                opacity={opacity}
                emissive={isSelected || isHovered ? item.color : '#000000'}
                emissiveIntensity={isSelected ? 0.3 : isHovered ? 0.1 : 0}
              />
            </Box>
          )
        }

        // Add mirrored muscle for legs (quadriceps)  
        if (item.muscle.id === 'quadriceps') {
          const mirroredPosition: [number, number, number] = [
            -item.position[0], // Mirror X position
            item.position[1],
            item.position[2]
          ]
          
          muscles.push(
            <Box
              key={`${item.muscle.id}-mirrored-${index}`}
              args={item.size}
              position={mirroredPosition}
              scale={scale}
              onPointerDown={(e) => handlePointerDown(e, item.muscle)}
              onPointerOver={(e) => handlePointerOver(e, item.muscle.id)}
              onPointerOut={handlePointerOut}
            >
              <meshStandardMaterial 
                color={item.color}
                transparent
                opacity={opacity}
                emissive={isSelected || isHovered ? item.color : '#000000'}
                emissiveIntensity={isSelected ? 0.3 : isHovered ? 0.1 : 0}
              />
            </Box>
          )
        }

        return muscles
      })}
    </group>
  )
}