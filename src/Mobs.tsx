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
  const wanderTarget = useRef<THREE.Vector3 | null>(null)
  const lastWanderTime = useRef(0)
  
  const baseColor = useMemo(() => {
    const r = 0.6 + Math.random() * 0.4 // 0.6 to 1.0 (red)
    const g = Math.random() * 0.2 // slight variation
    const b = Math.random() * 0.2
    return new THREE.Color(r, g, b)
  }, [])

  const [currentColor, setCurrentColor] = useState(baseColor.getStyle())

  useFrame((state) => {
    if (ref.current && rbRef.current) {
      const translation = rbRef.current.translation()
      const mobVec = new THREE.Vector3(translation.x, translation.y, translation.z)
      
      // Sync store position with physics position
      mob.position[0] = translation.x
      mob.position[1] = translation.y
      mob.position[2] = translation.z
      
      const planets = [
        { pos: new THREE.Vector3(0, -200, 0), radius: 200 },
        { pos: new THREE.Vector3(200, 300, -400), radius: 50 },
        { pos: new THREE.Vector3(-300, 500, 200), radius: 80 },
        { pos: new THREE.Vector3(100, 800, 500), radius: 120 },
      ]
      
      let up = new THREE.Vector3(0, 1, 0)
      let gravity = new THREE.Vector3(0, -30, 0)
      
      for (const p of planets) {
        const dist = mobVec.distanceTo(p.pos)
        if (dist < p.radius + 100) {
          up = mobVec.clone().sub(p.pos).normalize()
          gravity = up.clone().multiplyScalar(-30)
          break
        }
      }
      
      const playerPos = useGameStore.getState().playerPosition
      const playerVec = new THREE.Vector3(playerPos[0], playerPos[1], playerPos[2])
      const dist = mobVec.distanceTo(playerVec)
      
      let currentAction = 'Idle'
      const currentVel = rbRef.current.linvel()
      const currentVelVec = new THREE.Vector3(currentVel.x, currentVel.y, currentVel.z)
      
      const vertSpeed = currentVelVec.dot(up)
      const vertVel = up.clone().multiplyScalar(vertSpeed)
      vertVel.add(gravity.clone().multiplyScalar(0.016)) // approximate delta
      
      let moveDir = new THREE.Vector3()
      let speed = 0
      let jump = false
      
      const now = Date.now()
      const isHit = mob.hitTime && (now - mob.hitTime < 300)
      
      if (isHit) {
        setCurrentColor('#ffffff')
        // Knockback
        moveDir = mobVec.clone().sub(playerVec).projectOnPlane(up).normalize()
        speed = 5
        jump = true
        currentAction = 'Idle'
      } else {
        setCurrentColor(baseColor.getStyle())
        
        if (dist < 1.5) {
          currentAction = 'Punch'
          // Face the player
          const lookDir = playerVec.clone().sub(mobVec).projectOnPlane(up).normalize()
          if (lookDir.lengthSq() > 0.1) {
            const angle = Math.atan2(lookDir.x, lookDir.z)
            ref.current.rotation.y = angle
          }
        } else if (dist < 15) {
          currentAction = 'Walking'
          speed = 3
          moveDir = playerVec.clone().sub(mobVec).projectOnPlane(up).normalize()
          if (moveDir.lengthSq() > 0.1) {
            const angle = Math.atan2(moveDir.x, moveDir.z)
            ref.current.rotation.y = angle
          }
          
          // Jump occasionally if stuck
          if (currentVelVec.length() < 0.5 && Math.random() < 0.05) {
            jump = true
          }
        } else {
          // Wander
          if (!wanderTarget.current || state.clock.elapsedTime - lastWanderTime.current > 5) {
            const randomDir = new THREE.Vector3((Math.random() - 0.5) * 20, 0, (Math.random() - 0.5) * 20)
            const tangentX = new THREE.Vector3(1, 0, 0).projectOnPlane(up).normalize()
            const tangentZ = new THREE.Vector3(0, 0, 1).projectOnPlane(up).normalize()
            const offset = tangentX.multiplyScalar(randomDir.x).add(tangentZ.multiplyScalar(randomDir.z))
            
            wanderTarget.current = mobVec.clone().add(offset)
            lastWanderTime.current = state.clock.elapsedTime
          }
          
          const wdist = mobVec.distanceTo(wanderTarget.current)
          if (wdist > 1) {
            currentAction = 'Walking'
            speed = 1.5
            moveDir = wanderTarget.current.clone().sub(mobVec).projectOnPlane(up).normalize()
            if (moveDir.lengthSq() > 0.1) {
              const angle = Math.atan2(moveDir.x, moveDir.z)
              ref.current.rotation.y = angle
            }
          }
        }
      }
      
      if (jump && Math.abs(vertSpeed) < 0.1) {
        vertVel.add(up.clone().multiplyScalar(5))
      }
      
      // Apply movement
      const finalVel = moveDir.multiplyScalar(speed).add(vertVel)
      rbRef.current.setLinvel({ x: finalVel.x, y: finalVel.y, z: finalVel.z }, true)
      
      // Rotate the mob to align with 'up'
      const rbQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)
      rbRef.current.setRotation(rbQuat, true)
      
      if (action !== currentAction) {
        setAction(currentAction)
      }
    }
  })

  return (
    <RigidBody ref={rbRef} colliders={false} mass={1} type="dynamic" position={[mob.position[0], mob.position[1], mob.position[2]]} lockRotations>
      <CapsuleCollider args={[0.5, 0.5]} />
      <group ref={ref}>
        <Robot action={action} position={[0, -1, 0]} scale={0.5} color={currentColor} />
        
        {/* Health Bar */}
        <mesh position={[0, 1.5, 0]}>
          <planeGeometry args={[1 * (mob.health / 100), 0.1]} />
          <meshBasicMaterial color="red" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </RigidBody>
  )
}
