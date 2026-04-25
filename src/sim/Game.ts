import * as THREE from "three";
import { Aircraft } from "./Aircraft";
import { islandRange, trainerAircraft } from "./defs";
import { HUD } from "./HUD";
import { Input } from "./Input";
import { World } from "./World";

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(68, 1, 0.1, 5000);
  private readonly clock = new THREE.Clock();
  private readonly input = new Input();
  private readonly aircraft = new Aircraft(trainerAircraft);
  private readonly world = new World(islandRange);
  private readonly hud = new HUD();
  private readonly cameraTarget = new THREE.Vector3();
  private readonly cameraPosition = new THREE.Vector3();
  private frameId = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.background = new THREE.Color(0x8fc9e8);
    this.scene.fog = new THREE.Fog(0x8fc9e8, 680, 1950);
    this.configureLighting();
    this.scene.add(this.world.group, this.aircraft.group);

    this.aircraft.reset(this.world.definition);
    this.resize();
    window.addEventListener("resize", this.resize);
  }

  start(): void {
    this.clock.start();
    this.tick();
  }

  dispose(): void {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener("resize", this.resize);
    this.input.dispose();
    this.renderer.dispose();
  }

  private readonly tick = (): void => {
    const dt = Math.min(this.clock.getDelta(), 1 / 30);

    if (this.input.wasPressed("KeyR")) {
      this.reset();
    }

    this.aircraft.update(this.input, dt);
    this.world.checkRings(this.aircraft.group.position);
    this.handleGroundAndBounds();
    this.updateCamera(dt);
    this.hud.update(this.aircraft, this.world);

    this.renderer.render(this.scene, this.camera);
    this.input.endFrame();
    this.frameId = requestAnimationFrame(this.tick);
  };

  private reset(): void {
    this.aircraft.reset(this.world.definition);
    this.world.resetCheckpoints();
  }

  private handleGroundAndBounds(): void {
    const position = this.aircraft.group.position;
    const groundHeight = this.world.getGroundHeight(position);
    const outsideBounds =
      Math.hypot(position.x, position.z) > this.world.definition.boundsRadius || position.y < -120;

    if (outsideBounds) {
      this.reset();
      return;
    }

    if (position.y < groundHeight + 1.4) {
      const speed = this.aircraft.flight.state.velocity.length();
      if (speed > 42 || Math.abs(this.aircraft.group.rotation.z) > 0.42) {
        this.reset();
        return;
      }

      position.y = groundHeight + 1.4;
      this.aircraft.flight.state.velocity.y = Math.max(0, this.aircraft.flight.state.velocity.y);
      this.aircraft.flight.state.velocity.multiplyScalar(0.985);
    }
  }

  private updateCamera(dt: number): void {
    const plane = this.aircraft.group;
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(plane.quaternion).normalize();
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(plane.quaternion).normalize();
    const speed = this.aircraft.flight.state.velocity.length();
    const distance = THREE.MathUtils.clamp(22 + speed * 0.18, 24, 46);

    this.cameraTarget.copy(plane.position).addScaledVector(forward, 10).addScaledVector(up, 2.4);
    this.cameraPosition
      .copy(plane.position)
      .addScaledVector(forward, -distance)
      .addScaledVector(up, 9.5);

    const smoothing = 1 - Math.exp(-dt * 4.8);
    this.camera.position.lerp(this.cameraPosition, smoothing);
    this.camera.lookAt(this.cameraTarget);
  }

  private configureLighting(): void {
    const hemi = new THREE.HemisphereLight(0xdcefff, 0x597653, 1.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff0d0, 2.8);
    sun.position.set(-340, 520, -180);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 1100;
    sun.shadow.camera.left = -720;
    sun.shadow.camera.right = 720;
    sun.shadow.camera.top = 720;
    sun.shadow.camera.bottom = -720;
    this.scene.add(sun);
  }

  private readonly resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };
}
