import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getArcCurve } from '../utils/globeHelpers';

// Shader for the animated "data packet" look
const arcVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const arcFragmentShader = `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    // Create a moving pulse
    float dash = sin(vUv.x * 50.0 - uTime * 3.0);
    // Sharp edges for the pulse
    float alpha = smoothstep(0.9, 1.0, dash);
    
    // Fade out ends
    float fade = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
    
    vec3 finalColor = uColor * 2.0; // Boost brightness
    
    gl_FragColor = vec4(finalColor, alpha * fade * 0.8);
  }
`;

interface DataConnectionsProps {
  radius: number;
  count?: number;
  colors?: string[];
}

export const DataConnections: React.FC<DataConnectionsProps> = ({ 
  radius, 
  count = 20, 
  colors = ['#00FFFF', '#FFFFFF'] 
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const materialsRef = useRef<THREE.ShaderMaterial[]>([]);

  // Generate random arcs
  const arcs = useMemo(() => {
    const curves = [];
    for (let i = 0; i < count; i++) {
      // Pick two random points on the sphere
      const u1 = Math.random();
      const v1 = Math.random();
      const theta1 = 2 * Math.PI * u1;
      const phi1 = Math.acos(2 * v1 - 1);
      const p1 = new THREE.Vector3().setFromSphericalCoords(radius, phi1, theta1);

      const u2 = Math.random();
      const v2 = Math.random();
      const theta2 = 2 * Math.PI * u2;
      const phi2 = Math.acos(2 * v2 - 1);
      const p2 = new THREE.Vector3().setFromSphericalCoords(radius, phi2, theta2);
      
      // Ensure distance isn't too small or too large
      if (p1.distanceTo(p2) > radius * 0.5 && p1.distanceTo(p2) < radius * 1.8) {
        // Varying arch heights for visual interest
        const height = 1.2 + Math.random() * 0.5;
        curves.push(getArcCurve(p1, p2, radius, height));
      }
    }
    return curves;
  }, [count, radius]);

  // Animate the shader uniforms
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    materialsRef.current.forEach((mat, i) => {
      if (mat) {
        // Offset time slightly for each arc so they don't pulse in unison
        mat.uniforms.uTime.value = time + i * 10.0;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {arcs.map((curve, i) => (
        <mesh key={i}>
          <tubeGeometry args={[curve, 64, 0.03, 3, false]} />
          <shaderMaterial
            ref={(el) => { if (el) materialsRef.current[i] = el; }}
            vertexShader={arcVertexShader}
            fragmentShader={arcFragmentShader}
            uniforms={{
              uTime: { value: 0 },
              uColor: { value: new THREE.Color(colors[i % colors.length]) }
            }}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
};
