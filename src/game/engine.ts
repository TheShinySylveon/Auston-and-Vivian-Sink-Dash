import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundManager } from './audio';
import {
  AustonRig,
  createAustonModel,
  createNarutoModel,
  createVivianModel,
  NarutoRig,
  VivianRig,
} from './characters';
import { buildKitchenEnvironment, KitchenEnvironment } from './kitchen';
import {
  createAustonFaceTexture,
  createContactShadowTexture,
  createHeadbandPlateTexture,
  createLeopardPrintTexture,
  createNarutoFaceTexture,
  createPuddleTexture,
  createUzumakiSwirlTexture,
  createVivianFaceTexture,
} from './textures';
import {
  CameraPreset,
  ContextActionKind,
  GameMode,
  GamePhase,
  HudSnapshot,
} from './types';
import {
  AUSTON_LOS_HALF_ANGLE,
  AUSTON_LOS_RANGE,
  dampAngle,
  DistractionTarget,
  resolveCircleObstacles,
  VivianBehaviorController,
} from './vivianBehavior';

interface BubbleParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  phase: number;
}

interface SplashParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
}

interface SmokeParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  maxScale: number;
}

interface FloorPuddle {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  radius: number;
}

interface DistractionEntity extends DistractionTarget {
  mesh: THREE.Group;
  vel: THREE.Vector3;
  landed: boolean;
}

// Reusable math scratchpad for zero-GC render loop
const _dummy = new THREE.Object3D();
const _projVec = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();

const SHIFT_DURATION = 90;
const BEST_SCORE_KEY = 'sink_patrol_best_score_v1';

