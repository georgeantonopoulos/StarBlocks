import { useRef, useEffect, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from './store'
import { PointerLockControls } from '@react-three/drei'
import { Robot } from './Robot'
import { RigidBody, CapsuleCollider } from '@react-three/rapier'

const SPEED = 10
const JUMP_FORCE = 10

export function Player() {
  const { camera } = useThree()
  const playerMeshRef = useRef<THREE.Group>(null)
  const swordRef = useRef<THREE.Group>(null)
  const controlsRef = useRef<any>(null)
  const rbRef = useRef<any>(null)
  
  const setPlayerPosition = useGameStore(s => s.setPlayerPosition)
  const inventory = useGameStore(s => s.inventory)
  
  const [isAttacking, setIsAttacking] = useState(false)
  const [action, setAction] = useState('Idle')
  
  const keys = useRef<{ [key: string]: boolean }>({})
  const playerPos = useRef(new THREE.Vector3(0, 1, 0))
  const initialPos = useRef(useGameStore.getState().playerPosition)
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const handleKeyUp = (e: KeyboardEvent) => { keys.current[e.code] = false }
    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0 && useGameStore.getState().inventory.laserSword) {
        setIsAttacking(true)
        setTimeout(() => setIsAttacking(false), 500) // Punch animation takes a bit
        
        setTimeout(() => {
          const pPos = playerPos.current
          useGameStore.getState().mobs.forEach(mob => {
            const mobVec = new THREE.Vector3(mob.position[0], mob.position[1], mob.position[2])
            const dist = mobVec.distanceTo(pPos)
            if (dist < 4) {
              useGameStore.getState().hitMob(mob.id, 50)
            }
          })
        }, 250) // Hit connects halfway through the punch
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('mousedown', handleMouseDown)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('mousedown', handleMouseDown)
    }
  }, [])

  const gameMode = useGameStore(s => s.gameMode)

  useFrame((state, delta) => {
    if (!controlsRef.current || !rbRef.current) return
    if (useGameStore.getState().health <= 0) {
      controlsRef.current.unlock()
      setAction('Death')
      return
    }

    // Calculate custom gravity and up vector
    const planets = [
      { pos: new THREE.Vector3(0, -200, 0), radius: 200 },
      { pos: new THREE.Vector3(200, 300, -400), radius: 50 },
      { pos: new THREE.Vector3(-300, 500, 200), radius: 80 },
      { pos: new THREE.Vector3(100, 800, 500), radius: 120 },
    ]
    
    const translation = rbRef.current.translation()
    const playerVec = new THREE.Vector3(translation.x, translation.y, translation.z)
    
    let up = new THREE.Vector3(0, 1, 0)
    let gravity = new THREE.Vector3(0, -30, 0)
    
    for (const p of planets) {
      const dist = playerVec.distanceTo(p.pos)
      if (dist < p.radius + 100) {
        up = playerVec.clone().sub(p.pos).normalize()
        gravity = up.clone().multiplyScalar(-30)
        break
      }
    }

    // Calculate forward and right vectors based on camera's actual orientation
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
    forward.projectOnPlane(up).normalize()

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
    right.projectOnPlane(up).normalize()

    const moveDir = new THREE.Vector3()
    if (keys.current['KeyW']) moveDir.add(forward)
    if (keys.current['KeyS']) moveDir.sub(forward)
    if (keys.current['KeyA']) moveDir.sub(right)
    if (keys.current['KeyD']) moveDir.add(right)

    let currentAction = 'Idle'

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize().multiplyScalar(SPEED)
      currentAction = 'Running'
    }
    
    if (isAttacking) {
      currentAction = 'Punch'
    }
    
    if (action !== currentAction) {
      setAction(currentAction)
    }
    
    // Apply velocity using Rapier
    const currentVel = new THREE.Vector3(rbRef.current.linvel().x, rbRef.current.linvel().y, rbRef.current.linvel().z)
    
    // Project current velocity onto 'up' to get vertical velocity
    const vertSpeed = currentVel.dot(up)
    const vertVel = up.clone().multiplyScalar(vertSpeed)
    
    // Add gravity
    vertVel.add(gravity.clone().multiplyScalar(delta))

    // Jumping
    if (keys.current['Space'] && Math.abs(vertSpeed) < 0.1) {
      vertVel.add(up.clone().multiplyScalar(JUMP_FORCE))
    }

    // Final velocity
    const finalVel = moveDir.clone().add(vertVel)
    rbRef.current.setLinvel({ x: finalVel.x, y: finalVel.y, z: finalVel.z }, true)
    
    // Fall respawn
    if (translation.y < -50 && up.y === 1) {
      rbRef.current.setTranslation({ x: 0, y: 10, z: 0 }, true)
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
      playerPos.current.set(0, 10, 0)
    } else {
      playerPos.current.set(translation.x, translation.y, translation.z)
    }
    
    // Update store position
    setPlayerPosition([playerPos.current.x, playerPos.current.y, playerPos.current.z])
    
    // Update player mesh rotation
    if (playerMeshRef.current) {
      const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).projectOnPlane(up).normalize()
      if (camForward.lengthSq() > 0.01) {
        // Rotate the RigidBody so the capsule aligns with 'up'
        const rbQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)
        rbRef.current.setRotation(rbQuat, true)
        
        // playerMeshRef is a child of the RigidBody, so its local Y is already 'up'.
        // We just need to rotate it around its local Y axis to face the camera.
        // The camera forward vector in local space:
        const localCamForward = camForward.clone().applyQuaternion(rbQuat.clone().invert())
        const angle = Math.atan2(localCamForward.x, localCamForward.z)
        playerMeshRef.current.rotation.set(0, angle, 0)
      }
    }

    // Orbit Camera Logic
    // Target is slightly above the player's base (e.g., head level)
    const targetPos = playerPos.current.clone().add(new THREE.Vector3(0, 0.5, 0))
    // Get the camera's forward direction
    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
    
    // Position camera behind the player, pushing it closer if looking up to avoid ground clipping
    let cameraDistance = 4
    if (camDir.y > 0) { // Camera is looking up, meaning it's moving down towards the ground
      const maxDist = (targetPos.y - 0.2) / camDir.y
      cameraDistance = Math.min(cameraDistance, maxDist)
    }
    
    camera.position.copy(targetPos).add(camDir.multiplyScalar(-cameraDistance))
  })

  return (
    <>
      <PointerLockControls ref={controlsRef} />
      
      <RigidBody name="player" ref={rbRef} colliders={false} mass={1} type="dynamic" position={initialPos.current} lockRotations>
        <CapsuleCollider args={[0.5, 0.5]} />
        {/* Player Mesh (Third Person View) */}
        <group ref={playerMeshRef}>
          <Robot action={action} position={[0, -1, 0]} scale={0.5} hasSword={inventory.laserSword} />
        </group>
      </RigidBody>
    </>
  )
}
