import { useState, useEffect, useCallback, useRef } from 'react'

const GAME_WIDTH = 400
const GAME_HEIGHT = 600
const BASKET_WIDTH = 80
const BASKET_HEIGHT = 20
const OBJECT_SIZE = 30
const FALL_SPEED = 2
const SPAWN_RATE = 1500 // milliseconds

// Different falling objects with points
const OBJECTS = [
  { emoji: '🍎', points: 10, color: 'bg-red-500' },
  { emoji: '🍌', points: 15, color: 'bg-yellow-500' },
  { emoji: '🍇', points: 20, color: 'bg-purple-500' },
  { emoji: '🍊', points: 12, color: 'bg-orange-500' },
  { emoji: '🥕', points: 8, color: 'bg-orange-600' },
  { emoji: '💎', points: 50, color: 'bg-blue-500' },
  { emoji: '💣', points: -20, color: 'bg-gray-800' }, // Bomb - lose points
]

function App() {
  const [gameStarted, setGameStarted] = useState(false)
  const [gameActive, setGameActive] = useState(false)
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [basketPosition, setBasketPosition] = useState(GAME_WIDTH / 2 - BASKET_WIDTH / 2)
  const [fallingObjects, setFallingObjects] = useState([])
  const [gameSpeed, setGameSpeed] = useState(1)
  const [level, setLevel] = useState(1)
  const gameAreaRef = useRef(null)

  // Move basket with mouse
  const handleMouseMove = useCallback((e) => {
    if (!gameActive || !gameAreaRef.current) return
    
    const rect = gameAreaRef.current.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const newPosition = Math.max(0, Math.min(GAME_WIDTH - BASKET_WIDTH, mouseX - BASKET_WIDTH / 2))
    setBasketPosition(newPosition)
  }, [gameActive])

  // Move basket with keyboard
  const handleKeyPress = useCallback((e) => {
    if (!gameActive) return
    
    const moveDistance = 20
    
    if (e.key === 'ArrowLeft') {
      setBasketPosition(prev => Math.max(0, prev - moveDistance))
    } else if (e.key === 'ArrowRight') {
      setBasketPosition(prev => Math.min(GAME_WIDTH - BASKET_WIDTH, prev + moveDistance))
    }
  }, [gameActive])

  // Generate falling object
  const spawnObject = useCallback(() => {
    if (!gameActive) return
    
    const objectType = OBJECTS[Math.floor(Math.random() * OBJECTS.length)]
    const newObject = {
      id: Date.now() + Math.random(),
      x: Math.random() * (GAME_WIDTH - OBJECT_SIZE),
      y: -OBJECT_SIZE,
      type: objectType,
      speed: FALL_SPEED * gameSpeed
    }
    
    setFallingObjects(prev => [...prev, newObject])
  }, [gameActive, gameSpeed])

  // Update falling objects
  const updateObjects = useCallback(() => {
    if (!gameActive) return
    
    setFallingObjects(prev => {
      const updated = prev.map(obj => ({
        ...obj,
        y: obj.y + obj.speed
      }))
      
      // Check collisions with basket
      const basketLeft = basketPosition
      const basketRight = basketPosition + BASKET_WIDTH
      const basketTop = GAME_HEIGHT - BASKET_HEIGHT - 10
      
      updated.forEach(obj => {
        const objLeft = obj.x
        const objRight = obj.x + OBJECT_SIZE
        const objBottom = obj.y + OBJECT_SIZE
        
        // Check if object hits basket
        if (
          objBottom >= basketTop &&
          objBottom <= basketTop + BASKET_HEIGHT &&
          objRight >= basketLeft &&
          objLeft <= basketRight &&
          !obj.caught
        ) {
          obj.caught = true
          setScore(prevScore => prevScore + obj.type.points)
        }
        
        // Check if object hits ground (missed)
        if (obj.y > GAME_HEIGHT && !obj.caught && obj.type.points > 0) {
          setLives(prevLives => prevLives - 1)
        }
      })
      
      // Remove objects that are off screen
      return updated.filter(obj => obj.y < GAME_HEIGHT + 50)
    })
  }, [gameActive, basketPosition])

  // Start game
  const startGame = () => {
    setGameStarted(true)
    setGameActive(true)
    setScore(0)
    setLives(3)
    setBasketPosition(GAME_WIDTH / 2 - BASKET_WIDTH / 2)
    setFallingObjects([])
    setGameSpeed(1)
    setLevel(1)
  }

  // End game
  const endGame = useCallback(() => {
    setGameActive(false)
    setFallingObjects([])
  }, [])

  // Restart game
  const restartGame = () => {
    setGameStarted(false)
    setGameActive(false)
    setScore(0)
    setLives(3)
    setBasketPosition(GAME_WIDTH / 2 - BASKET_WIDTH / 2)
    setFallingObjects([])
    setGameSpeed(1)
    setLevel(1)
  }

  // Game over when lives reach 0
  useEffect(() => {
    if (lives <= 0 && gameActive) {
      endGame()
    }
  }, [lives, gameActive, endGame])

  // Increase difficulty based on score
  useEffect(() => {
    const newLevel = Math.floor(score / 100) + 1
    if (newLevel !== level) {
      setLevel(newLevel)
      setGameSpeed(1 + (newLevel - 1) * 0.3)
    }
  }, [score, level])

  // Game loop for object movement
  useEffect(() => {
    let animationFrame
    if (gameActive) {
      const gameLoop = () => {
        updateObjects()
        animationFrame = requestAnimationFrame(gameLoop)
      }
      animationFrame = requestAnimationFrame(gameLoop)
    }
    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame)
      }
    }
  }, [gameActive, updateObjects])

  // Spawn objects periodically
  useEffect(() => {
    let spawnTimer
    if (gameActive) {
      spawnTimer = setInterval(spawnObject, SPAWN_RATE / gameSpeed)
    }
    return () => clearInterval(spawnTimer)
  }, [gameActive, spawnObject, gameSpeed])

  // Event listeners
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [handleKeyPress])

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 to-sky-600 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-lg w-full">
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">🧺 Catch the Objects</h1>
          
          {/* Game Stats */}
          <div className="flex justify-between items-center mb-4">
            <div className="bg-green-100 px-3 py-2 rounded-lg">
              <p className="text-sm text-green-600 font-semibold">Score</p>
              <p className="text-xl font-bold text-green-800">{score}</p>
            </div>
            
            <div className="bg-red-100 px-3 py-2 rounded-lg">
              <p className="text-sm text-red-600 font-semibold">Lives</p>
              <p className="text-xl font-bold text-red-800">{'❤️'.repeat(lives)}</p>
            </div>
            
            <div className="bg-blue-100 px-3 py-2 rounded-lg">
              <p className="text-sm text-blue-600 font-semibold">Level</p>
              <p className="text-xl font-bold text-blue-800">{level}</p>
            </div>
          </div>
        </div>

        {/* Game Controls */}
        {!gameStarted && (
          <div className="text-center mb-6">
            <button
              onClick={startGame}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              Start Game
            </button>
            <p className="text-gray-600 mt-2 text-sm">Use mouse or arrow keys to move the basket</p>
          </div>
        )}

        {gameStarted && !gameActive && (
          <div className="text-center mb-6">
            <p className="text-xl font-bold text-gray-800 mb-2">Game Over!</p>
            <p className="text-lg text-gray-600 mb-4">Final Score: {score}</p>
            <button
              onClick={restartGame}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              Play Again
            </button>
          </div>
        )}

        {/* Game Area */}
        <div className="relative mx-auto" style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}>
          <div
            ref={gameAreaRef}
            onMouseMove={handleMouseMove}
            className="w-full h-full bg-gradient-to-b from-sky-200 to-green-200 border-4 border-gray-400 rounded-lg relative overflow-hidden cursor-none"
            style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
          >
            {/* Falling Objects */}
            {fallingObjects.map(obj => (
              <div
                key={obj.id}
                className={`absolute flex items-center justify-center text-lg transition-all duration-75 ${obj.caught ? 'opacity-0' : 'opacity-100'}`}
                style={{
                  left: obj.x,
                  top: obj.y,
                  width: OBJECT_SIZE,
                  height: OBJECT_SIZE,
                }}
              >
                <span className="text-2xl drop-shadow-lg">{obj.type.emoji}</span>
              </div>
            ))}

            {/* Basket */}
            {gameActive && (
              <div
                className="absolute bg-gradient-to-b from-amber-600 to-amber-800 rounded-t-full border-2 border-amber-900 transition-all duration-100"
                style={{
                  left: basketPosition,
                  bottom: 10,
                  width: BASKET_WIDTH,
                  height: BASKET_HEIGHT,
                }}
              >
                <div className="w-full h-full bg-gradient-to-b from-amber-500 to-amber-700 rounded-t-full"></div>
              </div>
            )}

            {/* Ground */}
            <div className="absolute bottom-0 w-full h-2 bg-green-600"></div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-4 text-center">
          <p className="text-gray-600 text-sm mb-2">
            {gameActive 
              ? "Catch the falling objects! Avoid bombs 💣" 
              : "🍎 Fruits = Points • 💎 Gems = Bonus • 💣 Bombs = -20 points"
            }
          </p>
          
          {/* Object Legend */}
          <div className="flex justify-center gap-2 text-xs text-gray-500 flex-wrap">
            {OBJECTS.map((obj, index) => (
              <span key={index} className="bg-gray-100 px-2 py-1 rounded">
                {obj.emoji} {obj.points > 0 ? '+' : ''}{obj.points}
              </span>
            ))}
          </div>
        </div>

        {/* Controls Help */}
        <div className="mt-3 text-center text-xs text-gray-500">
          🖱️ Mouse or ⬅️➡️ Arrow keys to move
        </div>
      </div>
    </div>
  )
}

export default App