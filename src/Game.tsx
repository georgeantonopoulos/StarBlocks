import { Canvas } from '@react-three/fiber'
import { Sky, Stars } from '@react-three/drei'
import { Player } from './Player'
import { World } from './World'
import { Blocks } from './Blocks'
import { Mobs } from './Mobs'
import { UI } from './UI'
import { Ship } from './Ship'
import { Planets } from './Planets'
import { useGameStore } from './store'
import { useEffect } from 'react'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { Physics } from '@react-three/rapier'
import * as THREE from 'three'

export function Game() {
  const buildShip = useGameStore(s => s.buildShip)
  const buyItem = useGameStore(s => s.buyItem)
  const gameMode = useGameStore(s => s.gameMode)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'KeyE') {
        const state = useGameStore.getState()
        if (state.gameMode === 'flying') return // Handled by Ship.tsx
        
        const [x, y, z] = state.playerPosition
        const distToShipPad = Math.sqrt(x * x + z * z)
        const distToShop = Math.sqrt((x - 30) * (x - 30) + z * z)
        const distToShip = new THREE.Vector3(x, y, z).distanceTo(new THREE.Vector3(...state.shipPosition))

        const { inventory, shipParts } = state
        const isBuilt = shipParts.metal >= 1 && shipParts.engine >= 1 && shipParts.warp >= 1

        if (isBuilt && distToShip < 15) {
          e.stopImmediatePropagation()
          state.enterShip()
        } else if (isBuilt && distToShipPad < 6) {
          // Recall ship
          state.exitShip(
            [0, 1, 0],
            [0, 0.1, 0],
            [0, 0, 0, 1]
          )
          state.setMessage("Ship recalled to pad.")
        } else if (!isBuilt && distToShipPad < 6) {
          // Try to build ship parts
          if (shipParts.metal === 0 && inventory.metal > 0) buildShip('metal')
          else if (shipParts.engine === 0 && inventory.engine > 0) buildShip('engine')
          else if (shipParts.warp === 0 && inventory.warp > 0) buildShip('warp')
        } else if (distToShop < 6) {
          // Shop: Buy warp for 2 metal
          buyItem('warp', 'metal', 2)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [buildShip, buyItem])

  return (
    <div className="w-full h-screen bg-black">
      <Canvas shadows camera={{ fov: 75 }}>
        <Sky sunPosition={[100, 20, 100]} turbidity={0.1} rayleigh={0.5} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        <Physics gravity={[0, -30, 0]}>
          {gameMode === 'walking' && <Player />}
          <Ship />
          <Planets />
          <World />
          <Blocks />
          <Mobs />
        </Physics>
        
        <EffectComposer>
          <Bloom luminanceThreshold={0.5} mipmapBlur intensity={0.15} />
          <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>
      </Canvas>
      <UI />
      
      {/* Interaction Hint */}
      <div className="absolute bottom-32 left-1/2 -translate-x-1/2 text-white/50 font-mono text-sm pointer-events-none text-center">
        {gameMode === 'walking' ? (
          <>
            WASD to Move • Space to Jump • Mouse to Look • Click to Attack<br/>
            Press E near Ship to Enter • Press E near Pad to Build/Recall • Press E near Shop to Buy Warp
          </>
        ) : (
          <>
            FLYING MODE<br/>
            W/S to Thrust • Space/Shift to Lift/Descend • Arrows to Steer • E to Exit
          </>
        )}
      </div>
    </div>
  )
}
