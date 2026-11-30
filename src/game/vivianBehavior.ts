import * as THREE from 'three';
import { RectObstacle, VivianState } from './types';

export interface DistractionTarget {
  position: THREE.Vector3;
  active: boolean;
  remainingTime: number;
  kind: 'snack' | 'toy' | 'naruto';
}

export interface VivianBehaviorContext {
  dt: number;
  elapsed: number;
  mischiefLevel: number; // 1..5
  austonPos: THREE.Vector3;
  austonYaw: number;
  austonCarryingStool: boolean;
  stoolPos: THREE.Vector3;
  sinkStandSpot: THREE.Vector3;
  rugCenter: THREE.Vector3;
  obstacles: RectObstacle[];
  distractions: DistractionTarget[];
  onGiggle: () => void;
  onStartSplashing: () => void;
  onSplashPulse: () => void;
  onCallout: (msg: string) => void;
  onStoolMoved: (x: number, z: number, yaw: number) => void;
}

export interface VivianBehaviorOutput {
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  state: VivianState;
  thought: string;
  inAustonSight: boolean;
  climbProgress: number; // 0..1
  sneakFactor: number; // 0..1 for crouched tiptoe pose
}

// Kitchen walkable bounds
const ROOM_MIN_X = -4.95;
const ROOM_MAX_X = 4.95;
const ROOM_MIN_Z = -3.05;
const ROOM_MAX_Z = 3.95;

// Navigation grid for stealth A* pathfinding
const GRID_COLS = 22;
const GRID_ROWS = 16;
const CELL_W = (ROOM_MAX_X - ROOM_MIN_X) / GRID_COLS;
const CELL_H = (ROOM_MAX_Z - ROOM_MIN_Z) / GRID_ROWS;

// Auston's line-of-sight cone parameters
export const AUSTON_LOS_RANGE = 6.6;
export const AUSTON_LOS_HALF_ANGLE = (58 * Math.PI) / 180; // 116-degree FOV

/**
 * 2D segment-vs-AABB intersection test (slab method) to check if furniture
 * (like the kitchen island or fridge) blocks Auston's line of sight to Vivian.
 */
export function segmentIntersectsRect(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  rect: RectObstacle
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (ax < rect.minX || ax > rect.maxX) return false;
  } else {
    let t1 = (rect.minX - ax) / dx;
    let t2 = (rect.maxX - ax) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dz) < 1e-6) {
    if (az < rect.minZ || az > rect.maxZ) return false;
  } else {
    let t1 = (rect.minZ - az) / dz;
    let t2 = (rect.maxZ - az) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return true;
}

/**
 * Checks if a world point (px, pz) is currently visible inside Auston's
 * unobstructed line-of-sight cone.
 */
export function isPointInAustonSight(
  austonPos: THREE.Vector3,
  austonYaw: number,
  px: number,
  pz: number,
  obstacles: RectObstacle[],
  rangeScale = 1.0
): boolean {
  const dx = px - austonPos.x;
  const dz = pz - austonPos.z;
  const distSq = dx * dx + dz * dz;
  const maxRange = AUSTON_LOS_RANGE * rangeScale;
  if (distSq > maxRange * maxRange) return false;
  if (distSq < 0.85 * 0.85) return true; // right next to Auston

  const dist = Math.sqrt(distSq);
  // Auston's forward vector in Three.js (+Z when yaw = 0)
  const fx = Math.sin(austonYaw);
  const fz = Math.cos(austonYaw);
  const dot = (dx * fx + dz * fz) / dist;
  if (dot < Math.cos(AUSTON_LOS_HALF_ANGLE)) return false;

  // Check if any tall obstacle (kitchen island / fridge / chair) blocks sight!
  // Note: the back counter never sits between them inside the room, but island/fridge do!
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.id === 'back_counter') continue;
    if (segmentIntersectsRect(austonPos.x, austonPos.z, px, pz, obs)) {
      return false;
    }
  }
  return true;
}

