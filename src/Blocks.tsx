import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { useGameStore, Block } from './store'
import { RigidBody } from '@react-three/rapier'

export function Blocks() {
  const blocks = useGameStore(s => s.blocks)

  return (
    <group>
      {blocks.map(block => (
        <BlockItem key={block.id} block={block} />
      ))}
    </group>
  )
}

function BlockItem({ block }: { block: Block }) {
  const ref = useRef<THREE.Mesh>(null)
  const removeBlock = useGameStore(s => s.removeBlock)
  const addInventory = useGameStore(s => s.addInventory)

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y += 0.02
      ref.current.rotation.x += 0.01
      // We don't animate Y position here if it's a physics body, but since it's a fixed sensor, we can animate the mesh inside the RigidBody
      const timeOffset = block.id.charCodeAt(0) || 0
      ref.current.position.y = Math.sin(state.clock.elapsedTime * 2 + timeOffset) * 0.2
    }
  })

  let color = 'white'
  let emissive = 'black'
  let geometry = <icosahedronGeometry args={[0.5, 2]} />
  let emissiveIntensity = 0.5
  let transmission = 0
  let roughness = 0.2
  let metalness = 0.8

  switch (block.type) {
    case 'metal':
      color = '#aaaaaa'
      metalness = 1
      roughness = 0.1
      geometry = <boxGeometry args={[0.8, 0.8, 0.8]} />
      break
    case 'engine':
      color = '#ff8800'
      emissive = '#ff4400'
      emissiveIntensity = 2
      geometry = <torusKnotGeometry args={[0.3, 0.1, 100, 16]} />
      break
    case 'warp':
      color = '#00ffff'
      emissive = '#0088ff'
      emissiveIntensity = 3
      transmission = 0.9
      roughness = 0.1
      geometry = <icosahedronGeometry args={[0.6, 3]} />
      break
    case 'laserSword':
      color = 'lightblue'
      emissive = 'lightblue'
      emissiveIntensity = 4
      transmission = 0.5
      geometry = <cylinderGeometry args={[0.05, 0.05, 2, 16]} />
      break
  }

  return (
    <RigidBody 
      type="fixed" 
      position={block.position} 
      colliders="cuboid" 
      sensor 
      onIntersectionEnter={({ other }) => {
        if (other.rigidBodyObject?.name === 'player') {
          addInventory(block.type)
          removeBlock(block.id)
        }
      }}
    >
      <mesh ref={ref} castShadow receiveShadow>
        {geometry}
        <meshPhysicalMaterial 
          color={color} 
          emissive={emissive} 
          emissiveIntensity={emissiveIntensity} 
          metalness={metalness}
          roughness={roughness}
          transmission={transmission}
          thickness={0.5}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>
    </RigidBody>
  )
}
