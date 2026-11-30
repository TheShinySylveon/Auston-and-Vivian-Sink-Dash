export type GameMode = 'shift' | 'endless';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type CameraPreset = 'kitchen' | 'close' | 'overhead';

export type VivianState =
  | 'plotting'
  | 'sneaking_sink'
  | 'acting_innocent'
  | 'fetching_stool'
  | 'pushing_stool'
  | 'sprinting_sink'
  | 'climbing'
  | 'splashing'
  | 'carried'
  | 'distracted'
  | 'playing_rug';

export type ContextActionKind =
  | 'none'
  | 'scoop_vivian'
  | 'drop_vivian'
  | 'turn_off_faucet'
  | 'move_stool'
  | 'wipe_puddle'
  | 'use_computer'
  | 'leave_computer';

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  timeRemaining: number; // seconds left in shift mode, or elapsed in endless
  elapsed: number;
  floodLevel: number; // 0 to 100
  score: number;
  bestScore: number;
  savesCount: number;
  puddlesWiped: number;
  snacksTossed: number;
  mischiefLevel: number; // 1..5
  vivianState: VivianState;
  vivianThought: string;
  vivianInSight: boolean;
  austonCarrying: boolean;
  austonCarryTimer: number; // 0..1 remaining before wiggle-free
  austonCarryingStool: boolean;
  austonAtComputer: boolean;
  computerTaskProgress: number; // 0..1 progress to next +100 bonus
  computerBonusScore: number;
  computerTasksCompleted: number;
  faucetRunning: boolean;
  snackCooldown: number; // 0 = ready, 0..1 remaining
  dashCooldown: number; // 0 = ready, 0..1 remaining
  narutoMode: boolean;
  narutoCooldown: number; // 0 = ready, 0..1 remaining
  narutoActive: boolean;
  narutoThought: string;
  contextAction: ContextActionKind;
  contextLabel: string;
  calloutText: string;
  calloutId: number;
  puddleCount: number;
  vivianScreenPos: { x: number; y: number; visible: boolean };
  sinkScreenPos: { x: number; y: number; visible: boolean };
  rugScreenPos: { x: number; y: number; visible: boolean };
  computerScreenPos: { x: number; y: number; visible: boolean };
  narutoScreenPos: { x: number; y: number; visible: boolean };
}

export interface RectObstacle {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
