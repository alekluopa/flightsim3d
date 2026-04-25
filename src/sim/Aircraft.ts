import * as THREE from "three";
import type { AircraftDefinition, MapDefinition } from "./defs";
import { FlightModel } from "./FlightModel";
import type { Input } from "./Input";

export class Aircraft {
  readonly group = new THREE.Group();
  readonly flight: FlightModel;

  private readonly gearGroup = new THREE.Group();
  private readonly propeller = new THREE.Group();

  constructor(private readonly definition: AircraftDefinition) {
    this.flight = new FlightModel(definition);
    this.group.name = definition.name;
    this.group.add(this.createMesh());
  }

  reset(map: MapDefinition): void {
    const [x, y, z] = map.spawn.position;
    this.group.position.set(x, y, z);
    this.group.rotation.set(0, map.spawn.yaw, 0);
    this.flight.reset(map.spawn.throttle);
  }

  update(input: Input, dt: number): void {
    this.flight.update(input, this.group, dt);
    this.gearGroup.visible = this.flight.state.gearDown;
    this.propeller.rotation.z += (0.35 + this.flight.state.throttle * 1.4) * dt * 34;
  }

  private createMesh(): THREE.Group {
    const root = new THREE.Group();
    const colors = this.definition.colors;
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: colors.body, roughness: 0.75 });
    const wingMaterial = new THREE.MeshStandardMaterial({ color: colors.wing, roughness: 0.82 });
    const accentMaterial = new THREE.MeshStandardMaterial({ color: colors.accent, roughness: 0.68 });
    const canopyMaterial = new THREE.MeshStandardMaterial({
      color: colors.canopy,
      roughness: 0.38,
      metalness: 0.05
    });
    const gearMaterial = new THREE.MeshStandardMaterial({ color: colors.gear, roughness: 0.9 });

    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.45, 8.2), bodyMaterial);
    fuselage.castShadow = true;
    root.add(fuselage);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.5, 5), accentMaterial);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 4.85;
    nose.castShadow = true;
    root.add(nose);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 1.8), canopyMaterial);
    canopy.position.set(0, 0.92, 1.05);
    canopy.castShadow = true;
    root.add(canopy);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.18, 2.05), wingMaterial);
    wing.position.set(0, -0.02, 0.25);
    wing.castShadow = true;
    root.add(wing);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 1.2), wingMaterial);
    tail.position.set(0, 0.34, -3.55);
    tail.castShadow = true;
    root.add(tail);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 1.25), accentMaterial);
    fin.position.set(0, 1.12, -3.65);
    fin.castShadow = true;
    root.add(fin);

    const propBladeA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 0.08), gearMaterial);
    const propBladeB = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 0.08), gearMaterial);
    this.propeller.position.z = 5.7;
    this.propeller.add(propBladeA, propBladeB);
    root.add(this.propeller);

    this.createLandingGear(gearMaterial);
    root.add(this.gearGroup);

    return root;
  }

  private createLandingGear(material: THREE.Material): void {
    const strutGeometry = new THREE.BoxGeometry(0.12, 0.8, 0.12);
    const wheelGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.25);

    for (const x of [-1.25, 1.25]) {
      const strut = new THREE.Mesh(strutGeometry, material);
      strut.position.set(x, -0.82, 0.72);
      const wheel = new THREE.Mesh(wheelGeometry, material);
      wheel.position.set(x, -1.28, 0.72);
      wheel.rotation.z = Math.PI / 2;
      this.gearGroup.add(strut, wheel);
    }

    const noseStrut = new THREE.Mesh(strutGeometry, material);
    noseStrut.position.set(0, -0.84, 3.3);
    const noseWheel = new THREE.Mesh(wheelGeometry, material);
    noseWheel.position.set(0, -1.3, 3.3);
    noseWheel.rotation.z = Math.PI / 2;
    this.gearGroup.add(noseStrut, noseWheel);
  }
}
