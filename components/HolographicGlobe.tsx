import React, { useMemo, useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import { createCircleTexture, latLonToVector3 } from '../utils/globeHelpers';
import { Atmosphere } from './Atmosphere';
import { DataConnections } from './DataConnections';

export type ViewMode = 'GLOBAL' | 'COUNTRY' | 'PROVINCE' | 'CITY';

interface City {
  name: string;
  lat: number;
  lon: number;
  price: string;
  image: string;
}

interface Province {
  name: string;
  lat: number;
  lon: number;
  price: string;
  image: string;
  cities: City[];
}

interface HolographicGlobeProps {
  radius?: number;
  dotCount?: number;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

// --- DATA ---
// Using specific Unsplash IDs to ensure images load reliably
const PROVINCES: Province[] = [
  {
    name: "Ontario",
    lat: 51.25, 
    lon: -85.32,
    price: "Avg: $850k",
    image: "https://images.unsplash.com/photo-1517935706615-2717063c2225?q=80&w=400&auto=format&fit=crop", 
    cities: [
      { name: "Toronto", lat: 43.65, lon: -79.38, price: "$1.1M", image: "https://images.unsplash.com/photo-1533461502717-83546f485d24?q=80&w=300" },
      { name: "Ottawa", lat: 45.42, lon: -75.69, price: "$650k", image: "https://images.unsplash.com/photo-1620063994384-25e225203369?q=80&w=300" },
      { name: "Mississauga", lat: 43.58, lon: -79.64, price: "$900k", image: "https://images.unsplash.com/photo-1572295626079-c5075c754d24?q=80&w=300" },
    ]
  },
  {
    name: "British Columbia",
    lat: 53.72,
    lon: -127.64,
    price: "Avg: $920k",
    image: "https://images.unsplash.com/photo-1532274402911-5a369e4c4bb5?q=80&w=400&auto=format&fit=crop", 
    cities: [
      { name: "Vancouver", lat: 49.28, lon: -123.12, price: "$1.3M", image: "https://images.unsplash.com/photo-1559511260-66a654ae982a?q=80&w=300" },
      { name: "Victoria", lat: 48.42, lon: -123.36, price: "$950k", image: "https://images.unsplash.com/photo-1628114400030-802521c78099?q=80&w=300" },
    ]
  },
  {
    name: "Quebec",
    lat: 52.9,
    lon: -73.55,
    price: "Avg: $450k",
    image: "https://images.unsplash.com/photo-1519178555425-a185e3312c3f?q=80&w=400&auto=format&fit=crop", 
    cities: [
      { name: "Montreal", lat: 45.50, lon: -73.56, price: "$550k", image: "https://images.unsplash.com/photo-1569388330292-79cc1ec67270?q=80&w=300" },
      { name: "Quebec City", lat: 46.81, lon: -71.20, price: "$400k", image: "https://images.unsplash.com/photo-1629814596131-081491753556?q=80&w=300" },
    ]
  },
  {
    name: "Alberta",
    lat: 53.9, 
    lon: -116.5,
    price: "Avg: $480k",
    image: "https://images.unsplash.com/photo-1596316212176-2182d3340578?q=80&w=400&auto=format&fit=crop", 
    cities: [
      { name: "Calgary", lat: 51.04, lon: -114.07, price: "$520k", image: "https://images.unsplash.com/photo-1596316212176-2182d3340578?q=80&w=300" },
      { name: "Edmonton", lat: 53.54, lon: -113.49, price: "$400k", image: "https://images.unsplash.com/photo-1610927909384-5f80a40498b9?q=80&w=300" },
    ]
  }
];

export const HolographicGlobe: React.FC<HolographicGlobeProps> = ({ 
  radius = 5, 
  dotCount = 12000,
  viewMode,
  setViewMode
}) => {
  const globeRef = React.useRef<THREE.Group>(null);
  const materialRef = React.useRef<THREE.ShaderMaterial>(null);
  const { camera, controls } = useThree();
  const [selectedProvince, setSelectedProvince] = useState<Province | null>(null);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  
  const earthMap = useTexture('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg');

  const targetCameraPos = useRef(new THREE.Vector3(0, 0, 14));
  const targetLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const isTransitioning = useRef(false);

  const handleCanadaClick = (e: any) => {
    e.stopPropagation();
    setViewMode('COUNTRY');
  };

  const handleProvinceClick = (e: any, province: Province) => {
    e.stopPropagation();
    setSelectedProvince(province);
    setViewMode('PROVINCE');
  };

  const handleCityClick = (e: any, city: City) => {
    e.stopPropagation();
    setSelectedCity(city);
    setViewMode('CITY');
  };

  useEffect(() => {
    // When view changes, start transition
    isTransitioning.current = true;

    if (viewMode === 'GLOBAL') {
      targetCameraPos.current.set(0, 0, 14);
      targetLookAt.current.set(0, 0, 0);
      setSelectedProvince(null);
      setSelectedCity(null);
    } else if (viewMode === 'COUNTRY') {
      if (globeRef.current) {
        const localPos = latLonToVector3(58, -100, radius);
        const worldPos = localPos.clone().applyMatrix4(globeRef.current.matrixWorld);
        const cameraPos = worldPos.clone().normalize().multiplyScalar(radius + 9); 
        targetCameraPos.current.copy(cameraPos);
        targetLookAt.current.copy(worldPos);
      }
    } else if (viewMode === 'PROVINCE' && selectedProvince) {
       if (globeRef.current) {
        const localPos = latLonToVector3(selectedProvince.lat - 5, selectedProvince.lon, radius);
        const worldPos = localPos.clone().applyMatrix4(globeRef.current.matrixWorld);
        const cameraPos = worldPos.clone().normalize().multiplyScalar(radius + 4.0); 
        targetCameraPos.current.copy(cameraPos);
        targetLookAt.current.copy(worldPos);
      }
    } else if (viewMode === 'CITY' && selectedCity) {
      if (globeRef.current) {
        const localPos = latLonToVector3(selectedCity.lat, selectedCity.lon, radius);
        const worldPos = localPos.clone().applyMatrix4(globeRef.current.matrixWorld);
        const cameraPos = worldPos.clone().normalize().multiplyScalar(radius + 2.0); 
        targetCameraPos.current.copy(cameraPos);
        targetLookAt.current.copy(worldPos);
      }
    }
  }, [viewMode, selectedProvince, selectedCity, radius]);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
    
    // Auto-rotate ONLY in global view and NOT transitioning
    if (globeRef.current && viewMode === 'GLOBAL' && !isTransitioning.current) {
      globeRef.current.rotation.y += 0.0005;
    }

    // Camera Transition Logic
    if (isTransitioning.current) {
      // Lerp camera position
      state.camera.position.lerp(targetCameraPos.current, 0.04);
      
      // Lerp controls target (lookAt)
      // @ts-ignore
      if (controls) {
        // @ts-ignore
        controls.target.lerp(targetLookAt.current, 0.04);
        // @ts-ignore
        controls.update();
      }

      // Check if close enough to stop transitioning
      if (state.camera.position.distanceTo(targetCameraPos.current) < 0.1) {
        isTransitioning.current = false;
      }
    }
    // Note: When isTransitioning is false, we STOP updating the camera position manually.
    // This allows OrbitControls (mouse/touch) to take over so users can zoom in/out.
  });

  return (
    <group>
      <group ref={globeRef}>
        <mesh>
          <sphereGeometry args={[radius, 128, 128]} />
          <shaderMaterial
            ref={materialRef}
            uniforms={{
              uTime: { value: 0 },
              uTex: { value: earthMap },
              uColor: { value: new THREE.Color("#ffffff") }
            }}
            vertexShader={`
              varying vec2 vUv;
              varying vec3 vNormal;
              varying vec3 vPosition;
              void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vPosition = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform sampler2D uTex;
              uniform float uTime;
              uniform vec3 uColor;
              varying vec2 vUv;
              varying vec3 vNormal;
              varying vec3 vPosition;

              float random(vec2 st) {
                  return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
              }

              void main() {
                vec4 texColor = texture2D(uTex, vUv);
                float landMask = smoothstep(0.2, 0.4, texColor.g); 

                if (landMask < 0.1) discard; 

                float noise = random(vPosition.xy * 2.0 + floor(uTime * 5.0)); 
                float sparkle = step(0.97, noise) * landMask; 
                
                float shimmer = sin(vPosition.y * 10.0 + uTime) * 0.1 + 0.9;

                vec3 viewDir = normalize(cameraPosition - vPosition); 
                float fresnel = pow(1.0 - dot(vNormal, vec3(0,0,1)), 3.0); 

                vec3 finalColor = uColor * shimmer;
                finalColor += vec3(sparkle); 
                
                gl_FragColor = vec4(finalColor, 0.8 + sparkle);
              }
            `}
            transparent
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh>
          <sphereGeometry args={[radius * 0.99, 64, 64]} />
          <meshBasicMaterial color="#000000" />
        </mesh>

        <Atmosphere radius={radius * 1.1} />

        {viewMode === 'GLOBAL' && <DataConnections radius={radius} count={30} colors={['#ffffff', '#88ccff']} />}

        <group position={latLonToVector3(56, -106, radius)}>
           {viewMode === 'GLOBAL' && (
             <Html center distanceFactor={20} style={{pointerEvents: 'none'}}>
               <div 
                 className="cursor-pointer group pointer-events-auto"
                 onClick={handleCanadaClick}
               >
                 <div className="flex flex-col items-center">
                   <div className="w-3 h-3 bg-white rounded-full animate-ping absolute opacity-50" />
                   <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_10px_white]" />
                   <div className="mt-2 text-[10px] tracking-[0.2em] font-bold text-white uppercase opacity-80 group-hover:opacity-100 group-hover:text-cyan-300 transition-all bg-black/50 backdrop-blur-sm px-2 py-1 rounded">
                     Canada
                   </div>
                 </div>
               </div>
             </Html>
           )}
           
           <mesh 
             onClick={handleCanadaClick} 
             visible={false} 
             onPointerOver={() => document.body.style.cursor = 'pointer'}
             onPointerOut={() => document.body.style.cursor = 'auto'}
           >
             <sphereGeometry args={[1.5, 16, 16]} /> 
             <meshBasicMaterial color="red" wireframe />
           </mesh>
        </group>

        {viewMode === 'COUNTRY' && PROVINCES.map((prov, i) => (
          <group key={i} position={latLonToVector3(prov.lat, prov.lon, radius)}>
             <mesh position={[0,0,0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.8]} />
                <meshBasicMaterial color="white" transparent opacity={0.3} />
             </mesh>
             {/* Increased distanceFactor to 20 to make text smaller */}
             <Html position={[0, 0.4, 0]} center distanceFactor={20} style={{pointerEvents: 'none'}}>
               <div 
                  className="pointer-events-auto cursor-pointer transition-transform hover:scale-110"
                  onClick={(e) => handleProvinceClick(e, prov)}
                >
                 <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md p-1.5 pr-3 rounded-full border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.2)] hover:border-cyan-400/50 hover:shadow-[0_0_20px_rgba(0,255,255,0.3)] transition-all">
                   <div className="w-8 h-8 rounded-full overflow-hidden border border-white/50 bg-gray-800">
                     <img src={prov.image} alt={prov.name} className="w-full h-full object-cover" />
                   </div>
                   <div className="text-left">
                     <div className="text-[10px] font-bold text-white uppercase tracking-wider whitespace-nowrap">{prov.name}</div>
                   </div>
                 </div>
               </div>
             </Html>
          </group>
        ))}

        {(viewMode === 'PROVINCE' || viewMode === 'CITY') && selectedProvince && selectedProvince.cities.map((city, i) => {
           // If in CITY mode, only show the selected city
           if (viewMode === 'CITY' && city.name !== selectedCity?.name) return null;

           return (
             <group key={i} position={latLonToVector3(city.lat, city.lon, radius)}>
                <mesh position={[0,0,0]}>
                   <cylinderGeometry args={[0.005, 0.005, 0.2]} />
                   <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
                </mesh>
                
                {/* Standard City Marker (Province View) */}
                {viewMode === 'PROVINCE' && (
                  // Increased distanceFactor to 15 to reduce overlapping
                  <Html position={[0, 0.15, 0]} center distanceFactor={15} style={{pointerEvents: 'none'}}>
                    <div 
                      className="pointer-events-auto flex flex-col items-center animate-fade-in group cursor-pointer"
                      onClick={(e) => handleCityClick(e, city)}
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-white/50 bg-black/50 backdrop-blur-md overflow-hidden shadow-[0_0_15px_rgba(255,255,255,0.3)] group-hover:scale-110 transition-transform duration-300 bg-gray-800">
                        <img src={city.image} alt={city.name} className="w-full h-full object-cover" />
                      </div>
                      
                      <div className="mt-2 px-3 py-1 bg-black/70 backdrop-blur-md rounded-full border border-white/20 text-white text-[10px] font-bold tracking-widest uppercase shadow-lg group-hover:bg-white/10 transition-colors whitespace-nowrap">
                        {city.name}
                      </div>
                    </div>
                  </Html>
                )}

                {/* Detailed City Card (City View) */}
                {viewMode === 'CITY' && (
                  <Html position={[0, 0.2, 0]} center distanceFactor={10} style={{pointerEvents: 'none'}}>
                    <div className="pointer-events-auto bg-black/80 backdrop-blur-xl p-5 rounded-2xl border border-white/20 shadow-[0_0_30px_rgba(255,255,255,0.2)] text-white w-64 animate-fade-in transform transition-all">
                      <div className="relative w-full h-32 mb-4 rounded-lg overflow-hidden border border-white/10 bg-gray-900">
                        <img src={city.image} alt={city.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-2 left-3 text-lg font-bold">{city.name}</div>
                      </div>
                      
                      <div className="flex justify-between items-center mb-3">
                         <span className="text-xs text-gray-400 uppercase tracking-widest">Avg Price</span>
                         <span className="text-cyan-400 font-mono font-bold text-lg">{city.price}</span>
                      </div>
                      
                      <p className="text-[10px] text-gray-300 leading-relaxed mb-4">
                        Discover exclusive listings in {city.name}. A prime location offering rapid growth and premium lifestyle amenities.
                      </p>
                      
                      <button className="w-full py-2.5 bg-white text-black text-xs font-bold uppercase tracking-widest rounded hover:bg-cyan-300 hover:scale-[1.02] transition-all shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                        View Listings
                      </button>
                    </div>
                  </Html>
                )}
             </group>
           )
        })}

      </group>
    </group>
  );
};