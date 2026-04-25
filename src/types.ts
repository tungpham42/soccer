export interface Vector2D {
  x: number;
  y: number;
}

export type AIState = 'IDLE' | 'CHASE_BALL' | 'RETURN_TO_POSITION';

export interface Player {
  id: string;
  team: 'player' | 'computer';
  position: Vector2D;
  velocity: Vector2D;
  heading: Vector2D; // The direction the player is facing (normalized)
  basePosition: Vector2D; // Tactical position on the field
  speed: number;
  hasBall: boolean;
  isControlled: boolean;
  state: AIState; // Current state in the FSM
}

export interface Ball {
  position: Vector2D;
  velocity: Vector2D;
  ownerId: string | null; // Tracks who currently possesses the ball
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  // Shift and Space are handled as discrete events in React, not continuous states
}