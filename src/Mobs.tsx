import { useFrame } from '@react-three/fiber'
import { useRef, useState, useMemo } from 'react'
import * as THREE from 'three'
import { useGameStore, Mob } from './store'
import { Robot } from './Robot'
import { RigidBody, CapsuleCollider } from '@react-three/rapier'

export function Mobs() {
  const mobs = useGameStore(s => s.mobs)
  const updateMobs = useGameStore(s => s.updateMobs)
  const takeDamage = useGameStore(s => s.takeDamage)
  const stealBlock = useGameStore(s => s.stealBlock)
  const lastStealTime = useRef(0)
  const lastSpawnTime = useRef(0)

  useFrame((state, delta) => {
    const playerPosition = useGameStore.getState().playerPosition
    // We still update logic state, but movement is now handled by Rapier per mob
    updateMobs(delta, playerPosition)
    
    // Check damage to player
    mobs.forEach(mob => {
      const dx = mob.position[0] - playerPosition[0]
      const dz = mob.position[2] - playerPosition[2]
      const dist = Math.sqrt(dx * dx + dz * dz)
      
      if (dist < 1.5) {
        takeDamage(10 * delta) // Damage per second
        
        // Steal block every 2 seconds
        if (state.clock.elapsedTime - lastStealTime.current > 2) {
          stealBlock()
          lastStealTime.current = state.clock.elapsedTime
        }
      }
    })

    // Spawn mobs
    if (state.clock.elapsedTime - lastSpawnTime.current > 10 && mobs.length < 5) {
      useGameStore.getState().spawnMob([-30 + Math.random() * 10, 5, (Math.random() - 0.5) * 20])
      lastSpawnTime.current = state.clock.elapsedTime
    }
  })

  return (
    <group>
      {mobs.map(mob => (
        <MobItem key={mob.id} mob={mob} />
      ))}
    </group>
  )
}

function MobItem({ mob }: { mob: Mob }) {
  const ref = useRef<THREE.Group>(null)
  const rbRef = useRef<any>(null)
  const [action, setAction] = useState('Idle')
  
  const color = useMemo(() => {
    const r = 0.6 + Math.random() * 0.4 // 0.6 to 1.0 (red)
    const g = Math.random() * 0.2 // slight variation
    const b = Math.random() * 0.2
    return new THREE.Color(r, g, b).getStyle()
  }, [])

  useFrame(() => {
    if (ref.current && rbRef.current) {
      const translation = rbRef.current.translation()
      // Sync store position with physics position
      mob.position[0] = translation.x
      mob.position[1] = translation.y
      mob.position[2] = translation.z
      
      const playerPos = useGameStore.getState().playerPosition
      const dx = playerPos[0] - translation.x
      const dz = playerPos[2] - translation.z
      const dist = Math.sqrt(dx * dx + dz * dz)
      
      // Face the player
      const angle = Math.atan2(dx, dz)
      ref.current.rotation.y = angle
      
      let currentAction = 'Idle'
      
      const currentVel = rbRef.current.linvel()
      let moveX = 0
      let moveZ = 0
      
      if (dist < 1.5) {
        currentAction = 'Punch'
      } else if (dist < 15) {
        currentAction = 'Walking'
        const speed = 3
        moveX = Math.sin(angle) * speed
        moveZ = Math.cos(angle) * speed
      }
      
      // Apply movement
      rbRef.current.setLinvel({ x: moveX, y: currentVel.y, z: moveZ }, true)
      
      if (action !== currentAction) {
        setAction(currentAction)
      }
    }
  })

  return (
    <RigidBody ref={rbRef} colliders={false} mass={1} type="dynamic" position={[mob.position[0], mob.position[1], mob.position[2]]} lockRotations>
      <CapsuleCollider args={[0.5, 0.5]} />
      <group ref={ref}>
        <Robot action={action} position={[0, -1, 0]} scale={0.5} color={color} />
        
        {/* Health Bar */}
        <mesh position={[0, 1.5, 0]}>
          <planeGeometry args={[1 * (mob.health / 100), 0.1]} />
          <meshBasicMaterial color="red" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </RigidBody>
  )
}