/**
 * Dedicated movement and stealthy pathfinding AI controller for toddler Vivian.
 *
 * Behavior loop:
 * 1. Interval-based sink attempts: plays/wanders innocently between intervals, then
 *    decides it's time to wash her hands in the kitchen sink!
 * 2. Stealth A* pathfinding: plans routes around the kitchen island and furniture
 *    that actively avoid Auston's line-of-sight cone (preferring blind spots & cover).
 * 3. Line-of-sight reactions: if caught sneaking inside Auston's vision cone, she either
 *    freezes & acts innocent ("Just looking!") or giggles & breaks into a turbo dash!
 * 4. Step-stool teamwork: if Auston hid the step-stool, Vivian sneaks to the stool first,
 *    drags it back to the sink, climbs aboard, and turns on the faucet!
 */
export class VivianBehaviorController {
  public position = new THREE.Vector3(2.9, 0, 1.85);
  public yaw = -2.2;
  public state: VivianState = 'playing_rug';
  public thought = 'Playing with blocks...';
  public inAustonSight = false;
  public climbProgress = 0;
  public sneakFactor = 0;

  private speed = 0;
  private stateTimer = 1.6;
  private sinkIntervalTimer = 2.0; // Countdown until next sink infiltration attempt
  private repathTimer = 0;
  private splashPulseTimer = 0;
  private innocentCooldown = 0;
  private wanderTarget = new THREE.Vector3(2.8, 0, 1.9);
  private path: { x: number; z: number }[] = [];
  private pathIndex = 0;
  private activeDistraction: DistractionTarget | null = null;
  private walkableGrid: Uint8Array = new Uint8Array(GRID_COLS * GRID_ROWS);
  private gridBuilt = false;

  // Reusable scratch buffers for zero-GC A*
  private gScore = new Float32Array(GRID_COLS * GRID_ROWS);
  private fScore = new Float32Array(GRID_COLS * GRID_ROWS);
  private cameFrom = new Int16Array(GRID_COLS * GRID_ROWS);
  private closedSet = new Uint8Array(GRID_COLS * GRID_ROWS);
  private openFlag = new Uint8Array(GRID_COLS * GRID_ROWS);

  public reset(rugCenter: THREE.Vector3): void {
    this.position.set(rugCenter.x - 0.25, 0, rugCenter.z - 0.1);
    this.yaw = -2.1;
    this.state = 'playing_rug';
    this.thought = 'Playing innocently...';
    this.inAustonSight = false;
    this.climbProgress = 0;
    this.sneakFactor = 0;
    this.speed = 0;
    this.stateTimer = 1.7;
    this.sinkIntervalTimer = 1.9;
    this.repathTimer = 0;
    this.splashPulseTimer = 0;
    this.innocentCooldown = 0;
    this.path = [];
    this.pathIndex = 0;
    this.activeDistraction = null;
    this.wanderTarget.copy(this.position);
  }

  public setCarried(): void {
    this.state = 'carried';
    this.thought = 'Wheee! Put me down!';
    this.climbProgress = 0;
    this.sneakFactor = 0;
    this.speed = 0;
    this.path = [];
    this.activeDistraction = null;
  }

  public releaseFromCarry(
    dropX: number,
    dropZ: number,
    onRug: boolean,
    mischiefLevel: number
  ): void {
    this.position.set(dropX, 0, dropZ);
    this.climbProgress = 0;
    this.path = [];
    this.innocentCooldown = 1.5;

    if (onRug) {
      this.state = 'playing_rug';
      this.thought = 'Ooh, pink car!';
      // Brief blissful interval on the play rug before she plots another sink run
      this.sinkIntervalTimer = Math.max(2.1, 4.4 - mischiefLevel * 0.48);
      this.stateTimer = this.sinkIntervalTimer;
      this.wanderTarget.set(dropX, 0, dropZ);
    } else {
      this.state = 'plotting';
      this.thought = 'Hehe... where is the sink?';
      this.sinkIntervalTimer = Math.max(0.85, 1.9 - mischiefLevel * 0.22);
      this.stateTimer = this.sinkIntervalTimer;
    }
  }

