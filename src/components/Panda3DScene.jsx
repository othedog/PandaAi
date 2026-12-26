import React, { useRef, useEffect, useMemo, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  OrbitControls,
  ContactShadows,
  useTexture,
  useGLTF,
  useAnimations,
  Environment
} from '@react-three/drei';
import * as THREE from 'three';

function PandaGLBModel({ state = 'idle', typingOffset = 0 }) {
  const rootRef = useRef();
  const { scene, animations } = useGLTF('/panda.glb');
  const { actions, names } = useAnimations(animations, rootRef);

  // I-compute ang scale at center nang ISANG BESES LANG (para hindi mag-double scale sa StrictMode)
  const { clonedScene, scale, offset } = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    const maxDim = Math.max(size.x, size.y, size.z);
    const s = maxDim > 0 ? 1.45 / maxDim : 1;

    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    return {
      clonedScene: clone,
      scale: s,
      offset: [-center.x * s, -box.min.y * s + 0.03, -center.z * s]
    };
  }, [scene]);

  useEffect(() => {
    if (!names?.length) return;
    const match =
      names.find((n) => n.toLowerCase().includes(state)) ||
      names.find((n) => n.toLowerCase().includes('idle')) ||
      names[0];
    const active = actions[match];
    if (active) {
      active.reset().fadeIn(0.3).play();
      return () => active.fadeOut(0.3);
    }
  }, [state, actions, names]);

  useFrame((clockState) => {
    const t = clockState.clock.getElapsedTime();
    if (!rootRef.current) return;

    let targetX = 0;
    let targetY = 0;
    let targetZ = 0;
    let rotX = 0;
    let rotY = 0;
    let rotZ = 0;
    let scaleY = 1;

    if (state === 'typing') {
      targetX = typingOffset * 0.42;
      targetY = -0.32;
      targetZ = 1.95;
      rotY = typingOffset * 0.35;
      rotZ = -typingOffset * 0.08;
      rotX = 0.08;
    } else if (state === 'listen') {
      targetZ = 1.1;
      targetY = 0.04 + Math.sin(t * 2.5) * 0.02;
      rotY = 0.25;
      rotZ = -0.1 + Math.sin(t * 2) * 0.03;
    } else if (state === 'talking') {
      targetY = Math.abs(Math.sin(t * 8)) * 0.05;
      rotZ = Math.sin(t * 5) * 0.04;
      scaleY = 1 + Math.abs(Math.sin(t * 10)) * 0.025;
    } else if (state === 'dance') {
      targetY = Math.abs(Math.sin(t * 7)) * 0.16;
      rotY = Math.sin(t * 3.5) * 0.4;
      rotZ = Math.sin(t * 7) * 0.12;
    } else if (state === 'sing') {
      targetY = Math.sin(t * 4) * 0.04;
      rotY = Math.sin(t * 2) * 0.14;
      rotZ = Math.sin(t * 4) * 0.08;
      scaleY = 1 + Math.abs(Math.sin(t * 8)) * 0.03;
    } else if (state === 'walk') {
      targetX = Math.sin(t * 1.4) * 0.8;
      rotY = Math.cos(t * 1.4) > 0 ? 0.65 : -0.65;
      targetY = Math.abs(Math.sin(t * 6)) * 0.06;
    } else if (state === 'jump') {
      targetY = Math.max(0, Math.sin(t * 5)) * 0.5;
    } else if (state === 'stretch') {
      scaleY = 1 + Math.abs(Math.sin(t * 2)) * 0.08;
      targetY = Math.sin(t * 2) * 0.04;
    } else if (state === 'hidepeek') {
      targetX = Math.sin(t * 1.2) > 0 ? 1.05 : -1.05;
      rotY = targetX > 0 ? -0.45 : 0.45;
      rotZ = targetX > 0 ? 0.12 : -0.12;
    } else if (state === 'thinking') {
      rotZ = 0.08 + Math.sin(t * 2.5) * 0.03;
    } else {
      targetY = Math.sin(t * 2.2) * 0.025;
      scaleY = 1 + Math.sin(t * 2.2) * 0.015;
    }

    const damp = 0.14;
    rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, damp);
    rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, damp);
    rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, targetZ, damp);

    rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, rotX, damp);
    rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, rotY, damp);
    rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, rotZ, damp);

    rootRef.current.scale.y = THREE.MathUtils.lerp(rootRef.current.scale.y, scaleY, damp);
  });

  return (
    <group ref={rootRef} position={[0, 0, 0]}>
      <primitive object={clonedScene} scale={scale} position={offset} />
    </group>
  );
}

useGLTF.preload('/panda.glb');

