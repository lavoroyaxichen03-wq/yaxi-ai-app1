import React, { useRef, useEffect, useState, useCallback } from 'react';
import { VisionService } from '../services/visionService';
import { Fruit, FruitType, GameState, Particle, TrailPoint } from '../types';
import { GRAVITY, FRUIT_CONFIG, GAME_DURATION, TRAIL_COLOR, TRAIL_WIDTH, BLADE_LIFETIME } from '../constants';

interface GameCanvasProps {
  gameState: GameState;
  setGameState: (state: GameState) => void;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setTimeLeft: React.Dispatch<React.SetStateAction<number>>;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, setGameState, setScore, setTimeLeft }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const requestRef = useRef<number>();
  const scoreRef = useRef(0); // Mutable ref for game loop access without dependency issues
  
  // Game Entities Refs
  const fruitsRef = useRef<Fruit[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const trailRef = useRef<TrailPoint[]>([]);
  const lastSpawnTime = useRef(0);
  const startTime = useRef(0);
  const cursorRef = useRef<{x: number, y: number} | null>(null);

  // Initialize Vision
  useEffect(() => {
    let isMounted = true;

    const initVision = async () => {
      try {
        const vision = VisionService.getInstance();
        await vision.initialize();
        if (isMounted && videoRef.current) {
          await vision.startCamera(videoRef.current);
          if (isMounted) {
            setGameState('MENU');
          }
        }
      } catch (error) {
        console.error("Initialization failed:", error);
        if (isMounted) {
          setGameState('ERROR');
        }
      }
    };

    initVision();

    return () => {
      isMounted = false;
    };
  }, [setGameState]);

  // Audio Context (Simple synthesized sounds)
  const playSliceSound = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {
      // Ignore audio errors
    }
  }, []);

  const playBombSound = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'square';
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      // Ignore
    }
  }, []);

  // Helper to spawn fruits
  const spawnFruit = (canvasWidth: number, canvasHeight: number) => {
    const types = [FruitType.APPLE, FruitType.BANANA, FruitType.ORANGE, FruitType.WATERMELON, FruitType.BOMB];
    // Bomb has lower probability
    const type = Math.random() > 0.85 ? FruitType.BOMB : types[Math.floor(Math.random() * (types.length - 1))];
    
    // Spawn at bottom
    const x = Math.random() * (canvasWidth - 100) + 50;
    const y = canvasHeight + 50;
    
    // Velocity pointing towards center-ish
    const centerX = canvasWidth / 2;
    const vx = (centerX - x) * (Math.random() * 0.01 + 0.005);
    const vy = -(Math.random() * 8 + 12); // High enough jump

    fruitsRef.current.push({
      id: Date.now() + Math.random(),
      type,
      x,
      y,
      vx,
      vy,
      rotation: 0,
      rotationSpeed: (Math.random() - 0.5) * 0.2,
      radius: FRUIT_CONFIG[type].radius,
      sliced: false,
      color: FRUIT_CONFIG[type].color,
      emoji: FRUIT_CONFIG[type].emoji
    });
  };

  const createParticles = (x: number, y: number, color: string) => {
    for (let i = 0; i < 8; i++) {
      particlesRef.current.push({
        id: Math.random(),
        x,
        y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 1.0,
        color,
        size: Math.random() * 5 + 2
      });
    }
  };

  const updatePhysics = (width: number, height: number, deltaTime: number) => {
    // Update Fruits
    fruitsRef.current.forEach(fruit => {
      fruit.x += fruit.vx;
      fruit.y += fruit.vy;
      fruit.vy += GRAVITY;
      fruit.rotation += fruit.rotationSpeed;
    });

    // Remove off-screen fruits
    fruitsRef.current = fruitsRef.current.filter(f => f.y < height + 100);

    // Update Particles
    particlesRef.current.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += GRAVITY * 0.5;
      p.life -= 0.02;
    });
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);

    // Update Trail (Remove old points)
    const now = Date.now();
    trailRef.current = trailRef.current.filter(p => now - p.timestamp < BLADE_LIFETIME);
  };

  const checkCollisions = () => {
    if (trailRef.current.length < 2) return;

    // Get the latest blade segment
    const head = trailRef.current[trailRef.current.length - 1];
    
    // Very simple collision: Check if fruit is close to the latest cursor point
    // A better approach is line-segment vs circle, but point vs circle is okay for high framerate
    
    fruitsRef.current.forEach(fruit => {
      if (fruit.sliced) return;

      const dx = head.x - fruit.x;
      const dy = head.y - fruit.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < fruit.radius) {
        // Slice!
        fruit.sliced = true;
        createParticles(fruit.x, fruit.y, fruit.color);

        if (fruit.type === FruitType.BOMB) {
          playBombSound();
          scoreRef.current = Math.max(0, scoreRef.current + FRUIT_CONFIG[FruitType.BOMB].score);
          setScore(scoreRef.current);
          // Shake effect logic could go here
        } else {
          playSliceSound();
          scoreRef.current += FRUIT_CONFIG[fruit.type].score;
          setScore(scoreRef.current);
        }
      }
    });

    // Remove sliced fruits immediately to clean up
    fruitsRef.current = fruitsRef.current.filter(f => !f.sliced);
  };

  const render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.clearRect(0, 0, width, height);

    // Draw Trail
    if (trailRef.current.length > 1) {
      ctx.beginPath();
      ctx.moveTo(trailRef.current[0].x, trailRef.current[0].y);
      for (let i = 1; i < trailRef.current.length; i++) {
        // Quadratic bezier for smoothness could go here, but lineTo is faster
        ctx.lineTo(trailRef.current[i].x, trailRef.current[i].y);
      }
      ctx.strokeStyle = TRAIL_COLOR;
      ctx.lineWidth = TRAIL_WIDTH;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 15;
      ctx.shadowColor = TRAIL_COLOR;
      ctx.stroke();
      ctx.shadowBlur = 0; // Reset
    }

    // Draw Fruits
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '40px sans-serif';

    fruitsRef.current.forEach(fruit => {
      ctx.save();
      ctx.translate(fruit.x, fruit.y);
      ctx.rotate(fruit.rotation);
      ctx.fillText(fruit.emoji, 0, 0);
      
      // Debug circle
      // ctx.beginPath();
      // ctx.arc(0, 0, fruit.radius, 0, Math.PI * 2);
      // ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      // ctx.stroke();
      
      ctx.restore();
    });

    // Draw Particles
    particlesRef.current.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    });

    // Draw Cursor Helper (Optional, to see where hand is detected)
    if (cursorRef.current) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(cursorRef.current.x, cursorRef.current.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const gameLoop = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Detect Hand only if not loading or error
    if (gameState !== 'LOADING' && gameState !== 'ERROR') {
        const hand = VisionService.getInstance().detectHands();
        if (hand) {
          // Mirror X coordinate because it's a webcam/mirror
          const x = (1 - hand.x) * canvas.width; 
          const y = hand.y * canvas.height;
          
          cursorRef.current = { x, y };
          trailRef.current.push({ x, y, timestamp: Date.now() });
        }
    }

    // Game State Logic
    if (gameState === 'PLAYING') {
      const elapsed = (Date.now() - startTime.current) / 1000;
      const remaining = Math.max(0, GAME_DURATION - elapsed);
      setTimeLeft(Math.floor(remaining));

      if (remaining <= 0) {
        setGameState('GAME_OVER');
      }

      // Spawning
      if (time - lastSpawnTime.current > 1000) { // Simple timer for spawn
         // This logic is a bit crude for spawn rate, let's improve it randomly
      }
      // Random Spawn
      if (Math.random() < 0.03) { // ~2 fruits per second at 60fps
         spawnFruit(canvas.width, canvas.height);
      }

      updatePhysics(canvas.width, canvas.height, 16); // assume ~16ms
      checkCollisions();
    } else if (gameState === 'MENU') {
        // Just float some fruits in background
        if (Math.random() < 0.02) spawnFruit(canvas.width, canvas.height);
        updatePhysics(canvas.width, canvas.height, 16);
    }

    render(ctx, canvas.width, canvas.height);
    requestRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, setGameState, setScore, setTimeLeft]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Start Loop
  useEffect(() => {
    requestRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameLoop]);

  // Reset Game Logic
  useEffect(() => {
    if (gameState === 'PLAYING') {
      fruitsRef.current = [];
      particlesRef.current = [];
      trailRef.current = [];
      scoreRef.current = 0;
      setScore(0);
      startTime.current = Date.now();
    }
  }, [gameState, setScore]);

  return (
    <>
      <video 
        ref={videoRef} 
        className="absolute top-4 right-4 w-32 h-24 object-cover opacity-50 rounded-lg border border-white/20 z-10 scale-x-[-1]" 
        muted 
        playsInline 
      />
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
      />
    </>
  );
};

export default GameCanvas;