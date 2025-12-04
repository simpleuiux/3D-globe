import React, { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { HolographicGlobe, ViewMode } from './HolographicGlobe';
import * as THREE from 'three';

export const Scene: React.FC = () => {
  const controlsRef = useRef<any>(null);
  // Start in COUNTRY mode to highlight Canada immediately
  const [viewMode, setViewMode] = useState<ViewMode>('COUNTRY');

  const handleBack = () => {
    if (viewMode === 'CITY') {
        setViewMode('PROVINCE');
    } else if (viewMode === 'PROVINCE') {
      setViewMode('COUNTRY');
    } else if (viewMode === 'COUNTRY') {
      setViewMode('GLOBAL');
    } else {
      // If in GLOBAL, defaults to COUNTRY
      setViewMode('COUNTRY'); 
    }
  };

  const getBackLabel = () => {
      switch (viewMode) {
          case 'CITY': return 'Back to Province';
          case 'PROVINCE': return 'Back to Canada';
          case 'COUNTRY': return 'View Full Globe';
          default: return '';
      }
  }

  return (
    <div className="w-full h-screen bg-[#050505] relative">
      <Canvas
        // Initial camera position. It will animate to the Canada view immediately.
        camera={{ position: [0, 0, 16], fov: 45 }}
        dpr={[1, 2]} 
        gl={{ 
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          outputColorSpace: THREE.SRGBColorSpace
        }}
      >
        <color attach="background" args={['#050505']} />
        
        {/* Environment Lights */}
        <ambientLight intensity={0.5} color="#ffffff" />
        <pointLight position={[20, 10, 10]} intensity={1.5} color="#aaccff" />
        <pointLight position={[-20, -10, -10]} intensity={0.5} color="#ccddff" />
        
        {/* Background Stars */}
        <Stars 
          radius={300} 
          depth={50} 
          count={5000} 
          factor={4} 
          saturation={0} 
          fade 
          speed={0.5} 
        />

        {/* Main Content */}
        <Suspense fallback={null}>
          <HolographicGlobe 
            radius={5} 
            dotCount={25000}
            viewMode={viewMode}
            setViewMode={setViewMode}
          />
        </Suspense>

        {/* Controls */}
        <OrbitControls 
          ref={controlsRef}
          enablePan={false}
          enableZoom={true}
          // Allow zooming in closer but preventing clipping
          minDistance={2.0} 
          maxDistance={40}
          // Auto rotate only if we are in true global mode
          autoRotate={viewMode === 'GLOBAL'}
          autoRotateSpeed={0.5}
          dampingFactor={0.05}
          enableDamping={true}
        />
      </Canvas>

      {/* Navigation UI */}
      {/* Show button if we are NOT in Global mode */}
      <div className={`absolute top-8 left-8 z-20 transition-opacity duration-500 ${viewMode === 'GLOBAL' ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'}`}>
          <button 
            onClick={handleBack}
            className="group flex items-center gap-2 bg-black/40 text-white/80 border border-white/20 px-5 py-2 rounded-full uppercase text-xs tracking-widest hover:bg-white/10 transition-all backdrop-blur-md"
          >
            <span className="group-hover:-translate-x-1 transition-transform">←</span>
            {getBackLabel()}
          </button>
      </div>

      <style>{`
        @keyframes fade-in {
          0% { opacity: 0; transform: scale(0.9); }
          100% { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
};