  public update(ctx: VivianBehaviorContext): VivianBehaviorOutput {
    if (!this.gridBuilt) {
      this.buildWalkableGrid(ctx.obstacles);
    }

    const { dt, mischiefLevel } = ctx;
    this.innocentCooldown = Math.max(0, this.innocentCooldown - dt);
    this.repathTimer = Math.max(0, this.repathTimer - dt);

    // Evaluate whether Auston currently has unobstructed line of sight to Vivian
    this.inAustonSight = isPointInAustonSight(
      ctx.austonPos,
      ctx.austonYaw,
      this.position.x,
      this.position.z,
      ctx.obstacles
    );

    if (this.state === 'carried') {
      return this.buildOutput();
    }

    // Check for nearby tossed snack or toy distraction (can interrupt sneaking/plotting/sprinting!)
    if (
      this.state !== 'splashing' &&
      this.state !== 'climbing' &&
      this.state !== 'distracted'
    ) {
      const lure = this.findNearestDistraction(ctx.distractions, 3.8);
      if (lure) {
        this.activeDistraction = lure;
        this.state = 'distracted';
        this.thought =
          lure.kind === 'naruto'
            ? 'Whoa!! Ninja clones!!'
            : lure.kind === 'snack'
              ? 'Ooh! Snacky!!'
              : 'Pink car!!';
        this.path = [];
        ctx.onGiggle();
      }
    }

    // Speed scales playfully with mischief level (1..5)
    const sneakSpeed = 1.62 + (mischiefLevel - 1) * 0.16;
    const sprintSpeed = 2.48 + (mischiefLevel - 1) * 0.22;
    const pushSpeed = 1.48 + (mischiefLevel - 1) * 0.13;

    switch (this.state) {
      case 'playing_rug':
      case 'plotting': {
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0, 8, dt);
        this.sinkIntervalTimer -= dt;

        // Gentle playful wandering near current area while waiting for next sink interval
        const distW = Math.hypot(
          this.wanderTarget.x - this.position.x,
          this.wanderTarget.z - this.position.z
        );
        if (distW > 0.22) {
          this.moveTowardDirect(this.wanderTarget.x, this.wanderTarget.z, 1.15, dt, ctx.obstacles);
        } else {
          this.speed = 0;
          // Occasionally pick a cute nearby wander spot on the rug
          if (Math.random() < dt * 0.65) {
            const ang = Math.random() * Math.PI * 2;
            const r = 0.4 + Math.random() * 0.55;
            this.wanderTarget.set(
              THREE.MathUtils.clamp(ctx.rugCenter.x + Math.cos(ang) * r, ROOM_MIN_X + 0.5, ROOM_MAX_X - 0.5),
              0,
              THREE.MathUtils.clamp(ctx.rugCenter.z + Math.sin(ang) * r, ROOM_MIN_Z + 0.5, ROOM_MAX_Z - 0.5)
            );
          }
          // Glance slyly toward the sink!
          const toSinkYaw = Math.atan2(
            ctx.sinkStandSpot.x - this.position.x,
            ctx.sinkStandSpot.z - this.position.z
          );
          this.yaw = dampAngle(this.yaw, toSinkYaw, 3.5, dt);
        }

        // Interval reached -> launch a stealthy sink mission!
        if (this.sinkIntervalTimer <= 0) {
          this.beginSinkAttempt(ctx);
        }
        break;
      }

      case 'distracted': {
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0, 8, dt);
        if (!this.activeDistraction || !this.activeDistraction.active) {
          this.activeDistraction = null;
          this.state = 'plotting';
          this.thought = 'Wait... WASH HANDS!';
          this.sinkIntervalTimer = 0.75;
          break;
        }
        const d = Math.hypot(
          this.activeDistraction.position.x - this.position.x,
          this.activeDistraction.position.z - this.position.z
        );
        if (d > 0.42) {
          this.moveTowardDirect(
            this.activeDistraction.position.x,
            this.activeDistraction.position.z,
            2.15,
            dt,
            ctx.obstacles
          );
        } else {
          this.speed = 0;
          // Happily munching or playing!
          this.yaw += Math.sin(ctx.elapsed * 5) * dt * 0.8;
        }
        break;
      }

