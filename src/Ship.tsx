import { useFrame, useThree } from '@react-three/fiber'
import { useRef, useEffect, useState } from 'react'
import * as THREE from 'three'
import { useGameStore } from './store'
import { RigidBody, CuboidCollider } from '@react-three/rapier'

function ThrusterParticles({ active }: { active: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  
  useFrame((state) => {
    if (!groupRef.current) return
    const time = state.clock.getElapsedTime()
    groupRef.current.children.forEach((child, i) => {
      if (active) {
        child.visible = true
        const scale = Math.max(0, Math.sin(time * 20 + i) * 0.5 + 0.5)
        child.scale.setScalar(scale)
        child.position.z = -((time * 10 + i) % 2)
      } else {
        child.visible = false
      }
    })
  })

  return (
    <group ref={groupRef}>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} position={[0, 0, i * 0.2]}>
          <sphereGeometry args={[0.2, 8, 8]} />
          <meshBasicMaterial color="#ff8800" transparent opacity={0.6} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  )
}

export function Ship() {
  const { camera } = useThree()
  const shipParts = useGameStore(s => s.shipParts)
  const gameMode = useGameStore(s => s.gameMode)
  const isBuilt = shipParts.metal >= 1 && shipParts.engine >= 1 && shipParts.warp >= 1
  const rbRef = useRef<any>(null)
  const keys = useRef<{ [key: string]: boolean }>({})
  const [isThrusting, setIsThrusting] = useState(false)

  const shipPosition = useGameStore(s => s.shipPosition)
  const shipRotation = useGameStore(s => s.shipRotation)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      keys.current[e.code] = true
      if (e.code === 'KeyW' && useGameStore.getState().gameMode === 'flying') setIsThrusting(true)
      if (e.code === 'KeyE' && useGameStore.getState().gameMode === 'flying') {
        e.stopImmediatePropagation()
        if (rbRef.current) {
          const pos = rbRef.current.translation()
          const rot = rbRef.current.rotation()
          useGameStore.getState().exitShip(
            [pos.x + 5, pos.y + 2, pos.z],
            [pos.x, pos.y, pos.z],
            [rot.x, rot.y, rot.z, rot.w]
          )
        }
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => { 
      keys.current[e.code] = false 
      if (e.code === 'KeyW') setIsThrusting(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  useFrame((state, delta) => {
    if (gameMode === 'flying' && rbRef.current) {
      const thrust = keys.current['KeyW'] ? 5000 : keys.current['KeyS'] ? -2000 : 0
      const roll = keys.current['KeyA'] ? 10 : keys.current['KeyD'] ? -10 : 0
      const pitch = keys.current['ArrowUp'] ? 10 : keys.current['ArrowDown'] ? -10 : 0
      const yaw = keys.current['ArrowLeft'] ? 10 : keys.current['ArrowRight'] ? -10 : 0

      const rot = rbRef.current.rotation()
      const quaternion = new THREE.Quaternion(rot.x, rot.y, rot.z, rot.w)

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion)
      rbRef.current.applyImpulse(forward.multiplyScalar(thrust * delta), true)

      const torque = new THREE.Vector3(pitch, yaw, roll).applyQuaternion(quaternion)
      rbRef.current.applyTorqueImpulse(torque.multiplyScalar(delta * 500), true)

      const pos = rbRef.current.translation()
      const shipPos = new THREE.Vector3(pos.x, pos.y, pos.z)
      const cameraOffset = new THREE.Vector3(0, 5, 15).applyQuaternion(quaternion)
      camera.position.lerp(shipPos.clone().add(cameraOffset), 0.1)
      camera.lookAt(shipPos)
    }
  })

  if (!isBuilt) {
    return (
      <group position={[0, 0.1, 0]} rotation={[0, Math.PI, 0]}>
        {shipParts.metal > 0 && <mesh position={[0, 1, 0]} castShadow><boxGeometry args={[4, 1, 6]} /><meshStandardMaterial color="silver" metalness={1} roughness={0.2} /></mesh>}
        {shipParts.engine > 0 && <mesh position={[0, 1.5, -3]} castShadow><cylinderGeometry args={[0.5, 0.5, 2, 32]} rotation={[Math.PI / 2, 0, 0]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.4} emissive="#ff4400" emissiveIntensity={2} /></mesh>}
        {shipParts.warp > 0 && <mesh position={[0, 2, 0]} castShadow><sphereGeometry args={[1, 32, 32]} /><meshPhysicalMaterial color="cyan" emissive="cyan" emissiveIntensity={2} transmission={0.9} roughness={0.1} thickness={2} /></mesh>}
      </group>
    )
  }

  return (
    <RigidBody
      name="ship"
      ref={rbRef}
      type={gameMode === 'flying' ? 'dynamic' : 'fixed'}
      position={shipPosition}
      rotation={shipRotation}
      gravityScale={gameMode === 'flying' ? 0 : 1}
      linearDamping={2}
      angularDamping={5}
    >
      <CuboidCollider args={[2, 1.5, 3]} position={[0, 1.5, 0]} />
      <group rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 1, 0]} castShadow><boxGeometry args={[4, 1, 6]} /><meshStandardMaterial color="silver" metalness={1} roughness={0.2} /></mesh>
        <mesh position={[-1.5, 1.5, -3]} castShadow><cylinderGeometry args={[0.5, 0.5, 2, 32]} rotation={[Math.PI / 2, 0, 0]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.4} emissive="#ff4400" emissiveIntensity={2} /></mesh>
        <mesh position={[1.5, 1.5, -3]} castShadow><cylinderGeometry args={[0.5, 0.5, 2, 32]} rotation={[Math.PI / 2, 0, 0]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.4} emissive="#ff4400" emissiveIntensity={2} /></mesh>
        <mesh position={[0, 2, 0]} castShadow><sphereGeometry args={[1, 32, 32]} /><meshPhysicalMaterial color="cyan" emissive="cyan" emissiveIntensity={2} transmission={0.9} roughness={0.1} thickness={2} /></mesh>
        <mesh position={[0, 1.5, 1.5]} castShadow><boxGeometry args={[2, 1, 2]} /><meshStandardMaterial color="#4444ff" transmission={0.8} transparent /></mesh>
        
        {/* Thruster Particles */}
        <group position={[-1.5, 1.5, -4]}>
          <ThrusterParticles active={isThrusting && gameMode === 'flying'} />
        </group>
        <group position={[1.5, 1.5, -4]}>
          <ThrusterParticles active={isThrusting && gameMode === 'flying'} />
        </group>
      </group>
    </RigidBody>
  )
}
