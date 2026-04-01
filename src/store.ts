import { create } from 'zustand'

export type BlockType = 'metal' | 'engine' | 'warp' | 'laserSword'

export interface Block {
  id: string
  type: BlockType
  position: [number, number, number]
}

export interface Mob {
  id: string
  position: [number, number, number]
  health: number
  hitTime?: number
}

interface GameState {
  inventory: {
    metal: number
    engine: number
    warp: number
    laserSword: boolean
  }
  blocks: Block[]
  mobs: Mob[]
  shipParts: {
    metal: number
    engine: number
    warp: number
  }
  playerPosition: [number, number, number]
  health: number
  message: string | null
  
  gameMode: 'walking' | 'flying'
  shipPosition: [number, number, number]
  shipRotation: [number, number, number, number]
  shipUpgrades: {
    hyperdrive: boolean
    plasmaCannon: boolean
    shields: boolean
  }

  addInventory: (type: BlockType) => void
  removeBlock: (id: string) => void
  buildShip: (part: 'metal' | 'engine' | 'warp') => void
  setPlayerPosition: (pos: [number, number, number]) => void
  takeDamage: (amount: number) => void
  hitMob: (id: string, damage: number) => void
  spawnMob: (position: [number, number, number]) => void
  spawnBlock: (type: BlockType, position: [number, number, number]) => void
  updateMobs: (delta: number, playerPos: [number, number, number]) => void
  buyItem: (type: BlockType, costType: 'metal', costAmount: number) => void
  setMessage: (msg: string | null) => void
  stealBlock: () => void
  enterShip: () => void
  exitShip: (pos: [number, number, number], shipPos: [number, number, number], shipRot: [number, number, number, number]) => void
  collectUpgrade: (upgrade: keyof GameState['shipUpgrades']) => void
}

const generateId = () => Math.random().toString(36).substring(2, 9)

const getSurfacePos = (x: number, z: number, yOffset = 0.5): [number, number, number] => {
  const yBase = -200 + Math.sqrt(40000 - x * x - z * z)
  const nx = x / 200
  const ny = (yBase + 200) / 200
  const nz = z / 200
  return [x + nx * yOffset, yBase + ny * yOffset, z + nz * yOffset]
}

