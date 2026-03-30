import { useGameStore } from './store'
import { useMemo } from 'react'
import { Environment, MeshReflectorMaterial } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'

export function World() {
  const buildShip = useGameStore(s => s.buildShip)
  const shipParts = useGameStore(s => s.shipParts)

  const scenery = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => {
      const x = (Math.random() - 0.5) * 80
      const z = (Math.random() - 0.5) * 80
      // Don't spawn in center
      if (Math.abs(x) < 15 && Math.abs(z) < 15) return null
      
      const isGlowing = Math.random() > 0.8
      
      return (
        <RigidBody key={i} type="fixed" position={[x, Math.random() * 2 + 1, z]}>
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

  return (
    <group>
      {/* Lighting & Environment */}
      <ambientLight intensity={0.2} />
      <directionalLight position={[10, 20, 10]} intensity={2} castShadow shadow-mapSize={[2048, 2048]} />
      <Environment preset="night" background={false} />

      {/* Ground - Center (Base) */}
      <RigidBody type="fixed" position={[0, 0, 0]} colliders="cuboid">
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[100, 100]} />
          <MeshReflectorMaterial
            blur={[300, 100]}
            resolution={1024}
            mixBlur={1}
            mixStrength={50}
            roughness={0.2}
            depthScale={1.2}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#151515"
            metalness={0.8}
            mirror={1}
          />
        </mesh>
      </RigidBody>

      {/* Ground - North (Snow/Ice) */}
      <RigidBody type="fixed" position={[0, 0.01, -30]} colliders="cuboid">
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[100, 40]} />
          <meshStandardMaterial color="#ffffff" roughness={0.1} metalness={0.1} />
        </mesh>
      </RigidBody>

      {/* Ground - South (Desert) */}
      <RigidBody type="fixed" position={[0, 0.01, 30]} colliders="cuboid">
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[100, 40]} />
          <meshStandardMaterial color="#d2b48c" roughness={0.9} metalness={0.1} />
        </mesh>
      </RigidBody>

      {/* Ground - East (Shop) */}
      <RigidBody type="fixed" position={[30, 0.02, 0]} colliders="cuboid">
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 20]} />
          <meshStandardMaterial color="#333333" roughness={0.5} metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* Ground - West (Mob Area) */}
      <RigidBody type="fixed" position={[-30, 0.02, 0]} colliders="cuboid">
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 20]} />
          <meshStandardMaterial color="#4a0000" roughness={0.8} metalness={0.2} />
        </mesh>
      </RigidBody>

      {/* Ship Building Pad */}
      <RigidBody type="fixed" position={[0, 0.1, 0]}>
        <group>
          <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[5, 64]} />
            <meshStandardMaterial color="#00ff00" emissive="#00ff00" emissiveIntensity={0.2} roughness={0.2} metalness={0.8} />
          </mesh>
        </group>
      </RigidBody>

      {/* Shop Building */}
      <RigidBody type="fixed" position={[30, 2, 0]}>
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
