import * as THREE from 'three';

/**
 * Generates points on a sphere using the Fibonacci lattice algorithm.
 * This ensures nearly equidistant points across the sphere surface.
 */
export const getFibonacciSpherePoints = (samples: number, radius: number): Float32Array => {
  const points = new Float32Array(samples * 3);
  const phi = Math.PI * (3 - Math.sqrt(5)); // Golden angle

  for (let i = 0; i < samples; i++) {
    const y = 1 - (i / (samples - 1)) * 2; // y goes from 1 to -1
    const radiusAtY = Math.sqrt(1 - y * y); // radius at y

    const theta = phi * i; // golden angle increment

    const x = Math.cos(theta) * radiusAtY;
    const z = Math.sin(theta) * radiusAtY;

    points[i * 3] = x * radius;
    points[i * 3 + 1] = y * radius;
    points[i * 3 + 2] = z * radius;
  }

  return points;
};

/**
 * Creates a circular texture programmatically to avoid external assets.
 */
export const createCircleTexture = (): THREE.Texture => {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
};

/**
 * Generates a quadratic bezier curve connecting two random points on the sphere.
 * The control point extends outward to create an arc.
 */
export const getArcCurve = (p1: THREE.Vector3, p2: THREE.Vector3, radius: number, height: number = 1.5) => {
  // Midpoint
  const mid = p1.clone().add(p2).multiplyScalar(0.5);
  // Normalize midpoint to get direction from center, then scale to radius + height
  const control = mid.clone().normalize().multiplyScalar(radius * height);
  
  return new THREE.QuadraticBezierCurve3(p1, control, p2);
};

/**
 * Converts Latitude and Longitude to 3D Cartesian Vector3 coordinates on a sphere.
 * @param lat Latitude in degrees
 * @param lon Longitude in degrees
 * @param radius Sphere radius
 */
export const latLonToVector3 = (lat: number, lon: number, radius: number): THREE.Vector3 => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  // Note: Texture mapping and standard 3D space usually requires inverting x for correct wrapping
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = (radius * Math.sin(phi) * Math.sin(theta)); 
  const y = (radius * Math.cos(phi));

  return new THREE.Vector3(x, y, z);
};