export const useGameStore = create<GameState>((set, get) => ({
  inventory: {
    metal: 0,
    engine: 0,
    warp: 0,
    laserSword: false,
  },
  blocks: [
    // Initial blocks
    { id: generateId(), type: 'laserSword', position: getSurfacePos(-20, 0) },
    { id: generateId(), type: 'metal', position: getSurfacePos(0, 20) },
    { id: generateId(), type: 'metal', position: getSurfacePos(5, 25) },
    { id: generateId(), type: 'metal', position: getSurfacePos(-5, 22) },
    { id: generateId(), type: 'metal', position: getSurfacePos(10, 20) },
    { id: generateId(), type: 'metal', position: getSurfacePos(-10, 25) },
    { id: generateId(), type: 'engine', position: getSurfacePos(0, -20) },
    { id: generateId(), type: 'engine', position: getSurfacePos(5, -25) },
    { id: generateId(), type: 'engine', position: getSurfacePos(-5, -22) },
  ],
  mobs: [
    { id: generateId(), position: getSurfacePos(-30, 10), health: 100 },
    { id: generateId(), position: getSurfacePos(-35, -10), health: 100 },
    { id: generateId(), position: getSurfacePos(-25, 0), health: 100 },
  ],
  shipParts: {
    metal: 0,
    engine: 0,
    warp: 0,
  },
  playerPosition: [0, 1, 0],
  health: 100,
  message: 'Welcome! Collect Metal (South) and Engines (North). Find the Laser Sword (West).',

  gameMode: 'walking',
  shipPosition: getSurfacePos(0, 0, 0.1),
  shipRotation: [0, 0, 0, 1],
  shipUpgrades: { hyperdrive: false, plasmaCannon: false, shields: false },

  enterShip: () => set({ gameMode: 'flying', message: 'Entered Ship! W/S: Thrust, Arrows: Steer, E: Exit' }),
  exitShip: (pos, shipPos, shipRot) => set({ gameMode: 'walking', playerPosition: pos, shipPosition: shipPos, shipRotation: shipRot, message: 'Exited Ship.' }),
  collectUpgrade: (upgrade) => set((state) => ({
    shipUpgrades: { ...state.shipUpgrades, [upgrade]: true },
    message: `Acquired ${upgrade.toUpperCase()} upgrade!`
  })),

  addInventory: (type) => set((state) => {
    if (type === 'laserSword') {
      return { inventory: { ...state.inventory, laserSword: true }, message: 'Acquired Laser Sword! Click to attack.' }
    }
    return { 
      inventory: { ...state.inventory, [type]: (state.inventory[type as keyof typeof state.inventory] as number) + 1 },
      message: `Collected ${type} block!`
    }
  }),

  removeBlock: (id) => set((state) => ({
    blocks: state.blocks.filter(b => b.id !== id)
  })),

  buildShip: (part) => set((state) => {
    if (state.inventory[part] > 0) {
      return {
        inventory: { ...state.inventory, [part]: state.inventory[part] - 1 },
        shipParts: { ...state.shipParts, [part]: state.shipParts[part] + 1 },
        message: `Added ${part} to ship!`
      }
    }
    return { message: `You need ${part} to build the ship.` }
  }),

  setPlayerPosition: (pos) => set({ playerPosition: pos }),

  takeDamage: (amount) => set((state) => ({
    health: Math.max(0, state.health - amount)
  })),

  hitMob: (id, damage) => set((state) => {
    const mobs = state.mobs.map(m => m.id === id ? { ...m, health: m.health - damage, hitTime: Date.now() } : m)
    const deadMobs = mobs.filter(m => m.health <= 0)
    
    // Spawn metal when mob dies
    const newBlocks = [...state.blocks]
    deadMobs.forEach(m => {
      newBlocks.push({ id: generateId(), type: 'metal', position: [m.position[0], 0.5, m.position[2]] })
    })

    return {
      mobs: mobs.filter(m => m.health > 0),
      blocks: newBlocks,
      message: deadMobs.length > 0 ? 'Defeated mob! It dropped metal.' : state.message
    }
  }),

  spawnMob: (position) => set((state) => ({
    mobs: [...state.mobs, { id: generateId(), position, health: 100 }]
  })),

  spawnBlock: (type, position) => set((state) => ({
    blocks: [...state.blocks, { id: generateId(), type, position }]
  })),

  updateMobs: (delta, playerPos) => set((state) => {
    // Movement is now handled by physics in Mobs.tsx
    // We keep this function in case we need to update other mob states globally
    return state
  }),

  buyItem: (type, costType, costAmount) => set((state) => {
    if (state.inventory[costType] >= costAmount) {
      return {
        inventory: {
          ...state.inventory,
          [costType]: state.inventory[costType] - costAmount,
          [type]: (state.inventory[type as keyof typeof state.inventory] as number) + 1
        },
        message: `Bought ${type} for ${costAmount} ${costType}!`
      }
    }
    return { message: `Not enough ${costType} to buy ${type}. Need ${costAmount}.` }
  }),

  setMessage: (msg) => set({ message: msg }),

  stealBlock: () => set((state) => {
    // Steal a random block if the player has any
    const types: ('metal' | 'engine' | 'warp')[] = ['metal', 'engine', 'warp']
    const available = types.filter(t => state.inventory[t] > 0)
    
    if (available.length > 0) {
      const typeToSteal = available[Math.floor(Math.random() * available.length)]
      return {
        inventory: {
          ...state.inventory,
          [typeToSteal]: state.inventory[typeToSteal] - 1
        },
        message: `A mob stole your ${typeToSteal}!`
      }
    }
    return state
  })
}))
