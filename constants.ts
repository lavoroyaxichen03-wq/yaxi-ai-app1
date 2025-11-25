import { FruitType } from './types';

export const GRAVITY = 0.25;
export const BLADE_LIFETIME = 250; // ms
export const GAME_DURATION = 60; // seconds

export const FRUIT_CONFIG: Record<FruitType, { color: string; emoji: string; score: number; radius: number }> = {
  [FruitType.APPLE]: { color: '#ef4444', emoji: '🍎', score: 10, radius: 30 },
  [FruitType.BANANA]: { color: '#eab308', emoji: '🍌', score: 15, radius: 30 },
  [FruitType.ORANGE]: { color: '#f97316', emoji: '🍊', score: 10, radius: 28 },
  [FruitType.WATERMELON]: { color: '#22c55e', emoji: '🍉', score: 25, radius: 40 },
  [FruitType.BOMB]: { color: '#71717a', emoji: '💣', score: -50, radius: 35 }, // Bomb
};

export const SPAWN_RATE_INITIAL = 60; // Frames between spawns
export const SPAWN_RATE_MIN = 20;

export const TRAIL_COLOR = '#0ea5e9'; // Sky blue neon
export const TRAIL_WIDTH = 8;
