import { useGameStore } from './store'
import { useMemo } from 'react'
import { Environment } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'
import * as THREE from 'three'

const getSurfaceTransform = (x: number, z: number, yOffset = 0) => {
  const yBase = -200 + Math.sqrt(40000 - x * x - z * z)
  const pos = new THREE.Vector3(x, yBase, z)
  const normal = pos.clone().sub(new THREE.Vector3(0, -200, 0)).normalize()
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)
  pos.add(normal.clone().multiplyScalar(yOffset))
  return { position: pos, quaternion: quat }
}

export function World() {
  const buildShip = useGameStore(s => s.buildShip)
  const shipParts = useGameStore(s => s.shipParts)

  const scenery = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => {
      const x = (Math.random() - 0.5) * 150
      const z = (Math.random() - 0.5) * 150
      // Don't spawn in center
      if (Math.abs(x) < 20 && Math.abs(z) < 20) return null
      
      const isGlowing = Math.random() > 0.8
      const yOffset = Math.random() * 2 + 1
      const transform = getSurfaceTransform(x, z, yOffset)
      
      return (
        <RigidBody key={i} type="fixed" position={transform.position} quaternion={transform.quaternion}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[Math.random() * 2 + 1, Math.random() * 4 + 2, Math.random() * 2 + 1]} />
            <meshStandardMaterial 
              color={isGlowing ? "#00ffff" : "#444"} 
              emissive={isGlowing ? "#00ffff" : "#000"}
              emissiveIntensity={isGlowing ? 2 : 0}
              roughness={0.2}
              metalness={0.8}
            />
          </mesh>
        </RigidBody>
      )
    })
  }, [])

  const padTransform = getSurfaceTransform(0, 0, 0.1)
  const shopTransform = getSurfaceTransform(30, 0, 2)

  return (
    <group>
      {/* Lighting & Environment */}
      <ambientLight intensity={0.2} />
      <directionalLight position={[10, 20, 10]} intensity={2} castShadow shadow-mapSize={[2048, 2048]} />
      <Environment preset="night" background={false} />

      {/* Main Planet */}
      <RigidBody type="fixed" position={[0, -200, 0]} colliders="ball">
        <mesh receiveShadow>
          <sphereGeometry args={[200, 64, 64]} />
          <meshStandardMaterial color="#1a331a" roughness={0.8} metalness={0.2} />
        </mesh>
      </RigidBody>

      {/* Ship Building Pad */}
      <group position={padTransform.position} quaternion={padTransform.quaternion}>
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <circleGeometry args={[5, 64]} />
          <meshStandardMaterial color="#00ff00" emissive="#00ff00" emissiveIntensity={0.2} roughness={0.2} metalness={0.8} />
        </mesh>
      </group>

      {/* Shop Building */}
      <RigidBody type="fixed" position={shopTransform.position} quaternion={shopTransform.quaternion}>
        <group>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[6, 4, 6]} />
            <meshStandardMaterial color="#222" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 3.1]}>
            <planeGeometry args={[4, 2]} />
            <meshStandardMaterial color="cyan" emissive="cyan" emissiveIntensity={2} />
          </mesh>
        </group>
      </RigidBody>

      {/* Scenery */}
      {scenery}
    </group>
  )
}