      case 'acting_innocent': {
        // Caught in Auston's line of sight! Freeze & act completely innocent
        this.speed = 0;
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0.15, 8, dt);
        // Look right back at Dad with an innocent toddler grin
        const lookDad = Math.atan2(
          ctx.austonPos.x - this.position.x,
          ctx.austonPos.z - this.position.z
        );
        this.yaw = dampAngle(this.yaw, lookDad, 7, dt);

        this.stateTimer -= dt;
        const distToDad = this.position.distanceTo(ctx.austonPos);

        // If Dad gets close or turns away, or freeze timer ends, resume!
        if (distToDad < 1.95) {
          // Dad is closing in! Giggle & bolt!
          this.state = 'sprinting_sink';
          this.thought = 'HEHE! Catch me!!';
          this.repathTimer = 0;
          ctx.onGiggle();
        } else if (!this.inAustonSight || this.stateTimer <= 0) {
          // Dad looked away (or she ran out of patience) -> back to sneaking!
          this.beginSinkAttempt(ctx, true);
        }
        break;
      }

      case 'fetching_stool': {
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0.75, 7, dt);
        if (ctx.austonCarryingStool) {
          // Wait/sneak near the sink instead if Auston is holding the stool
          this.state = 'sneaking_sink';
          this.thought = 'Hey! My stool!';
          this.repathTimer = 0;
          break;
        }

        const stoolDistToSink = ctx.stoolPos.distanceTo(ctx.sinkStandSpot);
        if (stoolDistToSink < 0.72) {
          this.state = 'sneaking_sink';
          this.repathTimer = 0;
          break;
        }

        if (this.repathTimer <= 0) {
          this.computeStealthPath(ctx.stoolPos.x, ctx.stoolPos.z, ctx, true);
          this.repathTimer = 0.45;
        }

        this.followPath(sneakSpeed, dt, ctx.obstacles);

        if (this.position.distanceTo(ctx.stoolPos) < 0.7) {
          this.state = 'pushing_stool';
          this.thought = 'Pushing stool to sink!';
          this.repathTimer = 0;
          ctx.onCallout('Vivian grabbed the step-stool!');
        } else if (this.inAustonSight && this.innocentCooldown <= 0 && this.position.distanceTo(ctx.austonPos) > 2.2) {
          this.triggerInnocentFreeze(ctx);
        }
        break;
      }

      case 'pushing_stool': {
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0.35, 7, dt);
        if (ctx.austonCarryingStool) {
          this.state = 'plotting';
          this.thought = 'Aww, Dad took my stool!';
          this.sinkIntervalTimer = 1.2;
          break;
        }

        if (this.repathTimer <= 0) {
          this.computeStealthPath(ctx.sinkStandSpot.x, ctx.sinkStandSpot.z, ctx, false);
          this.repathTimer = 0.5;
        }

        this.followPath(pushSpeed, dt, ctx.obstacles);

        // Keep the step-stool pushed right in front of Vivian!
        const sx = THREE.MathUtils.clamp(
          this.position.x + Math.sin(this.yaw) * 0.56,
          ROOM_MIN_X + 0.35,
          ROOM_MAX_X - 0.35
        );
        const sz = THREE.MathUtils.clamp(
          this.position.z + Math.cos(this.yaw) * 0.56,
          ROOM_MIN_Z + 0.15,
          ROOM_MAX_Z - 0.35
        );
        ctx.onStoolMoved(sx, sz, this.yaw);

        const stoolDistToSink = Math.hypot(
          sx - ctx.sinkStandSpot.x,
          sz - ctx.sinkStandSpot.z
        );
        if (stoolDistToSink < 0.68) {
          // Snap stool neatly into sink position and start climbing!
          ctx.onStoolMoved(ctx.sinkStandSpot.x, ctx.sinkStandSpot.z - 0.06, Math.PI);
          this.state = 'climbing';
          this.climbProgress = 0;
          this.thought = 'Climbing up!!';
          ctx.onGiggle();
        }
        break;
      }

      case 'sneaking_sink': {
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0.9, 7, dt);

        // Check if stool was moved far away while she was sneaking
        const stoolDistToSink = ctx.stoolPos.distanceTo(ctx.sinkStandSpot);
        if (stoolDistToSink > 0.95 && !ctx.austonCarryingStool) {
          this.state = 'fetching_stool';
          this.thought = 'Need my stool first...';
          this.repathTimer = 0;
          break;
        }

        // Recompute stealthy LOS-avoiding path periodically so she reacts as Auston turns/moves!
        if (this.repathTimer <= 0) {
          this.computeStealthPath(ctx.sinkStandSpot.x, ctx.sinkStandSpot.z, ctx, true);
          this.repathTimer = 0.38;
        }

        this.followPath(sneakSpeed, dt, ctx.obstacles);

        const distSink = Math.hypot(
          this.position.x - ctx.sinkStandSpot.x,
          this.position.z - ctx.sinkStandSpot.z
        );

        // Caught in Auston's line of sight while sneaking!
        if (this.inAustonSight && distSink > 1.05) {
          const distDad = this.position.distanceTo(ctx.austonPos);
          if (distSink < 2.25 || distDad < 2.3 || mischiefLevel >= 4) {
            // Too close to resist — break cover and giggle-sprint for the sink!
            this.state = 'sprinting_sink';
            this.thought = 'SINK!! WASH HANDS!!';
            this.repathTimer = 0;
            ctx.onGiggle();
            ctx.onCallout('Vivian made a break for the sink!');
          } else if (this.innocentCooldown <= 0) {
            this.triggerInnocentFreeze(ctx);
          }
        }

        if (distSink < 0.62) {
          if (stoolDistToSink <= 0.95 && !ctx.austonCarryingStool) {
            this.state = 'climbing';
            this.climbProgress = 0;
            this.thought = 'Up we go!!';
            ctx.onGiggle();
          } else {
            // Reached sink without stool -> wait/plot to grab stool
            this.state = 'fetching_stool';
            this.thought = 'Too tall... need stool!';
          }
        }
        break;
      }

      case 'sprinting_sink': {
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0, 10, dt);

        const stoolDistToSink = ctx.stoolPos.distanceTo(ctx.sinkStandSpot);
        if (stoolDistToSink > 1.0 && !ctx.austonCarryingStool) {
          this.state = 'fetching_stool';
          this.thought = 'Grabbing my stool!';
          this.repathTimer = 0;
          break;
        }

        if (this.repathTimer <= 0) {
          // Even when sprinting, bias slightly away from Auston's direct path!
          this.computeStealthPath(ctx.sinkStandSpot.x, ctx.sinkStandSpot.z, ctx, false);
          this.repathTimer = 0.35;
        }

        this.followPath(sprintSpeed, dt, ctx.obstacles);

        const distSink = Math.hypot(
          this.position.x - ctx.sinkStandSpot.x,
          this.position.z - ctx.sinkStandSpot.z
        );
        if (distSink < 0.62) {
          if (stoolDistToSink <= 1.0 && !ctx.austonCarryingStool) {
            this.state = 'climbing';
            this.climbProgress = 0;
            this.thought = 'Almost there!!';
            ctx.onGiggle();
          } else {
            this.state = 'plotting';
            this.thought = 'Where is my stool?!';
            this.sinkIntervalTimer = 0.8;
          }
        }
        break;
      }

      case 'climbing': {
        this.speed = 0;
        this.sneakFactor = THREE.MathUtils.damp(this.sneakFactor, 0, 10, dt);
        // Move smoothly onto the step-stool center and face the faucet (-Z, yaw = Math.PI)
        this.position.x = THREE.MathUtils.damp(this.position.x, ctx.stoolPos.x, 9, dt);
        this.position.z = THREE.MathUtils.damp(this.position.z, ctx.stoolPos.z, 9, dt);
        this.yaw = dampAngle(this.yaw, Math.PI, 10, dt);

        const climbRate = 0.85 + (mischiefLevel - 1) * 0.14;
        this.climbProgress = Math.min(1, this.climbProgress + dt * climbRate);
        this.position.y = this.climbProgress * 0.44;

        if (this.climbProgress >= 1) {
          this.state = 'splashing';
          this.thought = 'SPLASHY HANDS!!';
          this.splashPulseTimer = 0.25;
          ctx.onStartSplashing();
        }
        break;
      }

      case 'splashing': {
        this.speed = 0;
        this.sneakFactor = 0;
        this.position.x = THREE.MathUtils.damp(this.position.x, ctx.stoolPos.x, 10, dt);
        this.position.z = THREE.MathUtils.damp(this.position.z, ctx.stoolPos.z, 10, dt);
        this.position.y = 0.44;
        this.yaw = dampAngle(this.yaw, Math.PI, 10, dt);

        this.splashPulseTimer -= dt;
        if (this.splashPulseTimer <= 0) {
          this.splashPulseTimer = Math.max(0.55, 1.05 - mischiefLevel * 0.1);
          ctx.onSplashPulse();
        }
        break;
      }
    }

    return this.buildOutput();
  }

  private beginSinkAttempt(ctx: VivianBehaviorContext, silent = false): void {
    const stoolDistToSink = ctx.stoolPos.distanceTo(ctx.sinkStandSpot);
    if (stoolDistToSink > 0.92 && !ctx.austonCarryingStool) {
      this.state = 'fetching_stool';
      this.thought = 'Sneaking to my stool...';
    } else {
      this.state = 'sneaking_sink';
      this.thought = 'Tip-toe to the sink...';
    }
    this.repathTimer = 0;
    if (!silent) {
      ctx.onGiggle();
    }
  }

  private triggerInnocentFreeze(ctx: VivianBehaviorContext): void {
    this.state = 'acting_innocent';
    const lines = [
      'Who, me? Just standing!',
      'Not going to the sink...',
      'Hi Dada! *innocent smile*',
    ];
    this.thought = lines[Math.floor(Math.random() * lines.length)];
    this.stateTimer = 0.72 + Math.random() * 0.35;
    this.innocentCooldown = 2.8;
    ctx.onCallout('Vivian froze & acted innocent!');
  }

  private findNearestDistraction(
    list: DistractionTarget[],
    maxDist: number
  ): DistractionTarget | null {
    let best: DistractionTarget | null = null;
    let bestDist = maxDist;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item.active) continue;
      const d = this.position.distanceTo(item.position);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  private buildWalkableGrid(obstacles: RectObstacle[]): void {
    const pad = 0.32; // Toddler collision margin
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const wx = ROOM_MIN_X + (c + 0.5) * CELL_W;
        const wz = ROOM_MIN_Z + (r + 0.5) * CELL_H;
        let blocked = false;
        for (let i = 0; i < obstacles.length; i++) {
          const o = obstacles[i];
          if (
            wx >= o.minX - pad &&
            wx <= o.maxX + pad &&
            wz >= o.minZ - pad &&
            wz <= o.maxZ + pad
          ) {
            blocked = true;
            break;
          }
        }
        this.walkableGrid[r * GRID_COLS + c] = blocked ? 0 : 1;
      }
    }
    this.gridBuilt = true;
  }

  private worldToCell(x: number, z: number): [number, number] {
    const c = THREE.MathUtils.clamp(
      Math.floor((x - ROOM_MIN_X) / CELL_W),
      0,
      GRID_COLS - 1
    );
    const r = THREE.MathUtils.clamp(
      Math.floor((z - ROOM_MIN_Z) / CELL_H),
      0,
      GRID_ROWS - 1
    );
    return [c, r];
  }

  private cellToWorld(c: number, r: number): { x: number; z: number } {
    return {
      x: ROOM_MIN_X + (c + 0.5) * CELL_W,
      z: ROOM_MIN_Z + (r + 0.5) * CELL_H,
    };
  }

  /**
   * Stealth-aware A* pathfinder!
   * Penalizes grid cells that fall inside Auston's unobstructed line-of-sight cone
   * or too close to Auston, naturally making Vivian flank around the opposite side
   * of the kitchen island and stick to cover!
   */
  private computeStealthPath(
    goalX: number,
    goalZ: number,
    ctx: VivianBehaviorContext,
    strongStealth: boolean
  ): void {
    const total = GRID_COLS * GRID_ROWS;
    const [startC, startR] = this.worldToCell(this.position.x, this.position.z);
    const [goalC, goalR] = this.worldToCell(goalX, goalZ);
    const startIdx = startR * GRID_COLS + startC;
    const goalIdx = goalR * GRID_COLS + goalC;

    this.gScore.fill(1e9);
    this.fScore.fill(1e9);
    this.cameFrom.fill(-1);
    this.closedSet.fill(0);
    this.openFlag.fill(0);

    const openList: number[] = [startIdx];
    this.openFlag[startIdx] = 1;
    this.gScore[startIdx] = 0;
    this.fScore[startIdx] = Math.hypot(goalC - startC, goalR - startR);

    const losPenalty = strongStealth ? 5.8 : 1.6;
    const proxPenalty = strongStealth ? 4.2 : 2.6;

    const dirs: [number, number, number][] = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [-1, 1, 1.414],
      [1, -1, 1.414],
      [-1, -1, 1.414],
    ];

    let bestNode = startIdx;
    let bestGoalDist = Math.hypot(goalC - startC, goalR - startR);
    let iterations = 0;

    while (openList.length > 0 && iterations < 260) {
      iterations++;
      // Pick lowest fScore
      let bestPos = 0;
      let current = openList[0];
      let minF = this.fScore[current];
      for (let i = 1; i < openList.length; i++) {
        const idx = openList[i];
        if (this.fScore[idx] < minF) {
          minF = this.fScore[idx];
          current = idx;
          bestPos = i;
        }
      }

      if (current === goalIdx) {
        bestNode = current;
        break;
      }

      openList[bestPos] = openList[openList.length - 1];
      openList.pop();
      this.openFlag[current] = 0;
      this.closedSet[current] = 1;

      const curC = current % GRID_COLS;
      const curR = Math.floor(current / GRID_COLS);
      const dGoal = Math.hypot(goalC - curC, goalR - curR);
      if (dGoal < bestGoalDist) {
        bestGoalDist = dGoal;
        bestNode = current;
      }

      for (let d = 0; d < dirs.length; d++) {
        const [dc, dr, stepCost] = dirs[d];
        const nc = curC + dc;
        const nr = curR + dr;
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
        const nIdx = nr * GRID_COLS + nc;
        if (this.closedSet[nIdx]) continue;
        if (nIdx !== goalIdx && this.walkableGrid[nIdx] === 0) continue;

        // Avoid diagonal corner-cutting through solid furniture
        if (dc !== 0 && dr !== 0) {
          if (
            this.walkableGrid[curR * GRID_COLS + nc] === 0 ||
            this.walkableGrid[nr * GRID_COLS + curC] === 0
          ) {
            continue;
          }
        }

        const worldPt = this.cellToWorld(nc, nr);
        let stealthCost = 0;

        // Heavy penalty if Auston's line-of-sight cone sees this cell!
        if (
          isPointInAustonSight(
            ctx.austonPos,
            ctx.austonYaw,
            worldPt.x,
            worldPt.z,
            ctx.obstacles,
            1.05
          )
        ) {
          stealthCost += losPenalty;
        }

        // Also avoid walking right into Auston's arms
        const distDad = Math.hypot(
          worldPt.x - ctx.austonPos.x,
          worldPt.z - ctx.austonPos.z
        );
        if (distDad < 2.2) {
          stealthCost += ((2.2 - distDad) / 2.2) * proxPenalty;
        }

        const tentativeG = this.gScore[current] + stepCost + stealthCost;
        if (tentativeG < this.gScore[nIdx]) {
          this.cameFrom[nIdx] = current;
          this.gScore[nIdx] = tentativeG;
          this.fScore[nIdx] = tentativeG + Math.hypot(goalC - nc, goalR - nr);
          if (!this.openFlag[nIdx]) {
            openList.push(nIdx);
            this.openFlag[nIdx] = 1;
          }
        }
      }
    }

    // Reconstruct world-space path
    const reversed: { x: number; z: number }[] = [];
    let trace = bestNode;
    let safety = 0;
    while (trace !== -1 && trace !== startIdx && safety < total) {
      safety++;
      const c = trace % GRID_COLS;
      const r = Math.floor(trace / GRID_COLS);
      reversed.push(this.cellToWorld(c, r));
      trace = this.cameFrom[trace];
    }
    reversed.reverse();
    if (reversed.length > 0) {
      reversed[reversed.length - 1] = { x: goalX, z: goalZ };
    } else {
      reversed.push({ x: goalX, z: goalZ });
    }

    this.path = reversed;
    this.pathIndex = 0;
  }

  private followPath(moveSpeed: number, dt: number, obstacles: RectObstacle[]): void {
    if (this.path.length === 0 || this.pathIndex >= this.path.length) {
      this.speed = 0;
      return;
    }

    let target = this.path[this.pathIndex];
    let dist = Math.hypot(target.x - this.position.x, target.z - this.position.z);
    while (dist < 0.28 && this.pathIndex < this.path.length - 1) {
      this.pathIndex++;
      target = this.path[this.pathIndex];
      dist = Math.hypot(target.x - this.position.x, target.z - this.position.z);
    }

    this.moveTowardDirect(target.x, target.z, moveSpeed, dt, obstacles);
  }

  private moveTowardDirect(
    tx: number,
    tz: number,
    moveSpeed: number,
    dt: number,
    obstacles: RectObstacle[]
  ): void {
    const dx = tx - this.position.x;
    const dz = tz - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.04) {
      this.speed = 0;
      return;
    }

    const step = Math.min(dist, moveSpeed * dt);
    const nx = this.position.x + (dx / dist) * step;
    const nz = this.position.z + (dz / dist) * step;

    const resolved = resolveCircleObstacles(nx, nz, 0.28, obstacles);
    this.position.x = resolved.x;
    this.position.z = resolved.z;
    this.position.y = 0;

    this.speed = moveSpeed;
    const targetYaw = Math.atan2(dx, dz);
    this.yaw = dampAngle(this.yaw, targetYaw, 10, dt);
  }

  private buildOutput(): VivianBehaviorOutput {
    return {
      position: this.position,
      yaw: this.yaw,
      speed: this.speed,
      state: this.state,
      thought: this.thought,
      inAustonSight: this.inAustonSight,
      climbProgress: this.climbProgress,
      sneakFactor: this.sneakFactor,
    };
  }
}

export function resolveCircleObstacles(
  x: number,
  z: number,
  radius: number,
  obstacles: RectObstacle[]
): { x: number; z: number } {
  let rx = THREE.MathUtils.clamp(x, ROOM_MIN_X + radius, ROOM_MAX_X - radius);
  let rz = THREE.MathUtils.clamp(z, ROOM_MIN_Z + radius, ROOM_MAX_Z - radius);

  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const cx = THREE.MathUtils.clamp(rx, o.minX, o.maxX);
    const cz = THREE.MathUtils.clamp(rz, o.minZ, o.maxZ);
    const dx = rx - cx;
    const dz = rz - cz;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        // Inside box — push out to nearest edge
        const dLeft = Math.abs(rx - o.minX);
        const dRight = Math.abs(o.maxX - rx);
        const dTop = Math.abs(rz - o.minZ);
        const dBot = Math.abs(o.maxZ - rz);
        const m = Math.min(dLeft, dRight, dTop, dBot);
        if (m === dLeft) rx = o.minX - radius;
        else if (m === dRight) rx = o.maxX + radius;
        else if (m === dTop) rz = o.minZ - radius;
        else rz = o.maxZ + radius;
      }
    }
  }

  return { x: rx, z: rz };
}

export function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
