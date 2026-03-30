import { RigidBody, BallCollider, CylinderCollider } from '@react-three/rapier'
import { useGameStore } from './store'

export function Planets() {
  const collectUpgrade = useGameStore(s => s.collectUpgrade)
  const upgrades = useGameStore(s => s.shipUpgrades)

  return (
    <group>
      {/* Planet 1: Hyperdrive */}
      <RigidBody type="fixed" position={[200, 300, -400]} colliders="trimesh">
        <mesh>
          <sphereGeometry args={[50, 32, 32]} />
          <meshStandardMaterial color="#ff4444" roughness={0.8} />
        </mesh>
        {/* Arch Structure (formerly Landing Pad) */}
        <mesh position={[0, 49, 0]} rotation={[-Math.PI/2, 0, 0]}>
          <cylinderGeometry args={[10, 10, 2]} />
          <meshStandardMaterial color="#444444" />
        </mesh>
      </RigidBody>
      {!upgrades.hyperdrive && (
        <RigidBody type="fixed" position={[200, 352, -400]} sensor onIntersectionEnter={({ other }) => {
          if (other.rigidBodyObject?.name === 'player' || other.rigidBodyObject?.name === 'ship') collectUpgrade('hyperdrive')
        }}>
          <mesh>
            <boxGeometry args={[2, 2, 2]} />
            <meshStandardMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={2} />
          </mesh>
        </RigidBody>
      )}

      {/* Planet 2: Plasma Cannon */}
      <RigidBody type="fixed" position={[-300, 500, 200]} colliders="ball">
        <mesh>
          <sphereGeometry args={[80, 32, 32]} />
          <meshStandardMaterial color="#44ff44" roughness={0.9} />
        </mesh>
      </RigidBody>
      {!upgrades.plasmaCannon && (
        <RigidBody type="fixed" position={[-300, 582, 200]} sensor onIntersectionEnter={({ other }) => {
          if (other.rigidBodyObject?.name === 'player' || other.rigidBodyObject?.name === 'ship') collectUpgrade('plasmaCannon')
        }}>
          <mesh>
            <octahedronGeometry args={[2]} />
            <meshStandardMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={2} />
          </mesh>
        </RigidBody>
      )}
      {/* Planet 3: Shields */}
      <RigidBody type="fixed" position={[100, 800, 500]} colliders="ball">
        <mesh>
          <sphereGeometry args={[120, 32, 32]} />
          <meshStandardMaterial color="#4444ff" roughness={0.5} metalness={0.5} />
        </mesh>
      </RigidBody>
      {!upgrades.shields && (
        <RigidBody type="fixed" position={[100, 922, 500]} sensor onIntersectionEnter={({ other }) => {
          if (other.rigidBodyObject?.name === 'player' || other.rigidBodyObject?.name === 'ship') collectUpgrade('shields')
        }}>
          <mesh>
            <torusGeometry args={[3, 0.5, 16, 100]} />
            <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={2} />
          </mesh>
        </RigidBody>
      )}
    </group>
  )
}
