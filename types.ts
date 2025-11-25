export type Vector2 = {
  x: number;
  y: number;
};

export enum FruitType {
  APPLE = 'APPLE',
  BANANA = 'BANANA',
  ORANGE = 'ORANGE',
  WATERMELON = 'WATERMELON',
  BOMB = 'BOMB'
}

export interface Fruit {
  id: number;
  type: FruitType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  radius: number;
  sliced: boolean;
  color: string;
  emoji: string;
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 0 to 1
  color: string;
  size: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  timestamp: number;
}

export type GameState = 'LOADING' | 'MENU' | 'PLAYING' | 'GAME_OVER' | 'ERROR';