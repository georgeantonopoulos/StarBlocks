import React, { useEffect, useRef, useMemo, useState } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { useFrame, createPortal } from '@react-three/fiber'
import * as THREE from 'three'
import { SkeletonUtils } from 'three-stdlib'

const ROBOT_URL = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/RobotExpressive/RobotExpressive.glb'

export function Robot({ action = 'Idle', color, hasSword, ...props }: { action?: string, color?: string, hasSword?: boolean } & any) {
  const group = useRef<THREE.Group>(null)
  const swordRef = useRef<THREE.Group>(null)
  const { scene, animations } = useGLTF(ROBOT_URL)
  
  // Properly clone skinned meshes
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene])
  const { actions } = useAnimations(animations, group)

  const [handBone, setHandBone] = useState<THREE.Object3D | null>(null)
  const [spineBone, setSpineBone] = useState<THREE.Object3D | null>(null)

  useFrame((state) => {
    if (swordRef.current && action === 'Punch') {
      const time = state.clock.getElapsedTime()
      // Swing animation
      swordRef.current.rotation.x = Math.PI / 2 + Math.sin(time * 15) * 1.5
    } else if (swordRef.current) {
      swordRef.current.rotation.x = Math.PI / 2
    }
  })

  useEffect(() => {
    if (actions && actions[action]) {
      const currentAction = actions[action]
      currentAction.reset().fadeIn(0.2).play()
      return () => {
        currentAction.fadeOut(0.2)
      }
    }
  }, [action, actions])

  useEffect(() => {
    let hBone: THREE.Object3D | null = null
    let sBone: THREE.Object3D | null = null
    
    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true
        child.receiveShadow = true
        if (color) {
          const mesh = child as THREE.Mesh
          mesh.material = (mesh.material as THREE.Material).clone()
          if ('color' in mesh.material) {
            (mesh.material as THREE.MeshStandardMaterial).color.set(color)
          }
        }
      }
      if (child.type === 'Bone' || (child as any).isBone) {
        const name = child.name.toLowerCase()
        if (!hBone && (name === 'handr' || name === 'hand_r' || name === 'mixamorigrighthand' || (name.includes('hand') && name.includes('r') && !name.includes('end')))) {
          hBone = child
        }
        if (!sBone && (name === 'spine' || name === 'mixamorigspine' || name.includes('spine'))) {
          sBone = child
        }
      }
    })
    
    setHandBone(hBone)
    setSpineBone(sBone)
  }, [clonedScene, color])

  return (
    <group ref={group} {...props} dispose={null}>
      <primitive object={clonedScene} />
      
      {hasSword && handBone && createPortal(
        <group ref={swordRef} scale={handBone.scale.x < 0.1 ? 100 : 1}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 1.5]} />
            <meshStandardMaterial color="lightblue" emissive="lightblue" emissiveIntensity={2} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.3]} />
            <meshStandardMaterial color="silver" />
          </mesh>
        </group>,
        handBone
      )}

      {spineBone && createPortal(
        <group scale={spineBone.scale.x < 0.1 ? 100 : 1}>
          <mesh position={[0, -1.5, -0.5]} rotation={[-0.2, Math.PI, 0]} castShadow>
            <planeGeometry args={[1.5, 3, 10, 10]} />
            <meshStandardMaterial color="darkred" side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        </group>,
        spineBone
      )}
    </group>
  )
}

useGLTF.preload(ROBOT_URL)
