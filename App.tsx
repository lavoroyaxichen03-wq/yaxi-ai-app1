import React, { useState } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameState } from './types';
import { GAME_DURATION } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('LOADING');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-900 text-white select-none">
      
      {/* Game Layer */}
      <GameCanvas 
        gameState={gameState} 
        setGameState={setGameState} 
        setScore={setScore} 
        setTimeLeft={setTimeLeft}
      />

      {/* HUD Layer */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none z-20">
        <div className="flex flex-col">
          <span className="font-arcade text-sm text-blue-400 uppercase tracking-widest mb-1">Score</span>
          <span className="font-arcade text-5xl font-bold text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
            {score}
          </span>
        </div>
        
        {gameState === 'PLAYING' && (
          <div className="flex flex-col items-end">
             <span className="font-arcade text-sm text-red-400 uppercase tracking-widest mb-1">Time</span>
             <span className={`font-arcade text-5xl font-bold ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
              {timeLeft}
            </span>
          </div>
        )}
      </div>

      {/* Overlays */}
      {gameState === 'LOADING' && (
        <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center z-50">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <h2 className="font-arcade text-xl text-blue-400 animate-pulse">Initializing Vision System...</h2>
          <p className="mt-2 text-slate-400 text-sm">Please allow camera access.</p>
          <p className="mt-1 text-slate-500 text-xs">First load may take a moment.</p>
        </div>
      )}

      {gameState === 'ERROR' && (
        <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center z-50 p-6 text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="font-arcade text-3xl text-red-500 mb-2">Camera Error</h2>
          <p className="text-slate-300 max-w-md mb-6">
            We couldn't access your camera. Please ensure you have granted camera permissions and that no other app is using it.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-full transition-colors"
          >
            RETRY
          </button>
        </div>
      )}

      {gameState === 'MENU' && (
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center z-50">
          <h1 className="font-arcade text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 mb-8 drop-shadow-2xl text-center">
            NEON SLICE
          </h1>
          <div className="max-w-md text-center mb-8 space-y-2">
            <p className="text-xl text-slate-200">Use your hand to slice fruits!</p>
            <p className="text-sm text-slate-400">Stand back, ensure good lighting, and show your hand to the camera.</p>
          </div>
          <button
            onClick={() => setGameState('PLAYING')}
            className="group relative px-8 py-4 bg-transparent overflow-hidden rounded-full hover:scale-105 transition-transform duration-200"
          >
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-blue-600 to-purple-600 opacity-80 group-hover:opacity-100 transition-opacity"></div>
            <span className="relative font-arcade text-2xl font-bold tracking-wider">START GAME</span>
          </button>
        </div>
      )}

      {gameState === 'GAME_OVER' && (
        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center z-50 animate-in fade-in duration-500">
          <h2 className="font-arcade text-6xl font-bold text-white mb-4">TIME'S UP</h2>
          <div className="flex flex-col items-center mb-8">
            <span className="text-slate-400 uppercase tracking-widest text-sm mb-2">Final Score</span>
            <span className="font-arcade text-7xl font-black text-yellow-400 drop-shadow-lg">{score}</span>
          </div>
          <button
            onClick={() => setGameState('PLAYING')}
            className="px-8 py-3 bg-white text-slate-900 font-arcade font-bold rounded-full hover:bg-blue-400 hover:text-white transition-colors"
          >
            PLAY AGAIN
          </button>
        </div>
      )}
    </div>
  );
};

export default App;