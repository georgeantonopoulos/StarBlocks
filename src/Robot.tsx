import React, { useEffect, useRef, useMemo } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import * as THREE from 'three'
import { SkeletonUtils } from 'three-stdlib'

const ROBOT_URL = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/RobotExpressive/RobotExpressive.glb'

export function Robot({ action = 'Idle', color, hasSword, ...props }: { action?: string, color?: string, hasSword?: boolean } & any) {
  const group = useRef<THREE.Group>(null)
  const { scene, animations } = useGLTF(ROBOT_URL)
  
  // Properly clone skinned meshes
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene])
  const { actions } = useAnimations(animations, group)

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
    let handBone: THREE.Object3D | null = null
    let spineBone: THREE.Object3D | null = null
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
        if (!handBone && (name === 'handr' || name === 'hand_r' || name === 'mixamorigrighthand' || (name.includes('hand') && name.includes('r') && !name.includes('end')))) {
          handBone = child
        }
        if (!spineBone && (name === 'spine' || name === 'mixamorigspine' || name.includes('spine'))) {
          spineBone = child
        }
      }
    })

    if (hasSword && handBone) {
      // Create sword group
      const swordGroup = new THREE.Group()
      swordGroup.name = 'LaserSword'
      
      const bladeGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5)
      const bladeMat = new THREE.MeshStandardMaterial({ color: 'lightblue', emissive: 'lightblue', emissiveIntensity: 2 })
      const blade = new THREE.Mesh(bladeGeo, bladeMat)
      blade.position.set(0, 0.8, 0)
      blade.castShadow = true
      
      const hiltGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.3)
      const hiltMat = new THREE.MeshStandardMaterial({ color: 'silver' })
      const hilt = new THREE.Mesh(hiltGeo, hiltMat)
      hilt.castShadow = true
      
      swordGroup.add(blade)
      swordGroup.add(hilt)
      
      // Adjust position/rotation relative to hand bone
      swordGroup.position.set(0, 0, 0)
      swordGroup.rotation.set(Math.PI / 2, 0, 0)
      
      // Fix scale if the bone is scaled down (e.g., 0.01)
      const scaleFactor = handBone.scale.x < 0.1 ? 100 : 1
      swordGroup.scale.setScalar(scaleFactor)
      
      handBone.add(swordGroup)
    }

    if (spineBone) {
      const capeGroup = new THREE.Group()
      capeGroup.name = 'DynamicCape'
      
      // A simple cape mesh
      const capeGeo = new THREE.PlaneGeometry(1.5, 3, 10, 10)
      const capeMat = new THREE.MeshStandardMaterial({ color: 'darkred', side: THREE.DoubleSide, roughness: 0.8 })
      const cape = new THREE.Mesh(capeGeo, capeMat)
      cape.castShadow = true
      
      // Position it on the back
      cape.position.set(0, -1.5, -0.5)
      // Rotate to hang down
      cape.rotation.set(-0.2, Math.PI, 0)
      
      const scaleFactor = spineBone.scale.x < 0.1 ? 100 : 1
      capeGroup.scale.setScalar(scaleFactor)
      
      capeGroup.add(cape)
      spineBone.add(capeGroup)
    }

    return () => {
      if (handBone) {
        const existingSword = handBone.getObjectByName('LaserSword')
        if (existingSword) handBone.remove(existingSword)
      }
      if (spineBone) {
        const existingCape = spineBone.getObjectByName('DynamicCape')
        if (existingCape) spineBone.remove(existingCape)
      }
    }
  }, [clonedScene, color, hasSword])

  return (
    <group ref={group} {...props} dispose={null}>
      <primitive object={clonedScene} />
    </group>
  )
}

useGLTF.preload(ROBOT_URL)
