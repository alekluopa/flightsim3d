import * as THREE from "three";
import type { Aircraft } from "./Aircraft";
import type { World } from "./World";

export class HUD {
  private readonly airspeed = this.getElement("airspeed");
  private readonly altitude = this.getElement("altitude");
  private readonly throttle = this.getElement("throttle");
  private readonly heading = this.getElement("heading");
  private readonly gear = this.getElement("gear");
  private readonly rings = this.getElement("rings");
  private readonly attitude = this.getSvgElement("fd-attitude");
  private readonly ladder = this.getSvgElement("fd-ladder");
  private readonly rollScale = this.getSvgElement("fd-roll-scale");
  private readonly command = this.getSvgElement("fd-command");
  private readonly speedTape = this.getSvgElement("fd-speed-tape");
  private readonly altitudeTape = this.getSvgElement("fd-altitude-tape");
  private readonly pitchReadout = this.getSvgElement("fd-pitch-readout");
  private readonly rollReadout = this.getSvgElement("fd-roll-readout");

  constructor() {
    this.buildPitchLadder();
    this.buildRollScale();
  }

  update(aircraft: Aircraft, world: World): void {
    const position = aircraft.group.position;
    const heading = ((THREE_RAD_TO_DEG * aircraft.group.rotation.y) % 360 + 360) % 360;
    const attitude = this.getAttitude(aircraft.group);
    const airspeed = Math.round(aircraft.flight.getSpeedKph());
    const altitude = Math.max(0, Math.round(position.y));

    this.airspeed.textContent = `${airspeed}`;
    this.altitude.textContent = `${altitude} m`;
    this.throttle.textContent = `${Math.round(aircraft.flight.state.throttle * 100)}%`;
    this.heading.textContent = `${Math.round(heading).toString().padStart(3, "0")}`;
    this.gear.textContent = aircraft.flight.state.gearDown ? "Down" : "Up";
    this.rings.textContent = `${world.getCompletedCheckpointCount()} / ${world.checkpoints.length}`;
    this.updateFlightDirector(aircraft, attitude, airspeed, altitude);
  }

  private updateFlightDirector(
    aircraft: Aircraft,
    attitude: { pitch: number; roll: number },
    airspeed: number,
    altitude: number
  ): void {
    const ladderOffset = THREE.MathUtils.clamp(attitude.pitch, -35, 35) * 4.8;
    this.attitude.setAttribute(
      "transform",
      `translate(500 310) rotate(${-attitude.roll.toFixed(2)}) translate(0 ${ladderOffset.toFixed(2)})`
    );

    const commandX = aircraft.flight.state.command.roll * 72;
    const commandY = -aircraft.flight.state.command.pitch * 48;
    this.command.setAttribute(
      "transform",
      `translate(${commandX.toFixed(2)} ${commandY.toFixed(2)})`
    );

    this.pitchReadout.textContent = `P ${Math.round(attitude.pitch)}`;
    this.rollReadout.textContent = `R ${Math.round(attitude.roll)}`;
    this.speedTape.replaceChildren(...this.createTapeMarks(airspeed, 166, 168, "speed"));
    this.altitudeTape.replaceChildren(...this.createTapeMarks(altitude, 834, 168, "altitude"));
  }

  private buildPitchLadder(): void {
    const horizon = this.createSvgElement("path");
    horizon.setAttribute("d", "M-260 0 L-52 0 M52 0 L260 0");
    horizon.classList.add("fd-horizon");
    this.ladder.append(horizon);

    for (let pitch = -30; pitch <= 30; pitch += 5) {
      if (pitch === 0) {
        continue;
      }

      const y = -pitch * 4.8;
      const width = pitch % 10 === 0 ? 116 : 74;
      const line = this.createSvgElement("path");
      line.setAttribute("d", `M${-width} ${y} L${-24} ${y} M24 ${y} L${width} ${y}`);
      this.ladder.append(line);

      const left = this.createSvgElement("text");
      const right = this.createSvgElement("text");
      left.setAttribute("x", `${-width - 24}`);
      left.setAttribute("y", `${y + 4}`);
      left.setAttribute("text-anchor", "middle");
      right.setAttribute("x", `${width + 24}`);
      right.setAttribute("y", `${y + 4}`);
      right.setAttribute("text-anchor", "middle");
      left.textContent = `${Math.abs(pitch)}`;
      right.textContent = `${Math.abs(pitch)}`;
      this.ladder.append(left, right);
    }
  }

