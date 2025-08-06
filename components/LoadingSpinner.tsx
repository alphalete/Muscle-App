'use client'

export default function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-gray-900 via-blue-900 to-black">
      <div className="relative">
        {/* Animated muscle icon */}
        <div className="w-16 h-16 border-4 border-blue-400/30 border-t-blue-400 rounded-full animate-spin"></div>
        <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-b-cyan-400 rounded-full animate-spin" style={{animationDirection: 'reverse', animationDuration: '1.5s'}}></div>
      </div>
      
      <div className="mt-6 text-center">
        <h3 className="text-white text-xl font-semibold mb-2">Loading MuscleMap</h3>
        <p className="text-white/60 text-sm">Preparing 3D anatomy model...</p>
      </div>
      
      {/* Progress dots */}
      <div className="flex space-x-2 mt-4">
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{animationDelay: '0s'}}></div>
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
      </div>
    </div>
  )
}