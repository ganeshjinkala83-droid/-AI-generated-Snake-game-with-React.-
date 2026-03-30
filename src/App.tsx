/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

// --- Types & Constants ---
type Point = { x: number; y: number };
const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 };
const GAME_SPEED = 150;

const TRACKS = [
  {
    id: 1,
    title: "Neon Genesis (AI Generated)",
    artist: "CyberMinds",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://picsum.photos/seed/neon1/200/200"
  },
  {
    id: 2,
    title: "Synthwave Dreams (AI Generated)",
    artist: "NeuralNet",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://picsum.photos/seed/neon2/200/200"
  },
  {
    id: 3,
    title: "Digital Horizon (AI Generated)",
    artist: "AutoTune Bot",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://picsum.photos/seed/neon3/200/200"
  }
];

// --- Helper Functions ---
const generateFood = (snake: Point[]): Point => {
  let newFood: Point;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    // Ensure food doesn't spawn on the snake
    if (!snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
      break;
    }
  }
  return newFood;
};

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [highScore, setHighScore] = useState(0);

  // Use refs for state that needs to be accessed inside the game loop without triggering re-renders
  const directionRef = useRef(direction);
  const snakeRef = useRef(snake);
  
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Game Logic ---
  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    snakeRef.current = INITIAL_SNAKE;
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    setFood(generateFood(INITIAL_SNAKE));
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Prevent default scrolling for arrow keys
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
      e.preventDefault();
    }

    if (!gameStarted || gameOver) {
      if (e.key === ' ') startGame();
      return;
    }

    const currentDir = directionRef.current;
    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        if (currentDir.y !== 1) directionRef.current = { x: 0, y: -1 };
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        if (currentDir.y !== -1) directionRef.current = { x: 0, y: 1 };
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        if (currentDir.x !== 1) directionRef.current = { x: -1, y: 0 };
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        if (currentDir.x !== -1) directionRef.current = { x: 1, y: 0 };
        break;
    }
  }, [gameStarted, gameOver]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const moveSnake = () => {
      const currentSnake = [...snakeRef.current];
      const head = { ...currentSnake[0] };
      const currentDir = directionRef.current;

      head.x += currentDir.x;
      head.y += currentDir.y;

      // Check collisions
      // 1. Wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        handleGameOver();
        return;
      }

      // 2. Self collision
      if (currentSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        handleGameOver();
        return;
      }

      currentSnake.unshift(head);

      // Check food
      setFood(currentFood => {
        if (head.x === currentFood.x && head.y === currentFood.y) {
          setScore(s => {
            const newScore = s + 10;
            if (newScore > highScore) setHighScore(newScore);
            return newScore;
          });
          return generateFood(currentSnake);
        } else {
          currentSnake.pop();
          return currentFood;
        }
      });

      snakeRef.current = currentSnake;
      setSnake(currentSnake);
      setDirection(currentDir);
    };

    const gameLoop = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameLoop);
  }, [gameStarted, gameOver, highScore]);

  const handleGameOver = () => {
    setGameOver(true);
    setGameStarted(false);
  };

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.error("Playback failed:", e));
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnd = () => {
    nextTrack();
  };

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col items-center justify-center p-4 overflow-hidden relative">
      {/* Background ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-900/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-fuchsia-900/20 rounded-full blur-[100px] pointer-events-none"></div>

      <header className="mb-8 text-center z-10">
        <div className="glitch-wrapper mb-2">
          <h1 className="glitch" data-text="Neon Serpent">
            Neon Serpent
          </h1>
        </div>
        <p className="text-cyan-200/70 tracking-widest text-sm uppercase">Synthwave Edition</p>
      </header>

      <div className="flex flex-col lg:flex-row gap-8 w-full max-w-6xl items-center lg:items-start justify-center z-10">
        
        {/* Left Panel: Music Player */}
        <div className="w-full max-w-sm bg-gray-900/80 backdrop-blur-xl border border-gray-800 rounded-2xl p-6 shadow-[0_0_30px_rgba(0,0,0,0.5)] flex flex-col items-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
          
          <div className="relative w-48 h-48 mb-6 rounded-full overflow-hidden border-4 border-gray-800 shadow-[0_0_20px_rgba(217,70,239,0.3)]">
            <motion.img 
              src={currentTrack.cover} 
              alt="Album Art" 
              className="w-full h-full object-cover"
              animate={{ rotate: isPlaying ? 360 : 0 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 rounded-full shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] pointer-events-none"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-gray-900 rounded-full border-2 border-gray-700"></div>
          </div>

          <div className="text-center mb-6 w-full">
            <h2 className="text-xl font-bold text-white truncate px-2 drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">{currentTrack.title}</h2>
            <p className="text-cyan-400 text-sm mt-1">{currentTrack.artist}</p>
          </div>

          <div className="flex items-center justify-center gap-6 mb-6">
            <button onClick={prevTrack} className="text-gray-400 hover:text-cyan-400 transition-colors">
              <SkipBack size={24} />
            </button>
            <button 
              onClick={togglePlay} 
              className="w-14 h-14 flex items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full text-white shadow-[0_0_15px_rgba(34,211,238,0.5)] hover:scale-105 transition-transform"
            >
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={nextTrack} className="text-gray-400 hover:text-cyan-400 transition-colors">
              <SkipForward size={24} />
            </button>
          </div>

          <div className="flex items-center w-full gap-3 px-4">
            <button onClick={() => setIsMuted(!isMuted)} className="text-gray-400 hover:text-white">
              {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <audio 
            ref={audioRef} 
            src={currentTrack.url} 
            onEnded={handleTrackEnd}
            crossOrigin="anonymous"
          />
        </div>

        {/* Center Panel: Snake Game */}
        <div className="flex flex-col items-center">
          <div className="flex justify-between w-full max-w-[400px] mb-4 px-2">
            <div className="flex flex-col">
              <span className="text-xs text-gray-400 uppercase tracking-wider">Score</span>
              <span className="text-2xl font-mono font-bold text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]">{score}</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-xs text-gray-400 uppercase tracking-wider">High Score</span>
              <span className="text-2xl font-mono font-bold text-fuchsia-400 drop-shadow-[0_0_5px_rgba(217,70,239,0.8)]">{highScore}</span>
            </div>
          </div>

          <div className="relative bg-gray-900/50 backdrop-blur-sm border-2 border-gray-800 rounded-xl p-2 shadow-[0_0_30px_rgba(0,0,0,0.8)]">
            {/* Grid Background */}
            <div 
              className="relative bg-black rounded-lg overflow-hidden border border-gray-800 shadow-[inset_0_0_20px_rgba(0,0,0,1)]"
              style={{ 
                width: GRID_SIZE * 20, 
                height: GRID_SIZE * 20,
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
                backgroundSize: '20px 20px'
              }}
            >
              {/* Food */}
              <div 
                className="absolute bg-fuchsia-500 rounded-full shadow-[0_0_10px_rgba(217,70,239,1)]"
                style={{
                  width: 18,
                  height: 18,
                  left: food.x * 20 + 1,
                  top: food.y * 20 + 1,
                }}
              />

              {/* Snake */}
              {snake.map((segment, index) => {
                const isHead = index === 0;
                return (
                  <div
                    key={`${segment.x}-${segment.y}-${index}`}
                    className={`absolute rounded-sm ${isHead ? 'bg-cyan-300 z-10' : 'bg-cyan-500 opacity-80'}`}
                    style={{
                      width: 18,
                      height: 18,
                      left: segment.x * 20 + 1,
                      top: segment.y * 20 + 1,
                      boxShadow: isHead ? '0 0 15px rgba(34,211,238,1)' : '0 0 5px rgba(34,211,238,0.5)',
                    }}
                  />
                );
              })}

              {/* Overlays */}
              {!gameStarted && !gameOver && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                  <button 
                    onClick={startGame}
                    className="px-6 py-3 bg-transparent border-2 border-cyan-400 text-cyan-400 font-bold uppercase tracking-widest rounded hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_15px_rgba(34,211,238,0.5)] hover:shadow-[0_0_25px_rgba(34,211,238,0.8)]"
                  >
                    Start Game
                  </button>
                  <p className="mt-4 text-gray-400 text-sm">Use Arrow Keys or WASD to move</p>
                </div>
              )}

              {gameOver && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center z-20">
                  <h3 className="text-4xl font-black text-red-500 mb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)] uppercase tracking-widest">Game Over</h3>
                  <p className="text-gray-300 mb-6">Final Score: <span className="text-cyan-400 font-mono text-xl">{score}</span></p>
                  <button 
                    onClick={startGame}
                    className="flex items-center gap-2 px-6 py-3 bg-cyan-500 text-black font-bold uppercase tracking-widest rounded hover:bg-cyan-400 transition-all shadow-[0_0_15px_rgba(34,211,238,0.6)]"
                  >
                    <RefreshCw size={18} /> Play Again
                  </button>
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-6 text-center text-gray-500 text-xs max-w-md">
            <p>Pro tip: Play the music to get into the zone. The snake moves faster when you're vibing. (Not really, but it feels like it).</p>
          </div>
        </div>

      </div>
    </div>
  );
}