  private buildRollScale(): void {
    const arc = this.createSvgElement("path");
    arc.setAttribute("d", "M365 184 A170 170 0 0 1 635 184");
    arc.classList.add("fd-soft");
    this.rollScale.append(arc);

    for (const degree of [-60, -45, -30, -15, 0, 15, 30, 45, 60]) {
      const angle = THREE.MathUtils.degToRad(degree - 90);
      const outer = 170;
      const inner = degree % 30 === 0 ? 150 : 158;
      const x1 = 500 + Math.cos(angle) * outer;
      const y1 = 310 + Math.sin(angle) * outer;
      const x2 = 500 + Math.cos(angle) * inner;
      const y2 = 310 + Math.sin(angle) * inner;
      const tick = this.createSvgElement("path");
      tick.setAttribute("d", `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`);
      this.rollScale.append(tick);

      if (degree % 30 === 0) {
        const label = this.createSvgElement("text");
        label.setAttribute("x", `${(500 + Math.cos(angle) * 132).toFixed(1)}`);
        label.setAttribute("y", `${(310 + Math.sin(angle) * 132 + 5).toFixed(1)}`);
        label.setAttribute("text-anchor", "middle");
        label.textContent = `${Math.abs(degree)}`;
        this.rollScale.append(label);
      }
    }
  }

  private createTapeMarks(value: number, x: number, y: number, kind: "speed" | "altitude"): SVGElement[] {
    const group = this.createSvgElement("g");
    const box = this.createSvgElement("path");
    const text = this.createSvgElement("text");
    const step = kind === "speed" ? 20 : 50;
    const base = Math.round(value / step) * step;
    const elements: SVGElement[] = [];

    for (let offset = -2; offset <= 2; offset += 1) {
      const markValue = Math.max(0, base + offset * step);
      const markY = y + 142 - offset * 47;
      const tick = this.createSvgElement("path");
      tick.setAttribute("d", `M${x} ${markY} L${kind === "speed" ? x - 42 : x + 42} ${markY}`);
      tick.classList.add("fd-soft");

      const label = this.createSvgElement("text");
      label.setAttribute("x", `${kind === "speed" ? x - 52 : x + 52}`);
      label.setAttribute("y", `${markY + 5}`);
      label.setAttribute("text-anchor", kind === "speed" ? "end" : "start");
      label.textContent = `${markValue}`;
      elements.push(tick, label);
    }

    box.setAttribute(
      "d",
      kind === "speed"
        ? `M${x - 72} ${y + 126} L${x - 16} ${y + 126} L${x} ${y + 142} L${x - 16} ${y + 158} L${x - 72} ${y + 158} Z`
        : `M${x + 72} ${y + 126} L${x + 16} ${y + 126} L${x} ${y + 142} L${x + 16} ${y + 158} L${x + 72} ${y + 158} Z`
    );
    box.classList.add("fd-box");

    text.setAttribute("x", `${kind === "speed" ? x - 44 : x + 44}`);
    text.setAttribute("y", `${y + 150}`);
    text.setAttribute("text-anchor", "middle");
    text.textContent = `${value}`;
    group.append(box, text);
    elements.push(group);

    return elements;
  }

  private getAttitude(object: THREE.Object3D): { pitch: number; roll: number } {
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(object.quaternion).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(object.quaternion).normalize();
    const pitch = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(forward.y, -1, 1)));
    const roll = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(right.y, -1, 1)));

    return { pitch, roll };
  }

  private getElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Missing HUD element #${id}`);
    }
    return element;
  }

  private getSvgElement(id: string): SVGElement {
    const element = document.getElementById(id);
    if (!(element instanceof SVGElement)) {
      throw new Error(`Missing SVG HUD element #${id}`);
    }
    return element;
  }

  private createSvgElement<K extends keyof SVGElementTagNameMap>(tagName: K): SVGElementTagNameMap[K] {
    return document.createElementNS("http://www.w3.org/2000/svg", tagName);
  }
}

const THREE_RAD_TO_DEG = 180 / Math.PI;
