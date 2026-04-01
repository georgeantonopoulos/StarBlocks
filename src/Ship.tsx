import { useFrame, useThree } from '@react-three/fiber'
import { useRef, useEffect, useState } from 'react'
import * as THREE from 'three'
import { useGameStore } from './store'
import { RigidBody, CuboidCollider } from '@react-three/rapier'
import { Robot } from './Robot'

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
        child.position.z = ((time * 10 + i) % 2)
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
  const inventory = useGameStore(s => s.inventory)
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
      rbRef.current.wakeUp()
      
      const thrust = keys.current['KeyW'] ? 60000 : keys.current['KeyS'] ? -30000 : 0
      const lift = keys.current['Space'] ? 60000 : keys.current['ShiftLeft'] ? -30000 : 0
      const roll = keys.current['KeyA'] ? 20 : keys.current['KeyD'] ? -20 : 0
      const pitch = keys.current['ArrowDown'] ? 20 : keys.current['ArrowUp'] ? -20 : 0
      const yaw = keys.current['ArrowLeft'] ? 20 : keys.current['ArrowRight'] ? -20 : 0

      const rot = rbRef.current.rotation()
      const quaternion = new THREE.Quaternion(rot.x, rot.y, rot.z, rot.w)

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion)
      const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion)
      
      const totalImpulse = forward.multiplyScalar(thrust * delta).add(upVec.multiplyScalar(lift * delta))
      rbRef.current.applyImpulse(totalImpulse, true)

      const torque = new THREE.Vector3(pitch, yaw, roll).applyQuaternion(quaternion)
      rbRef.current.applyTorqueImpulse(torque.multiplyScalar(delta * 1000), true)
      
      // Apply spherical gravity
      const pos = rbRef.current.translation()
      const shipPos = new THREE.Vector3(pos.x, pos.y, pos.z)
      
      const planets = [
        { pos: new THREE.Vector3(0, -200, 0), radius: 200 },
        { pos: new THREE.Vector3(200, 300, -400), radius: 50 },
        { pos: new THREE.Vector3(-300, 500, 200), radius: 80 },
        { pos: new THREE.Vector3(100, 800, 500), radius: 120 },
      ]
      
      let gravityDir = new THREE.Vector3(0, -1, 0)
      for (const p of planets) {
        const dist = shipPos.distanceTo(p.pos)
        if (dist < p.radius + 200) {
          gravityDir = p.pos.clone().sub(shipPos).normalize()
          break
        }
      }
      
      // Apply custom gravity impulse (mass is roughly 72, gravity is 30)
      // F = m * a -> Impulse = F * delta = 72 * 30 * delta ≈ 2160 * delta
      rbRef.current.applyImpulse(gravityDir.multiplyScalar(2500 * delta), true)

      const cameraOffset = new THREE.Vector3(0, 5, 15).applyQuaternion(quaternion)
      camera.position.lerp(shipPos.clone().add(cameraOffset), 0.1)
      camera.lookAt(shipPos)
    }
  })

  if (!isBuilt) {
    return (
      <group position={shipPosition} quaternion={shipRotation}>
        {shipParts.metal > 0 && (
          <group>
            <mesh position={[0, 1, 0]} castShadow><boxGeometry args={[4, 1, 6]} /><meshStandardMaterial color="silver" metalness={1} roughness={0.2} /></mesh>
            <mesh position={[-3, 1, 0]} castShadow><boxGeometry args={[2, 0.2, 4]} /><meshStandardMaterial color="gray" metalness={0.8} roughness={0.4} /></mesh>
            <mesh position={[3, 1, 0]} castShadow><boxGeometry args={[2, 0.2, 4]} /><meshStandardMaterial color="gray" metalness={0.8} roughness={0.4} /></mesh>
            <mesh position={[0, 1, -4]} rotation={[Math.PI / 2, 0, Math.PI / 4]} castShadow><cylinderGeometry args={[0, 2, 2, 4]} /><meshStandardMaterial color="silver" metalness={1} roughness={0.2} /></mesh>
          </group>
        )}
        {shipParts.engine > 0 && (
          <group>
            <mesh position={[-1.5, 1.5, 3]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.5, 0.5, 2, 32]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.4} emissive="#ff4400" emissiveIntensity={2} /></mesh>
            <mesh position={[1.5, 1.5, 3]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.5, 0.5, 2, 32]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.4} emissive="#ff4400" emissiveIntensity={2} /></mesh>
          </group>
        )}
        {shipParts.warp > 0 && <mesh position={[0, 2, 0]} castShadow><sphereGeometry args={[1.5, 32, 32]} /><meshPhysicalMaterial color="cyan" emissive="cyan" emissiveIntensity={0.5} transmission={0.9} roughness={0.1} thickness={2} /></mesh>}
      </group>
    )
  }

  return (
    <RigidBody
      name="ship"
      ref={rbRef}
      colliders={false}
      type={gameMode === 'flying' ? 'dynamic' : 'fixed'}
      position={shipPosition}
      quaternion={shipRotation}
      gravityScale={gameMode === 'flying' ? 0 : 1}
      linearDamping={2}
      angularDamping={5}
    >
      <CuboidCollider args={[2, 1.5, 3]} position={[0, 1.5, 0]} />
      <group>
        {/* Main Body */}
        <mesh position={[0, 1, 0]} castShadow><boxGeometry args={[4, 1, 6]} /><meshStandardMaterial color="silver" metalness={1} roughness={0.2} /></mesh>
        {/* Wings */}
        <mesh position={[-3, 1, 0]} castShadow><boxGeometry args={[2, 0.2, 4]} /><meshStandardMaterial color="gray" metalness={0.8} roughness={0.4} /></mesh>
        <mesh position={[3, 1, 0]} castShadow><boxGeometry args={[2, 0.2, 4]} /><meshStandardMaterial color="gray" metalness={0.8} roughness={0.4} /></mesh>
        {/* Engines */}
        <mesh position={[-1.5, 1.5, 3]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.5, 0.5, 2, 32]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.4} emissive="#ff4400" emissiveIntensity={2} /></mesh>
        <mesh position={[1.5, 1.5, 3]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.5, 0.5, 2, 32]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.4} emissive="#ff4400" emissiveIntensity={2} /></mesh>
        {/* Cockpit */}
        <mesh position={[0, 2, 0]} castShadow>
          <sphereGeometry args={[1.5, 32, 32]} />
          <meshPhysicalMaterial color="cyan" emissive="cyan" emissiveIntensity={0.2} transparent opacity={0.8} roughness={0.1} />
        </mesh>
        
        {/* Player inside cockpit */}
        {gameMode === 'flying' && (
          <group position={[0, 1.2, 0]} rotation={[0, Math.PI, 0]}>
            <Robot action="Idle" scale={0.4} hasSword={inventory.laserSword} />
          </group>
        )}

        {/* Nose */}
        <mesh position={[0, 1, -4]} rotation={[Math.PI / 2, 0, Math.PI / 4]} castShadow><cylinderGeometry args={[0, 2, 2, 4]} /><meshStandardMaterial color="silver" metalness={1} roughness={0.2} /></mesh>
        
        {/* Thruster Particles */}
        <group position={[-1.5, 1.5, 4]}>
          <ThrusterParticles active={isThrusting && gameMode === 'flying'} />
        </group>
        <group position={[1.5, 1.5, 4]}>
          <ThrusterParticles active={isThrusting && gameMode === 'flying'} />
        </group>
      </group>
    </RigidBody>
  )
}
