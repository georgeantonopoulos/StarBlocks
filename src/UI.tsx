import { useGameStore } from './store'
import { useEffect, useState, useRef } from 'react'
import { Shield, Zap, Box, Rocket } from 'lucide-react'

export function UI() {
  const inventory = useGameStore(s => s.inventory)
  const health = useGameStore(s => s.health)
  const message = useGameStore(s => s.message)
  const setMessage = useGameStore(s => s.setMessage)
  const shipParts = useGameStore(s => s.shipParts)
  const shipUpgrades = useGameStore(s => s.shipUpgrades)
  
  const [flash, setFlash] = useState(false)
  const prevHealth = useRef(health)

  useEffect(() => {
    if (health < prevHealth.current) {
      setFlash(true)
      setTimeout(() => setFlash(false), 200)
    }
    prevHealth.current = health
  }, [health])

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [message, setMessage])

  return (
    <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
      {/* Damage Flash */}
      <div className={`absolute inset-0 bg-red-500 transition-opacity duration-200 ${flash ? 'opacity-30' : 'opacity-0'}`} />
      
      {/* Top Bar */}
      <div className="flex justify-between items-start">
        {/* Health */}
        <div className="bg-black/50 p-4 rounded-lg text-white font-mono backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="text-red-500" />
            <span className="text-xl">Health: {Math.round(health)}</span>
          </div>
          <div className="w-48 h-4 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-red-500 transition-all duration-300"
              style={{ width: `${health}%` }}
            />
          </div>
        </div>

        {/* Inventory */}
        <div className="bg-black/50 p-4 rounded-lg text-white font-mono backdrop-blur-sm flex flex-col gap-2">
          <div className="text-lg font-bold border-b border-gray-600 pb-2 mb-2">Inventory</div>
          <div className="flex items-center gap-2">
            <Box className="text-gray-400" />
            <span>Metal: {inventory.metal}</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="text-yellow-500" />
            <span>Engine: {inventory.engine}</span>
          </div>
          <div className="flex items-center gap-2">
            <Rocket className="text-cyan-500" />
            <span>Warp: {inventory.warp}</span>
          </div>
          {inventory.laserSword && (
            <div className="text-red-500 font-bold mt-2 animate-pulse">
              Laser Sword Equipped
            </div>
          )}
        </div>
      </div>

      {/* Center Message */}
      {message && (
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-6 py-3 rounded-full text-lg font-bold animate-bounce backdrop-blur-sm text-center">
          {message}
        </div>
      )}

      {/* Bottom Bar - Ship Progress */}
      <div className="self-center bg-black/50 p-4 rounded-lg text-white font-mono backdrop-blur-sm w-96">
        <div className="text-center font-bold mb-2">Ship Construction</div>
        <div className="flex justify-between text-sm">
          <span className={shipParts.metal > 0 ? 'text-green-400' : 'text-gray-400'}>Metal (1)</span>
          <span className={shipParts.engine > 0 ? 'text-green-400' : 'text-gray-400'}>Engine (1)</span>
          <span className={shipParts.warp > 0 ? 'text-green-400' : 'text-gray-400'}>Warp (1)</span>
        </div>
        {(shipParts.metal > 0 && shipParts.engine > 0 && shipParts.warp > 0) && (
          <div className="text-center text-green-400 font-bold mt-4 animate-pulse text-xl">
            SHIP COMPLETE! Press E to Fly!
          </div>
        )}
        
        {/* Ship Upgrades */}
        {(shipParts.metal > 0 && shipParts.engine > 0 && shipParts.warp > 0) && (
          <div className="mt-4 pt-4 border-t border-gray-600">
            <div className="text-center font-bold mb-2 text-blue-400">Ship Upgrades</div>
            <div className="flex justify-between text-xs">
              <span className={shipUpgrades.hyperdrive ? 'text-fuchsia-400 font-bold' : 'text-gray-500'}>Hyperdrive</span>
              <span className={shipUpgrades.plasmaCannon ? 'text-yellow-400 font-bold' : 'text-gray-500'}>Plasma Cannon</span>
              <span className={shipUpgrades.shields ? 'text-cyan-400 font-bold' : 'text-gray-500'}>Shields</span>
            </div>
          </div>
        )}
      </div>
      
      {/* Game Over */}
      {health <= 0 && (
        <div className="absolute inset-0 bg-red-900/80 flex items-center justify-center flex-col pointer-events-auto">
          <div className="text-6xl text-white font-bold mb-4">GAME OVER</div>
          <button 
            className="px-6 py-3 bg-white text-red-900 font-bold rounded-lg hover:bg-gray-200"
            onClick={() => window.location.reload()}
          >
            Restart
          </button>
        </div>
      )}

      {/* Crosshair */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white/50 rounded-full" />
    </div>
  )
}
