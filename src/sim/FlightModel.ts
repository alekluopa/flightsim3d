import * as THREE from "three";
import type { AircraftDefinition } from "./defs";
import type { Input } from "./Input";

export type FlightState = {
  velocity: THREE.Vector3;
  throttle: number;
  gearDown: boolean;
  crashed: boolean;
  command: {
    pitch: number;
    roll: number;
    yaw: number;
  };
};

const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class FlightModel {
  readonly state: FlightState = {
    velocity: new THREE.Vector3(),
    throttle: 0,
    gearDown: true,
    crashed: false,
    command: {
      pitch: 0,
      roll: 0,
      yaw: 0
    }
  };

  private readonly liftVector = new THREE.Vector3();
  private readonly dragVector = new THREE.Vector3();
  private readonly thrustVector = new THREE.Vector3();
  private readonly gravityVector = new THREE.Vector3(0, -9.8, 0);

  constructor(private readonly definition: AircraftDefinition) {}

  reset(throttle: number): void {
    this.state.velocity.set(0, 0, 18 + throttle * 28);
    this.state.throttle = throttle;
    this.state.gearDown = true;
    this.state.crashed = false;
    this.state.command.pitch = 0;
    this.state.command.roll = 0;
    this.state.command.yaw = 0;
  }

  update(input: Input, object: THREE.Object3D, dt: number): void {
    const pitchInput = Number(input.isDown("KeyW", "ArrowUp")) - Number(input.isDown("KeyS", "ArrowDown"));
    const rollInput = Number(input.isDown("KeyD", "ArrowRight")) - Number(input.isDown("KeyA", "ArrowLeft"));
    const yawInput = Number(input.isDown("KeyQ")) - Number(input.isDown("KeyE"));
    const throttleInput =
      Number(input.isDown("ShiftLeft", "ShiftRight")) -
      Number(input.isDown("ControlLeft", "ControlRight"));

    this.state.command.pitch = pitchInput;
    this.state.command.roll = rollInput;
    this.state.command.yaw = yawInput;
    this.state.throttle = THREE.MathUtils.clamp(this.state.throttle + throttleInput * dt * 0.42, 0, 1);

    if (input.wasPressed("KeyG")) {
      this.state.gearDown = !this.state.gearDown;
    }

    const speed = this.state.velocity.length();
    const authority = THREE.MathUtils.clamp(speed / 38, 0.18, 1.25);
    const rates = this.definition.turnRate;

    object.rotateZ(rollInput * rates.roll * authority * dt);
    object.rotateX(pitchInput * rates.pitch * authority * dt);
    object.rotateY(yawInput * rates.yaw * authority * dt);

    const autoLevel = THREE.MathUtils.clamp((speed - 18) / 65, 0, 1) * dt;
    object.quaternion.slerp(this.getLeveledQuaternion(object), autoLevel * 0.18);

    const forward = this.getForward(object);
    const up = this.getUp(object);
    const bankedTurn = up.cross(WORLD_UP).multiplyScalar(dt * speed * 0.022);
    this.state.velocity.add(bankedTurn);

    this.thrustVector.copy(forward).multiplyScalar(this.definition.maxThrust * this.state.throttle);

    const angleLift = THREE.MathUtils.clamp(up.dot(WORLD_UP), -0.35, 1);
    const speedLift = Math.max(0, speed - 10);
    const liftAmount = speedLift * speedLift * this.definition.lift * 0.012 * angleLift;
    this.liftVector.copy(up).multiplyScalar(liftAmount);

    const gearDrag = this.state.gearDown ? 0.012 : 0;
    const dragAmount = (this.definition.drag + gearDrag) * speed * speed;
    this.dragVector
      .copy(this.state.velocity)
      .normalize()
      .multiplyScalar(Number.isFinite(dragAmount) ? -dragAmount : 0);

    this.state.velocity.addScaledVector(this.gravityVector, dt);
    this.state.velocity.addScaledVector(this.thrustVector, dt);
    this.state.velocity.addScaledVector(this.liftVector, dt);
    this.state.velocity.addScaledVector(this.dragVector, dt);

    const stallSink = THREE.MathUtils.clamp((24 - speed) / 24, 0, 1);
    this.state.velocity.y -= stallSink * 8.5 * dt;

    const maxSpeed = 150;
    if (this.state.velocity.lengthSq() > maxSpeed * maxSpeed) {
      this.state.velocity.setLength(maxSpeed);
    }

    object.position.addScaledVector(this.state.velocity, dt);
    object.quaternion.normalize();
  }

  getSpeedKph(): number {
    return this.state.velocity.length() * 3.6;
  }

  getForward(object: THREE.Object3D): THREE.Vector3 {
    return new THREE.Vector3(0, 0, 1).applyQuaternion(object.quaternion).normalize();
  }

  private getUp(object: THREE.Object3D): THREE.Vector3 {
    return new THREE.Vector3(0, 1, 0).applyQuaternion(object.quaternion).normalize();
  }

  private getLeveledQuaternion(object: THREE.Object3D): THREE.Quaternion {
    const forward = this.getForward(object);
    forward.y *= 0.16;
    forward.normalize();

    const matrix = new THREE.Matrix4().lookAt(new THREE.Vector3(), forward, WORLD_UP);
    return new THREE.Quaternion().setFromRotationMatrix(matrix);
  }
}