function LivingRoomProps({ state }) {
  const speakerRef = useRef();
  const micGroupRef = useRef();
  const micHeadRef = useRef();
  const rosaPhoto = useTexture('/rosa.jpg');

  useFrame((clockState) => {
    const t = clockState.clock.getElapsedTime();
    if (speakerRef.current) {
      const s = state === 'dance' ? 1 + Math.abs(Math.sin(t * 10)) * 0.08 : 1;
      speakerRef.current.scale.set(s, s, s);
    }

    if (micGroupRef.current) {
      const targetMicX = state === 'sing' ? 0.22 : 1.05;
      const targetMicZ = state === 'sing' ? 0.62 : -0.3;
      micGroupRef.current.position.x = THREE.MathUtils.lerp(
        micGroupRef.current.position.x,
        targetMicX,
        0.12
      );
      micGroupRef.current.position.z = THREE.MathUtils.lerp(
        micGroupRef.current.position.z,
        targetMicZ,
        0.12
      );
    }

    if (micHeadRef.current) {
      micHeadRef.current.material.emissiveIntensity =
        state === 'sing' ? 0.7 + Math.abs(Math.sin(t * 8)) * 0.6 : 0;
    }
  });

  return (
    <group>
      {/* Warm Wooden Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 9]} />
        <meshStandardMaterial color="#d8b394" roughness={0.65} metalness={0.05} />
      </mesh>

      {/* Cozy Cream-Pink Wall */}
      <mesh position={[0, 2.5, -2.0]} receiveShadow>
        <planeGeometry args={[12, 5]} />
        <meshStandardMaterial color="#f9eaec" roughness={0.9} />
      </mesh>

      {/* White Baseboard */}
      <mesh position={[0, 0.1, -1.96]} receiveShadow>
        <boxGeometry args={[12, 0.2, 0.08]} />
        <meshStandardMaterial color="#fffaf8" roughness={0.5} />
      </mesh>

      {/* Fluffy Layered Rug */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <cylinderGeometry args={[1.18, 1.22, 0.03, 48]} />
        <meshStandardMaterial color="#f2b2b2" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <cylinderGeometry args={[0.92, 0.94, 0.02, 48]} />
        <meshStandardMaterial color="#ffd5d5" roughness={0.95} />
      </mesh>

      {/* Window with Curtains */}
      <group position={[0, 1.88, -1.94]}>
        <mesh>
          <boxGeometry args={[1.7, 1.15, 0.08]} />
          <meshStandardMaterial color="#ffffff" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.046]}>
          <planeGeometry args={[1.48, 0.94]} />
          <meshStandardMaterial color="#cbeeff" emissive="#cbeeff" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <boxGeometry args={[1.48, 0.04, 0.02]} />
          <meshStandardMaterial color="#fff" />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <boxGeometry args={[0.04, 0.94, 0.02]} />
          <meshStandardMaterial color="#fff" />
        </mesh>
        <mesh position={[-0.76, 0, 0.09]} castShadow>
          <boxGeometry args={[0.26, 1.32, 0.08]} />
          <meshStandardMaterial color="#eb98a0" roughness={0.85} />
        </mesh>
        <mesh position={[0.76, 0, 0.09]} castShadow>
          <boxGeometry args={[0.26, 1.32, 0.08]} />
          <meshStandardMaterial color="#eb98a0" roughness={0.85} />
        </mesh>
      </group>

      {/* Wall Picture Frame - Picture ni Rosa */}
      <group position={[-1.35, 1.78, -1.95]}>
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.72, 0.05]} />
          <meshStandardMaterial color="#fffaf8" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.46, 0.62]} />
          <meshBasicMaterial map={rosaPhoto} toneMapped={false} />
        </mesh>
      </group>

      {/* Floor Speaker */}
      <group ref={speakerRef} position={[-1.25, 0.44, -0.42]} rotation={[0, 0.35, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.88, 0.38]} />
          <meshStandardMaterial color="#2b2628" roughness={0.4} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.18, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.04, 24]} />
          <meshStandardMaterial color="#524a4f" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[0, -0.17, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.04, 24]} />
          <meshStandardMaterial color="#524a4f" roughness={0.35} metalness={0.3} />
        </mesh>
      </group>

      {/* Stand Microphone */}
      <group ref={micGroupRef} position={[1.05, 0, -0.3]}>
        <mesh position={[0, 0.035, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.05, 24]} />
          <meshStandardMaterial color="#2b2628" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.52, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.98, 16]} />
          <meshStandardMaterial color="#5c5358" metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh ref={micHeadRef} position={[0, 1.05, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.09, 12, 16]} />
          <meshStandardMaterial color="#363034" emissive="#d64545" emissiveIntensity={0} roughness={0.3} metalness={0.4} />
        </mesh>
      </group>

      {/* Potted Plant */}
      <group position={[1.48, 0, -1.05]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.13, 0.4, 24]} />
          <meshStandardMaterial color="#c97d60" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.52, 0]} castShadow>
          <dodecahedronGeometry args={[0.23, 1]} />
          <meshStandardMaterial color="#5da370" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

export default function Panda3DScene({ state = 'idle', typingOffset = 0 }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        shadows
        camera={{ position: [0, 1.25, 3.8], fov: 42 }}
        style={{ width: '100%', height: '100%' }}
      >
        <color attach="background" args={['#fff5f6']} />
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[3, 6, 4]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <Environment preset="apartment" />

        <Suspense fallback={null}>
          <LivingRoomProps state={state} />
          <PandaGLBModel state={state} typingOffset={typingOffset} />
        </Suspense>

        <ContactShadows position={[0, 0.035, 0]} opacity={0.4} scale={5} blur={1.8} far={3} />

        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 3.2}
          maxPolarAngle={Math.PI / 2.05}
          minAzimuthAngle={-Math.PI / 4}
          maxAzimuthAngle={Math.PI / 4}
          target={[0, 0.85, 0]}
        />
      </Canvas>
    </div>
  );
}