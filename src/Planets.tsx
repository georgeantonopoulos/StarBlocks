import { RigidBody, BallCollider, CylinderCollider } from '@react-three/rapier'
import { useGameStore } from './store'
import { useMemo } from 'react'
import * as THREE from 'three'

function generatePlanetTexture(color1: string, color2: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = color1
    context.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 2000; i++) {
      context.fillStyle = color2
      context.globalAlpha = Math.random() * 0.5
      const x = Math.random() * 512
      const y = Math.random() * 512
      const r = Math.random() * 20 + 5
      context.beginPath()
      context.arc(x, y, r, 0, Math.PI * 2)
      context.fill()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 16
  return texture
}

export function Planets() {
  const collectUpgrade = useGameStore(s => s.collectUpgrade)
  const upgrades = useGameStore(s => s.shipUpgrades)

  const tex1 = useMemo(() => generatePlanetTexture('#ff4444', '#aa0000'), [])
  const tex2 = useMemo(() => generatePlanetTexture('#44ff44', '#00aa00'), [])
  const tex3 = useMemo(() => generatePlanetTexture('#4444ff', '#0000aa'), [])

  return (
    <group>
      {/* Planet 1: Hyperdrive */}
      <RigidBody type="fixed" position={[200, 300, -400]} colliders="trimesh">
        <mesh>
          <sphereGeometry args={[50, 32, 32]} />
          <meshStandardMaterial map={tex1} roughness={0.8} />
        </mesh>
        {/* Arch Structure */}
        <mesh position={[0, 50, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[10, 2, 16, 32, Math.PI]} />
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
          <meshStandardMaterial map={tex2} roughness={0.9} />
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
          <meshStandardMaterial map={tex3} roughness={0.5} metalness={0.5} />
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