export class SinkPatrolEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onContextLost?: () => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private kitchen: KitchenEnvironment;
  private auston: AustonRig;
  private vivianRig: VivianRig;
  private narutoRig: NarutoRig;
  private narutoCloneRig: NarutoRig;
  private vivianAI = new VivianBehaviorController();
  private sound = new SoundManager();
  private puddleTex: THREE.CanvasTexture;
  private characterTextures: THREE.Texture[] = [];

  // Auston's floor-projected subtle vision cone (visualizes LOS stealth mechanic!)
  private visionConeMesh: THREE.Mesh;
  private visionConeMat: THREE.MeshBasicMaterial;

  // Instanced particles (bubbles, splash droplets & ninja smoke poofs)
  private bubbleMesh: THREE.InstancedMesh;
  private bubbles: BubbleParticle[] = [];
  private splashMesh: THREE.InstancedMesh;
  private splashes: SplashParticle[] = [];
  private smokeMesh: THREE.InstancedMesh;
  private smokes: SmokeParticle[] = [];

  // Dynamic puddles & tossed distractions
  private puddles: FloorPuddle[] = [];
  private distractions: DistractionEntity[] = [];

  // Game state
  private phase: GamePhase = 'title';
  private mode: GameMode = 'shift';
  private cameraPreset: CameraPreset = 'kitchen';
  private elapsed = 0;
  private timeRemaining = SHIFT_DURATION;
  private floodLevel = 0;
  private score = 0;
  private bestScore = 0;
  private savesCount = 0;
  private puddlesWiped = 0;
  private snacksTossed = 0;
  private faucetRunning = false;

  // Auston state
  private austonPos = new THREE.Vector3(-2.1, 0, 1.5);
  private austonYaw = 0.7;
  private austonSpeed = 0;
  private austonCarrying = false;
  private austonCarryTimeLeft = 0;
  private austonCarryingStool = false;
  private austonAtComputer = false;
  private computerTaskProgress = 0;
  private computerBonusScore = 0;
  private computerTasksCompleted = 0;
  private keyClackTimer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private slipTimer = 0;
  private slipDir = new THREE.Vector2(1, 0);
  private snackCooldown = 0;
  private towelSwipeTimer = 0;

  // Input state
  private keys = new Set<string>();
  private moveTarget: THREE.Vector3 | null = null;
  private virtualInput = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private pointerNdc = new THREE.Vector2();

  // Camera shake & callout notifications
  private shakeIntensity = 0;
  private calloutText = '';
  private calloutId = 0;
  private calloutTimer = 0;
  private hudThrottle = 0;
  private bubbleSpawnAccum = 0;
  private splashSpawnAccum = 0;
  private puddleSpawnTimer = 2.5;
  private walkAnimPhase = 0;
  private lastAustonStepCount = 0;
  private vivianWalkPhase = 0;
  private lastVivianStepCount = 0;

  // Naruto ninja ally state
  private narutoMode = true;
  private narutoPos = new THREE.Vector3(0.4, 0, 2.35);
  private narutoYaw = 0.2;
  private narutoSpeed = 0;
  private narutoWalkPhase = 0;
  private narutoState: 'patrol' | 'rushing_vivian' | 'clone_show' | 'rasengan_dry' = 'patrol';
  private narutoTarget = new THREE.Vector3(2.2, 0, -1.6);
  private narutoWaitTimer = 1.2;
  private narutoActionTimer = 0;
  private narutoCooldown = 0;
  private narutoThought = 'Believe it!';
  private narutoCloneActive = false;
  private narutoClonePos = new THREE.Vector3(0, 0, 0);
  private narutoCloneYaw = 0;

  private viewportWidth = 320;
  private viewportHeight = 240;
  private virtualLandscape = false;
  private resizeObserver: ResizeObserver | null = null;
  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextLost?: () => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextLost = onContextLost;

    try {
      const saved = localStorage.getItem(BEST_SCORE_KEY);
      if (saved) this.bestScore = Number(saved) || 0;
    } catch {
      // Ignore storage restrictions
    }

    // 1. Software WebGL probe (renderer string only)
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer configuration
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth || window.innerWidth, 320);
    const height = Math.max(container.clientHeight || window.innerHeight, 240);
    this.viewportWidth = width;
    this.viewportHeight = height;
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Studio RoomEnvironment reflections
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x231d19);
    this.scene.fog = new THREE.Fog(0x231d19, 17, 34);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // 4. Camera (dynamically adjusts vertical FOV across ultra-wide phones & tablets)
    const initialAspect = width / height;
    const initialFov = this.computeOptimalFov(width, height);
    this.camera = new THREE.PerspectiveCamera(initialFov, initialAspect, 0.1, 65);
    this.camera.position.set(0.4, 8.8, 9.8);
    _camLookCurrent.set(0, 0.7, -0.7);
    this.camera.lookAt(_camLookCurrent);

    // 5. Three-Point Sunlit Kitchen Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x8f6b4e, 0.85);
    this.scene.add(hemiLight);

    // Warm morning sun streaming from the kitchen window!
    const sunKey = new THREE.DirectionalLight(0xfff1d6, 2.05);
    sunKey.position.set(3.5, 9.5, 4.5);
    sunKey.castShadow = !this.isSoftwareGl;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.camera.near = 1;
    sunKey.shadow.camera.far = 24;
    sunKey.shadow.camera.left = -7.5;
    sunKey.shadow.camera.right = 7.5;
    sunKey.shadow.camera.top = 7.5;
    sunKey.shadow.camera.bottom = -7.5;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.02;
    this.scene.add(sunKey);

    // Cool rim light from window direction to make chrome faucet & hair pop
    const windowRim = new THREE.DirectionalLight(0xbbe4ff, 0.65);
    windowRim.position.set(-1.5, 4.2, -6.5);
    this.scene.add(windowRim);

    // Warm cozy overhead kitchen island pendant glow
    const pendantLight = new THREE.PointLight(0xffdfb0, 1.35, 11, 1.6);
    pendantLight.position.set(-0.2, 3.3, 0.1);
    this.scene.add(pendantLight);

    // 6. Build Kitchen, Characters & Particles
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const contactShadowTex = createContactShadowTexture();
    const leopardTex = createLeopardPrintTexture(maxAniso);
    const austonFaceTex = createAustonFaceTexture(maxAniso);
    const vivianFaceTex = createVivianFaceTexture(maxAniso);
    const narutoFaceTex = createNarutoFaceTexture(maxAniso);
    const headbandPlateTex = createHeadbandPlateTexture(maxAniso);
    const uzumakiSwirlTex = createUzumakiSwirlTexture(maxAniso);
    this.puddleTex = createPuddleTexture();
    this.characterTextures.push(
      contactShadowTex,
      leopardTex,
      austonFaceTex,
      vivianFaceTex,
      narutoFaceTex,
      headbandPlateTex,
      uzumakiSwirlTex
    );

    this.kitchen = buildKitchenEnvironment(maxAniso, contactShadowTex);
    this.scene.add(this.kitchen.group);

    this.auston = createAustonModel(contactShadowTex, austonFaceTex);
    this.auston.root.position.copy(this.austonPos);
    this.scene.add(this.auston.root);

    // Auston's subtle floor vision cone (illustrates line-of-sight stealth!)
    const coneGeo = new THREE.CircleGeometry(
      AUSTON_LOS_RANGE,
      24,
      Math.PI / 2 - AUSTON_LOS_HALF_ANGLE,
      AUSTON_LOS_HALF_ANGLE * 2
    );
    coneGeo.rotateX(Math.PI / 2); // lay flat on floor facing +Z
    this.visionConeMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.visionConeMesh = new THREE.Mesh(coneGeo, this.visionConeMat);
    this.visionConeMesh.position.y = 0.028;
    this.auston.root.add(this.visionConeMesh);

    this.vivianRig = createVivianModel(leopardTex, contactShadowTex, vivianFaceTex);
    this.vivianAI.reset(this.kitchen.rugCenter);
    this.vivianRig.root.position.copy(this.vivianAI.position);
    this.scene.add(this.vivianRig.root);

    // Naruto Uzumaki + Shadow Clone rig!
    this.narutoRig = createNarutoModel(
      contactShadowTex,
      narutoFaceTex,
      headbandPlateTex,
      uzumakiSwirlTex
    );
    this.narutoRig.root.position.copy(this.narutoPos);
    this.scene.add(this.narutoRig.root);

    this.narutoCloneRig = createNarutoModel(
      contactShadowTex,
      narutoFaceTex,
      headbandPlateTex,
      uzumakiSwirlTex
    );
    this.narutoCloneRig.root.visible = false;
    this.scene.add(this.narutoCloneRig.root);

    // 7. Instanced Soap Bubbles (75 iridescent bubbles)
    const bubbleGeo = new THREE.SphereGeometry(0.11, 12, 10);
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff7ff,
      roughness: 0.08,
      metalness: 0.05,
      iridescence: 1.0,
      iridescenceIOR: 1.3,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.bubbleMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, 75);
    this.bubbleMesh.frustumCulled = false;
    for (let i = 0; i < 75; i++) {
      this.bubbles.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        age: 0,
        life: 1,
        scale: 0.001,
        phase: Math.random() * Math.PI * 2,
      });
      _dummy.position.set(0, -10, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.bubbleMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.bubbleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.bubbleMesh);

    // 8. Instanced Splash Water Droplets (60 sparkling droplets)
    const dropGeo = new THREE.SphereGeometry(0.042, 8, 6);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x7ce2ff,
      roughness: 0.1,
      metalness: 0.1,
      emissive: 0x165b7d,
      emissiveIntensity: 0.3,
    });
    this.splashMesh = new THREE.InstancedMesh(dropGeo, dropMat, 60);
    this.splashMesh.frustumCulled = false;
    for (let i = 0; i < 60; i++) {
      this.splashes.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.5,
      });
      _dummy.position.set(0, -10, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.splashMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.splashMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.splashMesh);

    // 8b. Instanced Ninja Smoke Poof Cloud (36 billowy white puff spheres)
    const smokeGeo = new THREE.SphereGeometry(0.24, 10, 8);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xf7f8fc,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, 36);
    this.smokeMesh.frustumCulled = false;
    for (let i = 0; i < 36; i++) {
      this.smokes.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.65,
        maxScale: 1,
      });
      _dummy.position.set(0, -10, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.smokeMesh);

    // Pre-compile shaders on GPU for zero hitch on first frame
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 9. Event listeners
    this.boundResize = this.handleResize.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.onContextLost?.();
    };
    this.boundContextRestored = () => {
      this.clock.getDelta();
    };

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('orientationchange', this.boundResize);
    screen.orientation?.addEventListener?.('change', this.boundResize);
    window.visualViewport?.addEventListener('resize', this.boundResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.boundPointerDown);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.emitHud();
    this.clock.start();
    this.tick();
  }

  public startGame(mode: GameMode, narutoMode?: boolean): void {
    if (narutoMode !== undefined) {
      this.narutoMode = narutoMode;
    }
    this.sound.unlock();
    this.sound.setMusicMood('calm');
    this.sound.startMusic();
    this.mode = mode;
    this.phase = 'playing';
    this.elapsed = 0;
    this.timeRemaining = SHIFT_DURATION;
    this.floodLevel = 0;
    this.score = 0;
    this.savesCount = 0;
    this.puddlesWiped = 0;
    this.snacksTossed = 0;
    this.faucetRunning = false;
    this.sound.setWaterRunning(false);
    this.walkAnimPhase = 0;
    this.lastAustonStepCount = 0;
    this.vivianWalkPhase = 0;
    this.lastVivianStepCount = 0;

    // Reset Auston
    this.austonPos.set(-2.0, 0, 1.45);
    this.austonYaw = 0.72;
    this.austonCarrying = false;
    this.austonCarryTimeLeft = 0;
    this.austonCarryingStool = false;
    this.austonAtComputer = false;
    this.computerTaskProgress = 0;
    this.computerBonusScore = 0;
    this.computerTasksCompleted = 0;
    this.keyClackTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.slipTimer = 0;
    this.snackCooldown = 0;
    this.moveTarget = null;

    // Reset Step-Stool & Vivian
    this.kitchen.stoolGroup.position.set(1.55, 0, -2.05);
    this.kitchen.stoolGroup.rotation.set(0, 0.2, 0);
    this.vivianAI.reset(this.kitchen.rugCenter);

    // Reset Naruto ninja ally based on Naruto Mode toggle
    this.narutoPos.set(0.35, 0, 2.55);
    this.narutoYaw = Math.PI;
    this.narutoSpeed = 0;
    this.narutoWalkPhase = 0;
    this.narutoState = 'patrol';
    this.narutoTarget.set(-2.4, 0, -1.5);
    this.narutoWaitTimer = 0.8;
    this.narutoActionTimer = 0;
    this.narutoCooldown = 0;
    this.narutoThought = 'Believe it!';
    this.narutoCloneActive = false;
    this.narutoCloneRig.root.visible = false;
    this.narutoRig.root.visible = this.narutoMode;
    this.narutoRig.root.position.copy(this.narutoPos);
    this.narutoRig.root.rotation.y = this.narutoYaw;

    if (this.narutoMode) {
      this.spawnSmokeBurst(this.narutoPos.x, 0.9, this.narutoPos.z, 12);
      this.sound.playNinjaPoof();
    }

    // Clear puddles & distractions
    this.clearPuddles();
    this.clearDistractions();
    this.puddleSpawnTimer = 2.4;

    this.triggerCallout(
      this.narutoMode
        ? 'Keep Vivian away from the sink—Naruto has your back!'
        : 'Keep Vivian away from the sink!'
    );
    this.emitHud();
  }

  public setNarutoMode(enabled: boolean): void {
    if (this.narutoMode === enabled) return;
    this.narutoMode = enabled;
    this.narutoRig.root.visible = enabled;
    if (!enabled) {
      this.narutoCloneActive = false;
      this.narutoCloneRig.root.visible = false;
      this.narutoState = 'patrol';
      this.narutoCooldown = 0;
    }
    if (this.phase === 'title') {
      this.narutoRig.root.position.set(0.35, 0, 2.25);
      this.spawnSmokeBurst(0.35, 0.9, 2.25, 12);
    }
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.sound.setWaterRunning(false);
      this.sound.stopMusic();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.sound.setWaterRunning(this.faucetRunning);
      this.sound.startMusic();
      this.clock.getDelta();
      this.emitHud();
    }
  }

  public pauseIfPlaying(): void {
    if (this.phase === 'playing') {
      this.togglePause();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.faucetRunning = false;
    this.sound.setWaterRunning(false);
    this.sound.stopMusic();
    this.emitHud();
  }

  public setMuted(muted: boolean): void {
    this.sound.unlock();
    this.sound.setMuted(muted);
  }

  public setMusicEnabled(enabled: boolean): void {
    this.sound.unlock();
    this.sound.setMusicEnabled(enabled);
  }

  public setVirtualLandscape(enabled: boolean): void {
    this.virtualLandscape = enabled;
    // Wait a frame so rotated container CSS dimensions are applied before resizing
    requestAnimationFrame(() => this.handleResize());
  }

  public cycleCameraPreset(): CameraPreset {
    const order: CameraPreset[] = ['kitchen', 'close', 'overhead'];
    const nextIdx = (order.indexOf(this.cameraPreset) + 1) % order.length;
    this.cameraPreset = order[nextIdx];
    return this.cameraPreset;
  }

  public setVirtualInput(x: number, y: number): void {
    this.virtualInput.set(x, y);
    if (Math.hypot(x, y) > 0.1) {
      this.moveTarget = null;
    }
  }

  /**
   * Primary context-sensitive Dad Action (Space / E / HUD Button):
   * - If carrying Vivian: set her down (big bonus on the Play Rug!)
   * - If carrying the step-stool: drop it down far from the sink!
   * - If near Vivian: scoop her up!
   * - If near running faucet: shut off water!
   * - If near a puddle: quick-towel wipe!
   * - If near step-stool: pick it up to hide it from Vivian!
   */
  public performPrimaryAction(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();

    // 0. Stand up if seated at the computer
    if (this.austonAtComputer) {
      this.standUpFromComputer();
      this.emitHud();
      return;
    }

    // 1. Put Vivian down
    if (this.austonCarrying) {
      const dropX = this.austonPos.x + Math.sin(this.austonYaw) * 0.65;
      const dropZ = this.austonPos.z + Math.cos(this.austonYaw) * 0.65;
      const resolved = resolveCircleObstacles(dropX, dropZ, 0.3, this.kitchen.obstacles);
      const distRug = Math.hypot(
        resolved.x - this.kitchen.rugCenter.x,
        resolved.z - this.kitchen.rugCenter.z
      );
      const onRug = distRug < 1.55;

      this.austonCarrying = false;
      this.austonCarryTimeLeft = 0;
      this.vivianAI.releaseFromCarry(
        resolved.x,
        resolved.z,
        onRug,
        this.getMischiefLevel()
      );

      if (onRug) {
        this.score += 150;
        this.savesCount++;
        this.sound.playDropSuccess();
        this.triggerCallout('Safe on the Play Rug! +150 Dad Points');
      } else {
        this.score += 25;
        this.sound.playScoop();
        this.triggerCallout('Careful! Bring her to the Play Rug for calm time!');
      }
      this.emitHud();
      return;
    }

    // 2. Drop carried step-stool
    if (this.austonCarryingStool) {
      const dropX = this.austonPos.x + Math.sin(this.austonYaw) * 0.72;
      const dropZ = this.austonPos.z + Math.cos(this.austonYaw) * 0.72;
      const resolved = resolveCircleObstacles(dropX, dropZ, 0.38, this.kitchen.obstacles);
      this.kitchen.stoolGroup.position.set(resolved.x, 0, resolved.z);
      this.kitchen.stoolGroup.rotation.set(0, this.austonYaw, 0);
      this.austonCarryingStool = false;
      this.sound.playScoop();
      const distSink = this.kitchen.stoolGroup.position.distanceTo(this.kitchen.sinkStandSpot);
      if (distSink > 2.4) {
        this.score += 40;
        this.triggerCallout('Step-stool relocated! That buys time! +40');
      } else {
        this.triggerCallout('Put the step-stool down.');
      }
      this.emitHud();
      return;
    }

    // 3. Context priority check
    const ctx = this.computeContextAction();

    if (ctx.kind === 'scoop_vivian') {
      const wasSplashing =
        this.vivianAI.state === 'splashing' || this.vivianAI.state === 'climbing';
      this.austonCarrying = true;
      this.austonCarryTimeLeft = 4.8;
      this.vivianAI.setCarried();
      this.sound.playScoop();
      this.sound.playGiggle('carried');
      if (wasSplashing) {
        this.score += 80;
        this.triggerCallout('Scooped off the sink! Shut off the faucet & head to the rug!');
      } else {
        this.score += 35;
        this.triggerCallout('Gotcha, Vivian! Carry her to the Play Rug!');
      }
      this.emitHud();
      return;
    }

    if (ctx.kind === 'turn_off_faucet') {
      this.faucetRunning = false;
      this.sound.playFaucetToggle(false);
      this.sound.setWaterRunning(false);
      this.score += 65;
      this.triggerCallout('Faucet shut off! Nice save, Dad! +65');
      this.emitHud();
      return;
    }

    if (ctx.kind === 'wipe_puddle') {
      const nearestIdx = this.findNearestPuddleIndex(1.45);
      if (nearestIdx !== -1) {
        const p = this.puddles[nearestIdx];
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.puddles.splice(nearestIdx, 1);
        this.floodLevel = Math.max(0, this.floodLevel - 4.5);
        this.score += 50;
        this.puddlesWiped++;
        this.towelSwipeTimer = 0.35;
        this.sound.playWipe();
        this.triggerCallout('Puddle wiped dry! +50');
        this.emitHud();
      }
      return;
    }

    if (ctx.kind === 'move_stool') {
      if (this.vivianAI.state !== 'climbing' && this.vivianAI.state !== 'splashing') {
        this.austonCarryingStool = true;
        this.sound.playScoop();
        this.triggerCallout('Move the step-stool far away from the sink!');
        this.emitHud();
      }
      return;
    }

    if (ctx.kind === 'use_computer') {
      this.austonAtComputer = true;
      this.moveTarget = null;
      this.keyClackTimer = 0.12;
      this.sound.playKeyClack();
      this.triggerCallout('Sweet, computer time! Watch out behind you...');
      this.emitHud();
    }
  }

  private standUpFromComputer(): void {
    if (!this.austonAtComputer) return;
    this.austonAtComputer = false;
    // Step slightly clear of the desk chair toward the kitchen
    this.austonPos.x = Math.max(this.austonPos.x, this.kitchen.computerSeatSpot.x + 0.35);
    this.sound.playAustonFootstep(false, false);
  }

  /**
   * Toss a snack cracker / apple slice or mini pink toy car to distract Vivian!
   */
  public tossDistraction(): void {
    if (this.phase !== 'playing' || this.snackCooldown > 0) return;
    this.sound.unlock();
    if (this.austonAtComputer) this.standUpFromComputer();

    this.snackCooldown = 5.5;
    this.snacksTossed++;
    this.sound.playSnackToss();

    const kind: 'snack' | 'toy' = this.snacksTossed % 3 === 0 ? 'toy' : 'snack';
    const mesh = this.createDistractionMesh(kind);
    const startPos = new THREE.Vector3(
      this.austonPos.x + Math.sin(this.austonYaw) * 0.4,
      1.15,
      this.austonPos.z + Math.cos(this.austonYaw) * 0.4
    );
    mesh.position.copy(startPos);
    this.scene.add(mesh);

    const vel = new THREE.Vector3(
      Math.sin(this.austonYaw) * 4.2,
      3.1,
      Math.cos(this.austonYaw) * 4.2
    );

    this.distractions.push({
      mesh,
      position: startPos.clone(),
      vel,
      active: true,
      landed: false,
      remainingTime: 6.2,
      kind,
    });

    this.triggerCallout(
      kind === 'snack' ? 'Tossed an apple snack distraction!' : 'Rolled a pink toy car!'
    );
    this.emitHud();
  }

  /**
   * Burst of Dad-speed to intercept Vivian before she reaches the faucet!
   */
  public triggerDash(): void {
    if (this.phase !== 'playing' || this.dashCooldown > 0 || this.slipTimer > 0) return;
    this.sound.unlock();
    if (this.austonAtComputer) this.standUpFromComputer();
    this.dashTimer = 0.28;
    this.dashCooldown = 2.6;
    this.sound.playDash();
    this.emitHud();
  }

  /**
   * Call Naruto for Shadow Clone Jutsu backup!
   * Naruto-runs to Vivian at ninja speed, vaporizes nearby puddles with Rasengan,
   * and summons a Shadow Clone to entertain Vivian!
   */
  public triggerNarutoAssist(): void {
    if (!this.narutoMode || this.phase !== 'playing' || this.narutoCooldown > 0) return;
    this.sound.unlock();

    this.narutoCooldown = 11.0;
    this.narutoState = 'rushing_vivian';
    this.narutoActionTimer = 1.8;
    this.narutoThought = 'Shadow Clone Jutsu!!';
    this.sound.playNarutoDash();
    this.spawnSmokeBurst(this.narutoPos.x, 0.85, this.narutoPos.z, 10);
    this.triggerCallout('Naruto: "Believe it!! Shadow Clone Babysitting!"');
    this.emitHud();
  }

  private getMischiefLevel(): number {
    return Math.min(5, 1 + Math.floor(this.elapsed / 22));
  }

  private triggerCallout(msg: string): void {
    this.calloutText = msg;
    this.calloutId++;
    this.calloutTimer = 3.0;
  }

  private computeOptimalFov(width: number, height: number): number {
    const aspect = width / Math.max(height, 1);
    const isCompactLandscape = height <= 520 && aspect >= 1.15;

    if (aspect < 1.35) {
      // Preserve generous horizontal coverage on narrow/square screens
      const targetHalfHorizontal = THREE.MathUtils.degToRad(34);
      const neededVFov = THREE.MathUtils.radToDeg(
        2 * Math.atan(Math.tan(targetHalfHorizontal) / Math.max(aspect, 0.55))
      );
      return THREE.MathUtils.clamp(neededVFov, 44, 62);
    }

    // Ultra-wide phone screens (19.5:9 / 20:9) need extra vertical FOV so the
    // sink back wall and foreground rug/desk never get clipped top & bottom
    const wideBonus = aspect > 1.7 ? Math.min(8, (aspect - 1.7) * 14) : 0;
    const compactBonus = isCompactLandscape ? 3.5 : 0;
    return THREE.MathUtils.clamp(42 + wideBonus + compactBonus, 42, 53);
  }

  private handleResize(): void {
    if (this.disposed) return;
    // clientWidth/clientHeight return true un-rotated layout dimensions even in CSS virtual landscape
    const width = Math.max(Math.round(this.container.clientWidth || window.innerWidth), 320);
    const height = Math.max(Math.round(this.container.clientHeight || window.innerHeight), 240);
    this.viewportWidth = width;
    this.viewportHeight = height;

    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = this.computeOptimalFov(width, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
    ) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (this.phase !== 'playing' && code !== 'Escape' && code !== 'KeyP') return;

    if (code === 'Space' || code === 'KeyE') {
      this.performPrimaryAction();
    } else if (code === 'KeyQ') {
      this.tossDistraction();
    } else if (code === 'KeyR') {
      this.triggerNarutoAssist();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyF') {
      this.triggerDash();
    } else if (code === 'KeyC') {
      this.cycleCameraPreset();
    } else if (code === 'Escape' || code === 'KeyP') {
      this.togglePause();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.phase !== 'playing' || e.button !== 0) return;
    this.sound.unlock();

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (this.virtualLandscape) {
      // Canvas is rotated 90deg clockwise: screen +Y is local +X, screen -X is local +Y
      const u = (e.clientY - rect.top) / Math.max(rect.height, 1);
      const v = (rect.right - e.clientX) / Math.max(rect.width, 1);
      this.pointerNdc.x = u * 2 - 1;
      this.pointerNdc.y = -(v * 2 - 1);
    } else {
      this.pointerNdc.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
      // If user clicked close to Vivian/sink while already adjacent, trigger action!
      const clickDistViv = Math.hypot(
        hit.x - this.vivianAI.position.x,
        hit.z - this.vivianAI.position.z
      );
      const dadDistViv = this.austonPos.distanceTo(this.vivianAI.position);
      if (clickDistViv < 0.9 && dadDistViv < 1.55 && !this.austonCarrying) {
        this.performPrimaryAction();
        return;
      }
      // If user clicked directly on the computer desk while nearby, sit down!
      const clickDistDesk = Math.hypot(
        hit.x - this.kitchen.computerDeskPos.x,
        hit.z - this.kitchen.computerDeskPos.z
      );
      const dadDistSeat = this.austonPos.distanceTo(this.kitchen.computerSeatSpot);
      if (
        clickDistDesk < 1.35 &&
        dadDistSeat < 1.65 &&
        !this.austonCarrying &&
        !this.austonCarryingStool &&
        !this.austonAtComputer
      ) {
        this.performPrimaryAction();
        return;
      }

      // If user clicked directly on Naruto (when Naruto Mode is active), call Shadow Clone Jutsu!
      if (this.narutoMode) {
        const clickDistNaruto = Math.hypot(
          hit.x - this.narutoPos.x,
          hit.z - this.narutoPos.z
        );
        if (clickDistNaruto < 0.95 && this.narutoCooldown <= 0) {
          this.triggerNarutoAssist();
          return;
        }
      }

      if (this.austonAtComputer) {
        this.standUpFromComputer();
      }
      this.moveTarget = new THREE.Vector3(
        THREE.MathUtils.clamp(hit.x, -4.6, 4.6),
        0,
        THREE.MathUtils.clamp(hit.z, -2.9, 3.7)
      );
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.08); // Cap delta on tab switch or slow software frame

    this.updateScene(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateScene(dt: number): void {
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
      if (this.calloutTimer === 0) this.calloutText = '';
    }

    if (this.phase === 'title') {
      // Gentle showcase orbit & cute idle animation on title screen!
      const t = this.clock.elapsedTime;
      this.auston.root.position.set(-1.7, 0, 1.35);
      this.auston.root.rotation.y = 0.85 + Math.sin(t * 0.7) * 0.25;
      this.animateAustonRig(0, t, false, dt);

      this.vivianRig.root.position.set(2.4, 0, 1.45);
      this.vivianRig.root.rotation.y = -2.2 + Math.sin(t * 1.4) * 0.45;
      this.animateVivianRig(0.4, t, 'plotting', 0, dt);

      // Naruto hero cameo right in the kitchen when Naruto Mode is enabled!
      this.narutoRig.root.visible = this.narutoMode;
      this.narutoCloneRig.root.visible = false;
      if (this.narutoMode) {
        this.narutoRig.root.position.set(0.35, 0, 2.25);
        this.narutoRig.root.rotation.y = Math.sin(t * 0.9) * 0.35;
        this.animateNarutoRig(this.narutoRig, 0, t, true, false, dt);
      }

      const isCompact = this.viewportHeight <= 520;
      _camTargetPos.set(
        Math.sin(t * 0.22) * (isCompact ? 1.6 : 2.2),
        isCompact ? 8.2 : 6.8,
        isCompact ? 10.6 : 9.2
      );
      _camLookTarget.set(0, isCompact ? 0.65 : 0.85, -0.65);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-3 * dt));
      _camLookCurrent.lerp(_camLookTarget, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(_camLookCurrent);
      this.updateParticles(dt);
      return;
    }

    if (this.phase !== 'playing') {
      this.updateParticles(dt);
      return;
    }

    // Active Gameplay Update!
    this.elapsed += dt;
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.snackCooldown = Math.max(0, this.snackCooldown - dt);
    this.slipTimer = Math.max(0, this.slipTimer - dt);
    this.towelSwipeTimer = Math.max(0, this.towelSwipeTimer - dt);
    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 8, dt);

    // Timer & Victory check
    if (this.mode === 'shift') {
      this.timeRemaining = Math.max(0, SHIFT_DURATION - this.elapsed);
      if (this.timeRemaining <= 0) {
        this.finishRound(true);
        return;
      }
    } else {
      this.timeRemaining = this.elapsed;
      // Award steady survival points in endless mode
      this.score += dt * 12;
    }

    // 1. Auston Player Movement & Controls
    this.updateAustonMovement(dt);

    // 2. Carried Vivian wiggle-free timer
    if (this.austonCarrying) {
      this.austonCarryTimeLeft -= dt;
      if (this.austonCarryTimeLeft <= 0) {
        this.austonCarrying = false;
        const drop = resolveCircleObstacles(
          this.austonPos.x + Math.sin(this.austonYaw) * 0.65,
          this.austonPos.z + Math.cos(this.austonYaw) * 0.65,
          0.3,
          this.kitchen.obstacles
        );
        this.vivianAI.releaseFromCarry(
          drop.x,
          drop.z,
          false,
          this.getMischiefLevel()
        );
        this.sound.playGiggle('caught');
        this.triggerCallout('Vivian wiggled free! Hehehe!');
      }
    }

    // 3. Update Distractions
    this.updateDistractions(dt);

    // 4. Update Vivian Stealth & Pathfinding Behavior!
    const vivOut = this.vivianAI.update({
      dt,
      elapsed: this.elapsed,
      mischiefLevel: this.getMischiefLevel(),
      austonPos: this.austonPos,
      austonYaw: this.austonYaw,
      austonCarryingStool: this.austonCarryingStool,
      stoolPos: this.kitchen.stoolGroup.position,
      sinkStandSpot: this.kitchen.sinkStandSpot,
      rugCenter: this.kitchen.rugCenter,
      obstacles: this.kitchen.obstacles,
      distractions: this.distractions,
      onGiggle: () =>
        this.sound.playGiggle(
          this.vivianAI.state === 'sprinting_sink' ? 'caught' : 'mischief'
        ),
      onStartSplashing: () => {
        if (!this.faucetRunning) {
          this.faucetRunning = true;
          this.sound.playFaucetToggle(true);
          this.sound.setWaterRunning(true);
          this.sound.playSplash(1.1);
          this.sound.playGiggle('splash');
          this.shakeIntensity = 0.14;
        }
        this.triggerCallout('OH NO! Vivian turned on the kitchen sink!!');
      },
      onSplashPulse: () => {
        this.sound.playSplash(1.0);
        if (Math.random() < 0.45) {
          this.sound.playGiggle('splash');
        } else {
          this.sound.playBubblePop();
        }
        this.spawnSplashBurst(12);
        this.spawnBubbleBurst(5);
      },
      onCallout: (msg) => this.triggerCallout(msg),
      onStoolMoved: (x, z, yaw) => {
        this.kitchen.stoolGroup.position.set(x, 0, z);
        this.kitchen.stoolGroup.rotation.y = yaw;
      },
    });

    // Update adaptive background music mood based on kitchen chaos!
    if (
      this.faucetRunning ||
      vivOut.state === 'splashing' ||
      vivOut.state === 'sprinting_sink' ||
      vivOut.state === 'climbing'
    ) {
      this.sound.setMusicMood('chase');
    } else if (
      vivOut.state === 'sneaking_sink' ||
      vivOut.state === 'fetching_stool' ||
      vivOut.state === 'pushing_stool' ||
      vivOut.state === 'acting_innocent'
    ) {
      this.sound.setMusicMood('sneak');
    } else {
      this.sound.setMusicMood('calm');
    }

    // Sync Vivian's 3D rig transform
    if (this.austonCarrying) {
      const worldCarry = new THREE.Vector3();
      this.auston.carryAnchor.getWorldPosition(worldCarry);
      this.vivianRig.root.position.set(worldCarry.x, worldCarry.y - 0.35, worldCarry.z);
      this.vivianRig.root.rotation.y = this.austonYaw + Math.PI * 0.25;
      this.vivianRig.shadowMesh.visible = false;
    } else {
      this.vivianRig.root.position.copy(vivOut.position);
      this.vivianRig.root.rotation.y = vivOut.yaw;
      this.vivianRig.shadowMesh.visible = vivOut.position.y < 0.15;
    }

    // Sync Step-Stool if Auston is carrying it
    if (this.austonCarryingStool) {
      this.kitchen.stoolGroup.position.set(
        this.austonPos.x + Math.sin(this.austonYaw) * 0.62,
        0.72,
        this.austonPos.z + Math.cos(this.austonYaw) * 0.62
      );
      this.kitchen.stoolGroup.rotation.y = this.austonYaw;
    }

    // 5. Faucet Water, Bubbles, Puddles & Flood Meter!
    this.updateSinkAndFlood(dt, vivOut.state === 'splashing');

    // 6. Animate Auston & Vivian Rigs + Vision Cone feedback
    this.animateAustonRig(this.austonSpeed, this.elapsed, this.faucetRunning, dt);
    this.animateVivianRig(
      vivOut.speed,
      this.elapsed,
      vivOut.state,
      vivOut.sneakFactor,
      dt
    );

    // Subtle visual tint on Auston's vision cone when Vivian is spotted!
    this.visionConeMat.color.setHex(vivOut.inAustonSight ? 0x38bdf8 : 0xfde68a);
    this.visionConeMat.opacity = THREE.MathUtils.damp(
      this.visionConeMat.opacity,
      vivOut.inAustonSight ? 0.15 : 0.075,
      8,
      dt
    );

    // Highlight Play Rug ring when carrying Vivian, Sink ring when faucet runs,
    // and Computer ring when Auston is typing or Vivian is calm!
    const rugRingMat = this.kitchen.rugHighlightRing.material as THREE.MeshBasicMaterial;
    rugRingMat.opacity = this.austonCarrying
      ? 0.55 + Math.sin(this.elapsed * 6) * 0.18
      : 0.18;
    const sinkRingMat = this.kitchen.sinkDangerRing.material as THREE.MeshBasicMaterial;
    sinkRingMat.color.setHex(this.faucetRunning ? 0xef4444 : 0x38bdf8);
    sinkRingMat.opacity = this.faucetRunning
      ? 0.58 + Math.sin(this.elapsed * 9) * 0.22
      : 0.22;
    const compRingMat = this.kitchen.computerHighlightRing.material as THREE.MeshBasicMaterial;
    compRingMat.color.setHex(this.austonAtComputer ? 0x38bdf8 : 0x818cf8);
    compRingMat.opacity = this.austonAtComputer
      ? 0.55 + Math.sin(this.elapsed * 7) * 0.16
      : !this.faucetRunning && !this.austonCarrying
        ? 0.34 + Math.sin(this.elapsed * 3.5) * 0.1
        : 0.16;

    // 6b. Update Naruto Uzumaki when Naruto Mode is enabled
    if (this.narutoMode) {
      this.updateNaruto(dt);
    } else {
      this.narutoRig.root.visible = false;
      this.narutoCloneRig.root.visible = false;
    }

    // 7. Particles & Smooth Camera Follow
    this.updateParticles(dt);
    this.updateCamera(dt);

    // 8. Throttled HUD updates (~20Hz so React never slows down Three.js!)
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.05) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private updateAustonMovement(dt: number): void {
    let moveX = this.virtualInput.x;
    let moveZ = this.virtualInput.y;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

    // Seated at the computer! Any directional input smoothly stands Auston up
    if (this.austonAtComputer) {
      if (Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05) {
        this.standUpFromComputer();
      } else {
        this.austonPos.x = THREE.MathUtils.damp(
          this.austonPos.x,
          this.kitchen.computerSeatSpot.x,
          12,
          dt
        );
        this.austonPos.z = THREE.MathUtils.damp(
          this.austonPos.z,
          this.kitchen.computerSeatSpot.z,
          12,
          dt
        );
        // Face -X directly into the glowing monitor (turning back away from the sink!)
        this.austonYaw = dampAngle(this.austonYaw, -Math.PI / 2, 12, dt);
        this.austonSpeed = 0;
        this.auston.root.position.copy(this.austonPos);
        this.auston.root.rotation.y = this.austonYaw;

        // Earn steady bonus points + periodic +100 Task Completed bursts!
        const pts = 26 * dt;
        this.score += pts;
        this.computerBonusScore += pts;
        this.computerTaskProgress += dt / 3.5;

        this.keyClackTimer -= dt;
        if (this.keyClackTimer <= 0) {
          this.keyClackTimer = 0.12 + Math.random() * 0.11;
          this.sound.playKeyClack();
        }

        if (this.computerTaskProgress >= 1) {
          this.computerTaskProgress -= 1;
          this.computerTasksCompleted++;
          this.score += 100;
          this.computerBonusScore += 100;
          this.sound.playComputerBonus();
          const taskMsgs = [
            'Quest cleared! +100 Computer Bonus',
            'Email sent! +100 Computer Bonus',
            'Level beat! +100 Computer Bonus',
            'Code shipped! +100 Computer Bonus',
          ];
          this.triggerCallout(
            taskMsgs[(this.computerTasksCompleted - 1) % taskMsgs.length]
          );
        }
        return;
      }
    }

    if (Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05) {
      this.moveTarget = null;
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.austonPos.x;
      const dz = this.moveTarget.z - this.austonPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.25) {
        moveX = dx / dist;
        moveZ = dz / dist;
      } else {
        this.moveTarget = null;
      }
    }

    // Slipping on a water puddle!
    if (this.slipTimer > 0) {
      const slideSpeed = 3.2 * (this.slipTimer / 0.55);
      const next = resolveCircleObstacles(
        this.austonPos.x + this.slipDir.x * slideSpeed * dt,
        this.austonPos.z + this.slipDir.y * slideSpeed * dt,
        0.38,
        this.kitchen.obstacles
      );
      this.austonPos.x = next.x;
      this.austonPos.z = next.z;
      this.austonYaw += dt * 11; // comical spin!
      this.austonSpeed = slideSpeed;
      this.auston.root.position.copy(this.austonPos);
      this.auston.root.rotation.y = this.austonYaw;
      return;
    }

    const len = Math.hypot(moveX, moveZ);
    if (len > 0.05) {
      moveX /= Math.max(1, len);
      moveZ /= Math.max(1, len);

      let speed = 4.25;
      if (this.austonCarrying) speed = 3.45;
      else if (this.austonCarryingStool) speed = 3.55;
      if (this.dashTimer > 0) speed = 7.4;

      const next = resolveCircleObstacles(
        this.austonPos.x + moveX * speed * dt,
        this.austonPos.z + moveZ * speed * dt,
        0.38,
        this.kitchen.obstacles
      );
      this.austonPos.x = next.x;
      this.austonPos.z = next.z;
      this.austonSpeed = speed;

      const targetYaw = Math.atan2(moveX, moveZ);
      this.austonYaw = dampAngle(this.austonYaw, targetYaw, 14, dt);

      // Check if Auston stepped in a slippery puddle while sprinting!
      if (this.dashTimer <= 0 && this.slipTimer <= 0) {
        const hitPuddle = this.findNearestPuddleIndex(0.46);
        if (hitPuddle !== -1 && Math.random() < dt * 1.65) {
          this.slipTimer = 0.52;
          this.slipDir.set(moveX, moveZ).normalize();
          this.shakeIntensity = 0.16;
          this.sound.playSlip();
          this.triggerCallout('WHOA! Slipped on a sink puddle!');
        }
      }
    } else {
      this.austonSpeed = THREE.MathUtils.damp(this.austonSpeed, 0, 12, dt);
    }

    this.auston.root.position.copy(this.austonPos);
    this.auston.root.rotation.y = this.austonYaw;
  }

  private updateSinkAndFlood(dt: number, vivianSplashing: boolean): void {
    // Animate chrome faucet handle & stream
    const targetHandleRot = this.faucetRunning ? 0.65 : 0;
    this.kitchen.faucetHandle.rotation.z = THREE.MathUtils.damp(
      this.kitchen.faucetHandle.rotation.z,
      targetHandleRot,
      12,
      dt
    );
    this.kitchen.waterStream.visible = this.faucetRunning;
    this.kitchen.basinWater.visible = this.faucetRunning || this.floodLevel > 8;

    if (this.faucetRunning) {
      // Shimmering water stream scale
      const pulse = 1 + Math.sin(this.elapsed * 28) * 0.12;
      this.kitchen.waterStream.scale.set(pulse, 1, pulse);

      // Rising basin water
      const targetWaterY = 0.84 + (this.floodLevel / 100) * 0.12;
      this.kitchen.basinWater.position.y = THREE.MathUtils.damp(
        this.kitchen.basinWater.position.y,
        targetWaterY,
        4,
        dt
      );

      // Flood rate: faster when Vivian is actively splashing hands in it!
      const floodRate = vivianSplashing
        ? 6.4 + this.getMischiefLevel() * 0.65
        : 3.1;
      this.floodLevel = Math.min(100, this.floodLevel + floodRate * dt);

      // Continuous bubbles & splash droplets
      this.bubbleSpawnAccum += dt * (vivianSplashing ? 16 : 6);
      while (this.bubbleSpawnAccum >= 1) {
        this.bubbleSpawnAccum -= 1;
        this.spawnBubbleBurst(1);
      }

      this.splashSpawnAccum += dt * (vivianSplashing ? 26 : 10);
      while (this.splashSpawnAccum >= 1) {
        this.splashSpawnAccum -= 1;
        this.spawnSplashBurst(1);
      }

      // Spawn slippery puddles around the sink!
      this.puddleSpawnTimer -= dt;
      if (this.puddleSpawnTimer <= 0 && this.puddles.length < 7) {
        this.puddleSpawnTimer = vivianSplashing ? 2.6 : 4.5;
        this.spawnPuddleNearSink();
      }

      if (this.floodLevel >= 100) {
        this.finishRound(false);
      }
    } else {
      // Slow natural drain when faucet is safely turned off
      this.floodLevel = Math.max(0, this.floodLevel - dt * 0.9);
      this.kitchen.basinWater.position.y = THREE.MathUtils.damp(
        this.kitchen.basinWater.position.y,
        0.815,
        2,
        dt
      );
    }
  }

  private updateDistractions(dt: number): void {
    for (let i = this.distractions.length - 1; i >= 0; i--) {
      const item = this.distractions[i];
      if (!item.landed) {
        item.vel.y -= 9.8 * dt;
        item.position.addScaledVector(item.vel, dt);
        const clamped = resolveCircleObstacles(
          item.position.x,
          item.position.z,
          0.22,
          this.kitchen.obstacles
        );
        item.position.x = clamped.x;
        item.position.z = clamped.z;
        if (item.position.y <= 0.1) {
          item.position.y = 0.1;
          item.landed = true;
          item.vel.set(0, 0, 0);
        }
        item.mesh.position.copy(item.position);
        item.mesh.rotation.y += dt * 4;
      } else {
        item.remainingTime -= dt;
        // Gentle bobbing lure highlight
        item.mesh.position.y = 0.1 + Math.abs(Math.sin(this.elapsed * 4 + i)) * 0.04;
        item.mesh.rotation.y += dt * 1.2;
        if (item.remainingTime <= 0) {
          item.active = false;
          this.scene.remove(item.mesh);
          this.distractions.splice(i, 1);
        }
      }
    }
  }

  private animateAustonRig(
    speed: number,
    time: number,
    panicking: boolean,
    dt: number
  ): void {
    // Seated typing animation when Auston is using his computer!
    if (this.austonAtComputer) {
      this.auston.leftLeg.rotation.x = THREE.MathUtils.damp(
        this.auston.leftLeg.rotation.x,
        -1.22,
        14,
        dt
      );
      this.auston.rightLeg.rotation.x = THREE.MathUtils.damp(
        this.auston.rightLeg.rotation.x,
        -1.22,
        14,
        dt
      );
      // Alternating rapid typing motion!
      this.auston.leftArm.rotation.x = -1.06 + Math.sin(time * 22) * 0.14;
      this.auston.rightArm.rotation.x = -1.06 + Math.cos(time * 24) * 0.14;
      this.auston.leftArm.rotation.z = THREE.MathUtils.damp(
        this.auston.leftArm.rotation.z,
        -0.16,
        12,
        dt
      );
      this.auston.rightArm.rotation.z = THREE.MathUtils.damp(
        this.auston.rightArm.rotation.z,
        0.16,
        12,
        dt
      );
      this.auston.bodyPivot.position.y = THREE.MathUtils.damp(
        this.auston.bodyPivot.position.y,
        -0.17,
        14,
        dt
      );
      this.auston.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.auston.bodyPivot.rotation.x,
        0.12,
        12,
        dt
      );
      const targetBrowTilt = panicking ? -0.26 : 0.12;
      this.auston.leftBrow.rotation.z = THREE.MathUtils.damp(
        this.auston.leftBrow.rotation.z,
        targetBrowTilt,
        8,
        dt
      );
      this.auston.rightBrow.rotation.z = THREE.MathUtils.damp(
        this.auston.rightBrow.rotation.z,
        -targetBrowTilt,
        8,
        dt
      );
      return;
    }

    const moving = speed > 0.25;
    if (moving) {
      this.walkAnimPhase += dt * (speed * 2.9);
      // Trigger barefoot hardwood footstep cleanly on every half-cycle stride!
      const stepCount = Math.floor(this.walkAnimPhase / Math.PI);
      if (stepCount !== this.lastAustonStepCount) {
        this.lastAustonStepCount = stepCount;
        if (this.phase === 'playing') {
          const isWet = this.findNearestPuddleIndex(0.75) !== -1;
          this.sound.playAustonFootstep(this.dashTimer > 0, isWet);
        }
      }
    }

    const swing = moving ? Math.sin(this.walkAnimPhase) * 0.72 : 0;
    this.auston.leftLeg.rotation.x = THREE.MathUtils.damp(
      this.auston.leftLeg.rotation.x,
      swing,
      14,
      dt
    );
    this.auston.rightLeg.rotation.x = THREE.MathUtils.damp(
      this.auston.rightLeg.rotation.x,
      -swing,
      14,
      dt
    );

    // Arms reach forward when carrying Vivian or the step-stool!
    if (this.austonCarrying || this.austonCarryingStool) {
      this.auston.leftArm.rotation.x = THREE.MathUtils.damp(
        this.auston.leftArm.rotation.x,
        -1.18,
        14,
        dt
      );
      this.auston.rightArm.rotation.x = THREE.MathUtils.damp(
        this.auston.rightArm.rotation.x,
        -1.18,
        14,
        dt
      );
      this.auston.leftArm.rotation.z = THREE.MathUtils.damp(
        this.auston.leftArm.rotation.z,
        -0.18,
        12,
        dt
      );
      this.auston.rightArm.rotation.z = THREE.MathUtils.damp(
        this.auston.rightArm.rotation.z,
        0.18,
        12,
        dt
      );
    } else if (this.towelSwipeTimer > 0) {
      this.auston.rightArm.rotation.x = -1.1 + Math.sin(time * 28) * 0.45;
      this.auston.rightArm.rotation.z = 0.35;
    } else {
      this.auston.leftArm.rotation.x = THREE.MathUtils.damp(
        this.auston.leftArm.rotation.x,
        -swing * 0.85,
        14,
        dt
      );
      this.auston.rightArm.rotation.x = THREE.MathUtils.damp(
        this.auston.rightArm.rotation.x,
        swing * 0.85,
        14,
        dt
      );
      this.auston.leftArm.rotation.z = THREE.MathUtils.damp(
        this.auston.leftArm.rotation.z,
        0,
        12,
        dt
      );
      this.auston.rightArm.rotation.z = THREE.MathUtils.damp(
        this.auston.rightArm.rotation.z,
        0,
        12,
        dt
      );
    }

    // Bounce + slight forward lean when running/dashing
    const bob = moving ? Math.abs(Math.sin(this.walkAnimPhase)) * 0.07 : 0;
    this.auston.bodyPivot.position.y = THREE.MathUtils.damp(
      this.auston.bodyPivot.position.y,
      bob,
      16,
      dt
    );
    const lean = this.dashTimer > 0 ? 0.24 : moving ? 0.08 : 0;
    this.auston.bodyPivot.rotation.x = THREE.MathUtils.damp(
      this.auston.bodyPivot.rotation.x,
      lean,
      10,
      dt
    );

    // Expressive eyebrows: worried dad brows when the sink is running!
    const targetBrowTilt = panicking ? -0.26 : 0.1;
    this.auston.leftBrow.rotation.z = THREE.MathUtils.damp(
      this.auston.leftBrow.rotation.z,
      targetBrowTilt,
      8,
      dt
    );
    this.auston.rightBrow.rotation.z = THREE.MathUtils.damp(
      this.auston.rightBrow.rotation.z,
      -targetBrowTilt,
      8,
      dt
    );

    // Dish towel flutters when running or wiping!
    this.auston.towelMesh.rotation.x =
      (moving ? 0.22 : 0) + Math.sin(time * 9) * (this.towelSwipeTimer > 0 ? 0.55 : 0.06);
  }

  private animateVivianRig(
    speed: number,
    time: number,
    state: string,
    sneakFactor: number,
    dt: number
  ): void {
    const moving = speed > 0.18;
    if (moving) {
      this.vivianWalkPhase += dt * (speed * 5.2);
      // Trigger tiny toddler pitter-patter / sneaky tiptoe footstep!
      const vivStepCount = Math.floor(this.vivianWalkPhase / Math.PI);
      if (vivStepCount !== this.lastVivianStepCount) {
        this.lastVivianStepCount = vivStepCount;
        if (this.phase === 'playing' && state !== 'carried') {
          this.sound.playVivianFootstep(sneakFactor > 0.45);
        }
      }
    }

    if (state === 'carried') {
      // Kicking tiny legs happily while Auston carries her!
      this.vivianRig.leftLeg.rotation.x = Math.sin(time * 16) * 0.65;
      this.vivianRig.rightLeg.rotation.x = -Math.sin(time * 16) * 0.65;
      this.vivianRig.leftArm.rotation.x = -0.8 + Math.sin(time * 12) * 0.35;
      this.vivianRig.rightArm.rotation.x = -0.8 - Math.sin(time * 12) * 0.35;
      this.vivianRig.bodyPivot.rotation.x = 0.1;
      this.vivianRig.bodyPivot.position.y = 0;
    } else if (state === 'splashing') {
      // Scrubbing & splashing hands joyfully in the sink!
      this.vivianRig.leftArm.rotation.x = -1.25 + Math.sin(time * 18) * 0.35;
      this.vivianRig.rightArm.rotation.x = -1.25 - Math.sin(time * 18) * 0.35;
      this.vivianRig.leftLeg.rotation.x = 0;
      this.vivianRig.rightLeg.rotation.x = 0;
      this.vivianRig.bodyPivot.position.y = Math.abs(Math.sin(time * 9)) * 0.06;
      this.vivianRig.bodyPivot.rotation.x = 0.14;
    } else if (state === 'acting_innocent') {
      // Standing super innocent, rocking slightly side to side!
      this.vivianRig.leftLeg.rotation.x = 0;
      this.vivianRig.rightLeg.rotation.x = 0;
      this.vivianRig.leftArm.rotation.x = 0;
      this.vivianRig.rightArm.rotation.x = 0;
      this.vivianRig.bodyPivot.rotation.z = Math.sin(time * 5.5) * 0.12;
      this.vivianRig.bodyPivot.rotation.x = 0;
      this.vivianRig.bodyPivot.position.y = 0;
    } else {
      // Waddling, tiptoeing stealthily, or sprinting!
      const swing = moving ? Math.sin(this.vivianWalkPhase) * 0.8 : 0;
      this.vivianRig.leftLeg.rotation.x = swing;
      this.vivianRig.rightLeg.rotation.x = -swing;

      const armLift =
        state === 'sprinting_sink'
          ? -0.95
          : state === 'pushing_stool'
            ? -1.2
            : sneakFactor > 0.35
              ? -0.45
              : 0;
      this.vivianRig.leftArm.rotation.x = armLift - swing * 0.55;
      this.vivianRig.rightArm.rotation.x = armLift + swing * 0.55;

      // Tiptoe crouch when sneaking!
      this.vivianRig.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.vivianRig.bodyPivot.rotation.x,
        sneakFactor * 0.28 + (state === 'sprinting_sink' ? 0.18 : 0),
        10,
        dt
      );
      this.vivianRig.bodyPivot.rotation.z = moving
        ? Math.sin(this.vivianWalkPhase) * 0.11
        : 0;
      this.vivianRig.bodyPivot.position.y = moving
        ? Math.abs(Math.sin(this.vivianWalkPhase)) * 0.055 - sneakFactor * 0.04
        : 0;
    }

    // Iconic springy pineapple top-knot bun wobble!
    const wobbleAmp = state === 'splashing' || state === 'sprinting_sink' ? 0.24 : 0.11;
    this.vivianRig.topKnotPivot.rotation.z = Math.sin(time * 11) * wobbleAmp;
    this.vivianRig.topKnotPivot.rotation.x = Math.cos(time * 9.5) * wobbleAmp * 0.7;

    // Bigger open giggle mouth when splashing or sprinting!
    const giggleScale =
      state === 'splashing' || state === 'sprinting_sink' ? 1.45 : 0.9;
    this.vivianRig.mouthMesh.scale.y = THREE.MathUtils.damp(
      this.vivianRig.mouthMesh.scale.y,
      giggleScale,
      10,
      dt
    );
  }

  private updateCamera(dt: number): void {
    const midX = THREE.MathUtils.lerp(this.austonPos.x, this.vivianAI.position.x, 0.28);
    const midZ = THREE.MathUtils.lerp(this.austonPos.z, this.vivianAI.position.z, 0.28);
    const aspect = this.camera.aspect;
    const isCompactLandscape = this.viewportHeight <= 520 && aspect >= 1.15;
    const portraitPull = aspect < 1 ? (1 - aspect) * 3.4 : 0;
    const compactPull = isCompactLandscape ? 1.35 : 0;

    if (this.cameraPreset === 'kitchen') {
      _camTargetPos.set(
        THREE.MathUtils.clamp(midX * (isCompactLandscape ? 0.32 : 0.46), -2.0, 2.0),
        7.9 + portraitPull * 0.75 + compactPull * 1.05,
        8.7 + midZ * (isCompactLandscape ? 0.16 : 0.24) + portraitPull + compactPull * 1.1
      );
      _camLookTarget.set(
        midX * (isCompactLandscape ? 0.22 : 0.34),
        isCompactLandscape ? 0.45 : 0.72,
        -0.55 + midZ * (isCompactLandscape ? 0.14 : 0.2)
      );
    } else if (this.cameraPreset === 'close') {
      _camTargetPos.set(
        this.austonPos.x * 0.76,
        5.3 + portraitPull * 0.5 + compactPull * 0.8,
        this.austonPos.z + 5.7 + portraitPull * 0.7 + compactPull * 0.95
      );
      _camLookTarget.set(this.austonPos.x * 0.65, 0.85, this.austonPos.z - 0.85);
    } else {
      // Tactical overhead stealth view — shows the entire kitchen including sink, rug & desk
      _camTargetPos.set(
        0,
        12.4 + portraitPull * 1.1 + compactPull * 0.9,
        4.7 + portraitPull * 0.4 + compactPull * 0.25
      );
      _camLookTarget.set(0, 0.2, -0.5);
    }

    if (this.shakeIntensity > 0.004) {
      _camTargetPos.x += (Math.random() - 0.5) * this.shakeIntensity;
      _camTargetPos.y += (Math.random() - 0.5) * this.shakeIntensity;
    }

    const alpha = 1 - Math.exp(-5.5 * dt);
    this.camera.position.lerp(_camTargetPos, alpha);
    _camLookCurrent.lerp(_camLookTarget, alpha);
    this.camera.lookAt(_camLookCurrent);
  }

  private spawnBubbleBurst(count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.bubbles.length && spawned < count; i++) {
      const b = this.bubbles[i];
      if (b.active) continue;
      b.active = true;
      b.age = 0;
      b.life = 1.6 + Math.random() * 1.9;
      b.scale = 0.55 + Math.random() * 1.05;
      b.pos.set(
        (Math.random() - 0.5) * 0.9,
        1.02 + Math.random() * 0.22,
        -3.72 + (Math.random() - 0.5) * 0.45
      );
      b.vel.set(
        (Math.random() - 0.5) * 0.55,
        0.65 + Math.random() * 0.75,
        0.35 + Math.random() * 0.65
      );
      spawned++;
    }
  }

  private spawnSplashBurst(count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.splashes.length && spawned < count; i++) {
      const s = this.splashes[i];
      if (s.active) continue;
      s.active = true;
      s.age = 0;
      s.life = 0.55 + Math.random() * 0.35;
      s.pos.set(
        (Math.random() - 0.5) * 0.45,
        1.02,
        -3.68 + (Math.random() - 0.5) * 0.25
      );
      s.vel.set(
        (Math.random() - 0.5) * 2.2,
        1.4 + Math.random() * 1.5,
        0.9 + Math.random() * 1.7
      );
      spawned++;
    }
  }

  private updateParticles(dt: number): void {
    let bubbleDirty = false;
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.life) {
        b.active = false;
        _dummy.position.set(0, -10, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.bubbleMesh.setMatrixAt(i, _dummy.matrix);
        bubbleDirty = true;
        continue;
      }
      b.pos.addScaledVector(b.vel, dt);
      b.pos.x += Math.sin(b.age * 4 + b.phase) * dt * 0.35;
      const t = b.age / b.life;
      const grow = t < 0.15 ? t / 0.15 : t > 0.85 ? (1 - t) / 0.15 : 1;
      _dummy.position.copy(b.pos);
      _dummy.scale.setScalar(b.scale * grow);
      _dummy.updateMatrix();
      this.bubbleMesh.setMatrixAt(i, _dummy.matrix);
      bubbleDirty = true;
    }
    if (bubbleDirty) {
      this.bubbleMesh.instanceMatrix.needsUpdate = true;
    }

    let splashDirty = false;
    for (let i = 0; i < this.splashes.length; i++) {
      const s = this.splashes[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life || s.pos.y < 0.02) {
        s.active = false;
        _dummy.position.set(0, -10, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.splashMesh.setMatrixAt(i, _dummy.matrix);
        splashDirty = true;
        continue;
      }
      s.vel.y -= 7.8 * dt;
      s.pos.addScaledVector(s.vel, dt);
      _dummy.position.copy(s.pos);
      _dummy.scale.setScalar(1 - (s.age / s.life) * 0.45);
      _dummy.updateMatrix();
      this.splashMesh.setMatrixAt(i, _dummy.matrix);
      splashDirty = true;
    }
    if (splashDirty) {
      this.splashMesh.instanceMatrix.needsUpdate = true;
    }

    let smokeDirty = false;
    for (let i = 0; i < this.smokes.length; i++) {
      const m = this.smokes[i];
      if (!m.active) continue;
      m.age += dt;
      if (m.age >= m.life) {
        m.active = false;
        _dummy.position.set(0, -10, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.smokeMesh.setMatrixAt(i, _dummy.matrix);
        smokeDirty = true;
        continue;
      }
      m.pos.addScaledVector(m.vel, dt);
      m.vel.multiplyScalar(1 - Math.min(0.95, dt * 3.2));
      const t = m.age / m.life;
      const puff = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      _dummy.position.copy(m.pos);
      _dummy.scale.setScalar(Math.max(0.01, m.maxScale * puff));
      _dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, _dummy.matrix);
      smokeDirty = true;
    }
    if (smokeDirty) {
      this.smokeMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private spawnSmokeBurst(x: number, y: number, z: number, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.smokes.length && spawned < count; i++) {
      const m = this.smokes[i];
      if (m.active) continue;
      m.active = true;
      m.age = 0;
      m.life = 0.45 + Math.random() * 0.35;
      m.maxScale = 0.85 + Math.random() * 0.95;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.1;
      m.pos.set(
        x + (Math.random() - 0.5) * 0.35,
        y + (Math.random() - 0.5) * 0.5,
        z + (Math.random() - 0.5) * 0.35
      );
      m.vel.set(Math.cos(ang) * spd, 0.7 + Math.random() * 1.4, Math.sin(ang) * spd);
      spawned++;
    }
  }

  private updateNaruto(dt: number): void {
    this.narutoCooldown = Math.max(0, this.narutoCooldown - dt);

    const patrolSpots = [
      { x: -2.4, z: -1.55 },
      { x: 2.35, z: -1.45 },
      { x: 2.6, z: 2.25 },
      { x: -1.8, z: 2.4 },
      { x: 0.2, z: -2.05 },
    ];

    let showRasengan = false;
    let handSignPose = false;

    if (this.narutoState === 'rushing_vivian') {
      showRasengan = true;
      this.narutoActionTimer -= dt;
      const targetX = this.vivianAI.position.x;
      const targetZ = this.vivianAI.position.z;
      const dx = targetX - this.narutoPos.x;
      const dz = targetZ - this.narutoPos.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 1.05 && this.narutoActionTimer > 0) {
        const rushSpeed = 6.4;
        const next = resolveCircleObstacles(
          this.narutoPos.x + (dx / dist) * rushSpeed * dt,
          this.narutoPos.z + (dz / dist) * rushSpeed * dt,
          0.34,
          this.kitchen.obstacles
        );
        this.narutoPos.x = next.x;
        this.narutoPos.z = next.z;
        this.narutoSpeed = rushSpeed;
        this.narutoYaw = dampAngle(this.narutoYaw, Math.atan2(dx, dz), 16, dt);
      } else {
        // Arrived! POOF in a Shadow Clone right beside Naruto to entertain Vivian!
        this.narutoState = 'clone_show';
        this.narutoActionTimer = 5.0;
        this.narutoSpeed = 0;
        this.narutoThought = 'Shadow Clone Jutsu!!';

        const cloneRawX = this.narutoPos.x + Math.cos(this.narutoYaw) * 0.9;
        const cloneRawZ = this.narutoPos.z - Math.sin(this.narutoYaw) * 0.9;
        const clonePos = resolveCircleObstacles(
          cloneRawX,
          cloneRawZ,
          0.34,
          this.kitchen.obstacles
        );
        this.narutoClonePos.set(clonePos.x, 0, clonePos.z);
        this.narutoCloneYaw = Math.atan2(
          this.vivianAI.position.x - clonePos.x,
          this.vivianAI.position.z - clonePos.z
        );
        this.narutoCloneActive = true;
        this.narutoCloneRig.root.visible = true;
        this.narutoCloneRig.root.position.copy(this.narutoClonePos);
        this.narutoCloneRig.root.rotation.y = this.narutoCloneYaw;

        this.spawnSmokeBurst(clonePos.x, 0.9, clonePos.z, 14);
        this.sound.playNinjaPoof();
        this.sound.playRasengan();

        // Vaporize any nearby floor puddles with Rasengan!
        const dried = this.vaporizePuddlesNear(this.narutoPos, 2.5);
        if (dried > 0) {
          this.score += dried * 35;
          this.floodLevel = Math.max(0, this.floodLevel - dried * 4.5);
          this.triggerCallout(`Naruto dried ${dried} puddle${dried > 1 ? 's' : ''} with Rasengan! +${dried * 35}`);
        } else {
          this.score += 45;
          this.triggerCallout('Shadow Clone Jutsu! Vivian is mesmerized! +45');
        }

        // Add invisible distraction target at Naruto's position so Vivian watches the clones!
        const anchor = new THREE.Group();
        anchor.position.copy(this.narutoPos);
        this.scene.add(anchor);
        this.distractions.push({
          mesh: anchor,
          position: this.narutoPos.clone(),
          vel: new THREE.Vector3(),
          active: true,
          landed: true,
          remainingTime: 5.0,
          kind: 'naruto',
        });
      }
    } else if (this.narutoState === 'clone_show') {
      this.narutoActionTimer -= dt;
      this.narutoSpeed = 0;
      showRasengan = this.narutoActionTimer < 3.6;
      handSignPose = this.narutoActionTimer >= 3.6;
      const lookViv = Math.atan2(
        this.vivianAI.position.x - this.narutoPos.x,
        this.vivianAI.position.z - this.narutoPos.z
      );
      this.narutoYaw = dampAngle(this.narutoYaw, lookViv, 8, dt);
      this.narutoCloneYaw = dampAngle(
        this.narutoCloneYaw,
        Math.atan2(
          this.vivianAI.position.x - this.narutoClonePos.x,
          this.vivianAI.position.z - this.narutoClonePos.z
        ),
        8,
        dt
      );
      this.narutoCloneRig.root.rotation.y = this.narutoCloneYaw;
      this.animateNarutoRig(this.narutoCloneRig, 0, this.elapsed + 0.8, showRasengan, handSignPose, dt);

      if (this.narutoActionTimer <= 0) {
        if (this.narutoCloneActive) {
          this.spawnSmokeBurst(this.narutoClonePos.x, 0.9, this.narutoClonePos.z, 12);
          this.sound.playNinjaPoof();
          this.narutoCloneActive = false;
          this.narutoCloneRig.root.visible = false;
        }
        this.narutoState = 'patrol';
        this.narutoThought = 'Believe it!';
        this.narutoWaitTimer = 0.8;
      }
    } else if (this.narutoState === 'rasengan_dry') {
      showRasengan = true;
      this.narutoSpeed = 0;
      this.narutoActionTimer -= dt;
      if (this.narutoActionTimer <= 0) {
        this.narutoState = 'patrol';
        this.narutoThought = 'Dattebayo!';
        this.narutoWaitTimer = 0.7;
      }
    } else {
      // Autonomous goofy Naruto-run patrol around the kitchen!
      // If there's a floor puddle nearby, Naruto-run straight to it and Rasengan-dry it!
      let puddleTarget: FloorPuddle | null = null;
      let bestPuddleDist = 3.2;
      for (let i = 0; i < this.puddles.length; i++) {
        const d = this.narutoPos.distanceTo(this.puddles[i].pos);
        if (d < bestPuddleDist) {
          bestPuddleDist = d;
          puddleTarget = this.puddles[i];
        }
      }

      if (puddleTarget) {
        this.narutoTarget.copy(puddleTarget.pos);
        this.narutoWaitTimer = 0;
        if (bestPuddleDist < 0.85) {
          const dried = this.vaporizePuddlesNear(this.narutoPos, 1.35);
          if (dried > 0) {
            this.narutoState = 'rasengan_dry';
            this.narutoActionTimer = 0.85;
            this.narutoThought = 'Rasengan Dry!!';
            this.score += dried * 35;
            this.floodLevel = Math.max(0, this.floodLevel - dried * 4.5);
            this.sound.playRasengan();
            this.triggerCallout('Naruto dried a puddle with Rasengan! +35');
          }
        }
      }

      if (this.narutoWaitTimer > 0) {
        this.narutoWaitTimer -= dt;
        this.narutoSpeed = THREE.MathUtils.damp(this.narutoSpeed, 0, 12, dt);
        const lookViv = Math.atan2(
          this.vivianAI.position.x - this.narutoPos.x,
          this.vivianAI.position.z - this.narutoPos.z
        );
        this.narutoYaw = dampAngle(this.narutoYaw, lookViv, 5, dt);
      } else {
        const dx = this.narutoTarget.x - this.narutoPos.x;
        const dz = this.narutoTarget.z - this.narutoPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.32) {
          const runSpeed = 4.6;
          const next = resolveCircleObstacles(
            this.narutoPos.x + (dx / dist) * runSpeed * dt,
            this.narutoPos.z + (dz / dist) * runSpeed * dt,
            0.34,
            this.kitchen.obstacles
          );
          this.narutoPos.x = next.x;
          this.narutoPos.z = next.z;
          this.narutoSpeed = runSpeed;
          this.narutoYaw = dampAngle(this.narutoYaw, Math.atan2(dx, dz), 12, dt);
        } else {
          // Pick next patrol waypoint around the kitchen
          const pick = patrolSpots[Math.floor(Math.random() * patrolSpots.length)];
          this.narutoTarget.set(pick.x, 0, pick.z);
          this.narutoWaitTimer = 1.6 + Math.random() * 1.6;
          const quips = [
            'Believe it!',
            'Dattebayo!',
            'Ninja sink patrol!',
            'Where is the ramen?',
            'Watching Vivian!',
          ];
          this.narutoThought = quips[Math.floor(Math.random() * quips.length)];
        }
      }
    }

    this.narutoRig.root.position.copy(this.narutoPos);
    this.narutoRig.root.rotation.y = this.narutoYaw;
    this.animateNarutoRig(
      this.narutoRig,
      this.narutoSpeed,
      this.elapsed,
      showRasengan,
      handSignPose,
      dt
    );
  }

  private vaporizePuddlesNear(origin: THREE.Vector3, radius: number): number {
    let count = 0;
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const p = this.puddles[i];
      if (origin.distanceTo(p.pos) <= radius) {
        this.spawnSmokeBurst(p.pos.x, 0.25, p.pos.z, 6);
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.puddles.splice(i, 1);
        this.puddlesWiped++;
        count++;
      }
    }
    return count;
  }

  private animateNarutoRig(
    rig: NarutoRig,
    speed: number,
    time: number,
    showRasengan: boolean,
    handSignPose: boolean,
    dt: number
  ): void {
    const running = speed > 0.35;
    if (running) {
      this.narutoWalkPhase += dt * (speed * 3.4);
    }

    const legSwing = running ? Math.sin(this.narutoWalkPhase) * 0.92 : 0;
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, legSwing, 16, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -legSwing, 16, dt);

    // Iconic Naruto Run! Torso leaned steeply forward + BOTH arms swept straight back!
    if (running) {
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.44, 12, dt);
      rig.bodyPivot.position.y = Math.abs(Math.sin(this.narutoWalkPhase)) * 0.085;
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 1.18, 14, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, -0.32, 12, dt);
      // If charging Rasengan while sprinting, keep right arm swept back glowing!
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 1.12, 14, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0.34, 12, dt);
    } else if (handSignPose) {
      // Crossed Shadow Clone Jutsu hand-sign pose!
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.06, 12, dt);
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.02, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -1.25, 14, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -1.25, 14, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.55, 14, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.55, 14, dt);
    } else if (showRasengan) {
      // Hero Rasengan thrust pose!
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.14, 10, dt);
      rig.bodyPivot.position.y = Math.sin(time * 6) * 0.025;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -1.32, 12, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.1, 10, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0.35, 10, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, -0.35, 10, dt);
    } else {
      // Energetic ninja ready bounce
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.05, 10, dt);
      rig.bodyPivot.position.y = Math.abs(Math.sin(time * 4.2)) * 0.035;
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.22, 10, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.22, 10, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, -0.18, 10, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0.18, 10, dt);
    }

    // Fluttering Konoha headband ribbons whip back dramatically during Naruto-run!
    const tailLift = running ? 1.35 : 0.65;
    rig.bandTailLeft.rotation.x = tailLift + Math.sin(time * (running ? 24 : 7)) * 0.25;
    rig.bandTailRight.rotation.x = tailLift + 0.1 + Math.cos(time * (running ? 26 : 6.5)) * 0.25;

    // Glowing swirling Rasengan chakra sphere animation!
    rig.rasenganGroup.visible = showRasengan;
    if (showRasengan) {
      rig.rasenganRingA.rotation.x += dt * 16;
      rig.rasenganRingA.rotation.y += dt * 12;
      rig.rasenganRingB.rotation.y -= dt * 18;
      rig.rasenganRingB.rotation.z += dt * 14;
      const pulse = 0.94 + Math.sin(time * 24) * 0.12;
      rig.rasenganGroup.scale.setScalar(pulse);
    }
  }

  private spawnPuddleNearSink(): void {
    const px = THREE.MathUtils.randFloat(-2.1, 2.1);
    const pz = THREE.MathUtils.randFloat(-2.65, -0.95);
    const radius = 0.55 + Math.random() * 0.25;

    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({
        map: this.puddleTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(px, 0.024, pz);
    this.scene.add(mesh);

    this.puddles.push({
      mesh,
      pos: new THREE.Vector3(px, 0, pz),
      radius,
    });
  }

  private findNearestPuddleIndex(maxDist: number): number {
    let best = -1;
    let bestD = maxDist;
    for (let i = 0; i < this.puddles.length; i++) {
      const d = this.austonPos.distanceTo(this.puddles[i].pos);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  private clearPuddles(): void {
    for (const p of this.puddles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    }
    this.puddles = [];
  }

  private clearDistractions(): void {
    for (const d of this.distractions) {
      this.scene.remove(d.mesh);
    }
    this.distractions = [];
  }

  private createDistractionMesh(kind: 'snack' | 'toy'): THREE.Group {
    const g = new THREE.Group();
    if (kind === 'snack') {
      // Crisp apple slice + golden cracker cluster
      const apple = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xf8e7b5, roughness: 0.5 })
      );
      apple.rotation.z = Math.PI / 2;
      g.add(apple);

      const peel = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.026, 8, 12, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xde4338, roughness: 0.35 })
      );
      g.add(peel);
    } else {
      // Mini pink toy car lure!
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, 0.17),
        new THREE.MeshStandardMaterial({ color: 0xf49bb4, roughness: 0.25 })
      );
      body.position.y = 0.06;
      g.add(body);
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xf49bb4, roughness: 0.25 })
      );
      top.position.y = 0.11;
      g.add(top);
    }
    return g;
  }

  private computeContextAction(): { kind: ContextActionKind; label: string } {
    if (this.austonAtComputer) {
      return { kind: 'leave_computer', label: 'Stand Up From Computer' };
    }

    if (this.austonCarrying) {
      const nearRug =
        this.austonPos.distanceTo(this.kitchen.rugCenter) < 1.85;
      return {
        kind: 'drop_vivian',
        label: nearRug ? 'Set Vivian on Play Rug' : 'Put Vivian Down',
      };
    }

    if (this.austonCarryingStool) {
      return { kind: 'move_stool', label: 'Place Step-Stool Here' };
    }

    const distViv = Math.hypot(
      this.austonPos.x - this.vivianAI.position.x,
      this.austonPos.z - this.vivianAI.position.z
    );
    if (distViv < 1.48) {
      return { kind: 'scoop_vivian', label: 'Scoop Up Vivian' };
    }

    const distSink = this.austonPos.distanceTo(this.kitchen.sinkStandSpot);
    if (this.faucetRunning && distSink < 1.65) {
      return { kind: 'turn_off_faucet', label: 'Shut Off Faucet' };
    }

    if (this.findNearestPuddleIndex(1.35) !== -1) {
      return { kind: 'wipe_puddle', label: 'Wipe Up Puddle' };
    }

    const distStool = this.austonPos.distanceTo(this.kitchen.stoolGroup.position);
    if (
      distStool < 1.35 &&
      this.vivianAI.state !== 'climbing' &&
      this.vivianAI.state !== 'splashing'
    ) {
      return { kind: 'move_stool', label: 'Move Step-Stool Away' };
    }

    const distComputer = this.austonPos.distanceTo(this.kitchen.computerSeatSpot);
    if (distComputer < 1.48) {
      return { kind: 'use_computer', label: 'Use Computer (+Bonus)' };
    }

    return { kind: 'none', label: '' };
  }

  private finishRound(victory: boolean): void {
    this.phase = victory ? 'victory' : 'gameover';
    this.faucetRunning = false;
    this.sound.setWaterRunning(false);
    this.sound.stopMusic();

    if (victory) {
      this.score += Math.round((100 - this.floodLevel) * 6);
      this.sound.playVictory();
    } else {
      this.sound.playGameOver();
    }

    const finalScore = Math.round(this.score);
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
    this.emitHud();
  }

  private projectWorld(pos: THREE.Vector3, yOffset: number): { x: number; y: number; visible: boolean } {
    _projVec.set(pos.x, pos.y + yOffset, pos.z);
    _projVec.project(this.camera);
    const visible = _projVec.z < 1 && _projVec.x >= -1.05 && _projVec.x <= 1.05 && _projVec.y >= -1.05 && _projVec.y <= 1.05;
    return {
      x: (_projVec.x * 0.5 + 0.5) * 100,
      y: (-_projVec.y * 0.5 + 0.5) * 100,
      visible,
    };
  }

  private emitHud(): void {
    const ctx = this.computeContextAction();
    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      timeRemaining: this.timeRemaining,
      elapsed: this.elapsed,
      floodLevel: Math.round(this.floodLevel),
      score: Math.round(this.score),
      bestScore: this.bestScore,
      savesCount: this.savesCount,
      puddlesWiped: this.puddlesWiped,
      snacksTossed: this.snacksTossed,
      mischiefLevel: this.getMischiefLevel(),
      vivianState: this.vivianAI.state,
      vivianThought: this.vivianAI.thought,
      vivianInSight: this.vivianAI.inAustonSight,
      austonCarrying: this.austonCarrying,
      austonCarryTimer: this.austonCarrying
        ? Math.max(0, this.austonCarryTimeLeft / 4.8)
        : 0,
      austonCarryingStool: this.austonCarryingStool,
      austonAtComputer: this.austonAtComputer,
      computerTaskProgress: this.computerTaskProgress,
      computerBonusScore: Math.round(this.computerBonusScore),
      computerTasksCompleted: this.computerTasksCompleted,
      faucetRunning: this.faucetRunning,
      snackCooldown: Math.min(1, this.snackCooldown / 5.5),
      dashCooldown: Math.min(1, this.dashCooldown / 2.6),
      narutoMode: this.narutoMode,
      narutoCooldown: this.narutoMode ? Math.min(1, this.narutoCooldown / 11.0) : 0,
      narutoActive:
        this.narutoMode &&
        (this.narutoState === 'rushing_vivian' ||
          this.narutoState === 'clone_show' ||
          this.narutoState === 'rasengan_dry'),
      narutoThought: this.narutoMode ? this.narutoThought : '',
      contextAction: ctx.kind,
      contextLabel: ctx.label,
      calloutText: this.calloutText,
      calloutId: this.calloutId,
      puddleCount: this.puddles.length,
      vivianScreenPos: this.projectWorld(this.vivianRig.root.position, 1.25),
      sinkScreenPos: this.projectWorld(this.kitchen.sinkCenter, 0.85),
      rugScreenPos: this.projectWorld(this.kitchen.rugCenter, 0.65),
      computerScreenPos: this.projectWorld(this.kitchen.computerDeskPos, 0.72),
      narutoScreenPos: this.narutoMode
        ? this.projectWorld(this.narutoRig.root.position, 2.02)
        : { x: 50, y: 50, visible: false },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('orientationchange', this.boundResize);
    screen.orientation?.removeEventListener?.('change', this.boundResize);
    window.visualViewport?.removeEventListener('resize', this.boundResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.boundPointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundContextRestored);

    this.sound.dispose();
    this.clearPuddles();
    this.clearDistractions();
    this.puddleTex.dispose();
    this.characterTextures.forEach((t) => t.dispose());
    this.kitchen.disposables.forEach((d) => d.dispose());
    this.envRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
