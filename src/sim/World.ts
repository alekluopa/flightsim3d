import * as THREE from "three";
import type { CheckpointDefinition, LandmarkDefinition, MapDefinition } from "./defs";

export class World {
  readonly group = new THREE.Group();
  readonly checkpoints: Checkpoint[] = [];

  private readonly groundObjects: THREE.Object3D[] = [];

  constructor(readonly definition: MapDefinition) {
    this.group.name = definition.name;
    this.createTerrain();
    this.createRunway();
    this.createLandmarks(definition.landmarks);
    this.createCheckpoints(definition.checkpoints);
  }

  getGroundHeight(position: THREE.Vector3): number {
    const distance = Math.hypot(position.x * 0.82, position.z * 0.72);
    if (distance > 620) {
      return -1.2;
    }

    const ridge =
      Math.sin(position.x * 0.016) * 3.5 +
      Math.cos(position.z * 0.012) * 4 +
      Math.sin((position.x + position.z) * 0.008) * 5;
    const hill = Math.max(0, 44 - Math.hypot(position.x - 260, position.z - 330) * 0.08);
    const runwayFlatten = Math.abs(position.x) < 55 && position.z > -320 && position.z < 120;

    return runwayFlatten ? 0 : Math.max(0, ridge + hill);
  }

  checkRings(position: THREE.Vector3): void {
    for (const checkpoint of this.checkpoints) {
      if (!checkpoint.complete && checkpoint.position.distanceTo(position) <= checkpoint.radius) {
        checkpoint.complete = true;
        checkpoint.mesh.material = checkpoint.completeMaterial;
      }
    }
  }

  resetCheckpoints(): void {
    for (const checkpoint of this.checkpoints) {
      checkpoint.complete = false;
      checkpoint.mesh.material = checkpoint.activeMaterial;
    }
  }

  getCompletedCheckpointCount(): number {
    return this.checkpoints.filter((checkpoint) => checkpoint.complete).length;
  }

  private createTerrain(): void {
    const oceanMaterial = new THREE.MeshStandardMaterial({
      color: 0x257ca3,
      roughness: 0.55,
      metalness: 0.05
    });
    const ocean = new THREE.Mesh(new THREE.CircleGeometry(2200, 64), oceanMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -1.6;
    ocean.receiveShadow = true;
    this.group.add(ocean);

    const islandShape = new THREE.Shape();
    const points = [
      [-480, -520],
      [-620, -160],
      [-500, 250],
      [-260, 560],
      [80, 660],
      [430, 500],
      [620, 130],
      [530, -260],
      [220, -530],
      [-120, -650]
    ];
    islandShape.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) {
      islandShape.lineTo(x, y);
    }
    islandShape.closePath();

    const island = new THREE.Mesh(
      new THREE.ShapeGeometry(islandShape),
      new THREE.MeshStandardMaterial({ color: 0x4f9b58, roughness: 0.92 })
    );
    island.rotation.x = -Math.PI / 2;
    island.receiveShadow = true;
    this.group.add(island);

    const hillMaterial = new THREE.MeshStandardMaterial({ color: 0x6dad67, roughness: 0.9 });
    this.addHill(-320, 210, 92, 22, hillMaterial);
    this.addHill(260, 330, 145, 46, hillMaterial);
    this.addHill(130, -405, 118, 28, hillMaterial);
    this.addHill(-170, 480, 110, 36, hillMaterial);
  }

  private createRunway(): void {
    const runway = new THREE.Mesh(
      new THREE.BoxGeometry(78, 0.22, 430),
      new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: 0.86 })
    );
    runway.position.set(0, 0.14, -100);
    runway.receiveShadow = true;
    this.group.add(runway);

    const stripeMaterial = new THREE.MeshBasicMaterial({ color: 0xf5f7f8 });
    for (let z = -280; z < 85; z += 44) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(5, 0.04, 22), stripeMaterial);
      stripe.position.set(0, 0.3, z);
      this.group.add(stripe);
    }
  }

  private createLandmarks(landmarks: LandmarkDefinition[]): void {
    for (const landmark of landmarks) {
      const group = new THREE.Group();
      const [x, y, z] = landmark.position;
      group.position.set(x, y, z);
      group.rotation.y = landmark.rotationY ?? 0;
      const scale = landmark.scale ?? [1, 1, 1];
      group.scale.set(scale[0], scale[1], scale[2]);

      if (landmark.kind === "tower") {
        group.add(this.box([10, 34, 10], [0, 17, 0], 0xd7d6cc));
        group.add(this.box([20, 8, 20], [0, 39, 0], 0xf2643b));
      } else if (landmark.kind === "hangar") {
        group.add(this.box([62, 18, 44], [0, 9, 0], 0xb9c4cc));
        group.add(this.box([66, 5, 48], [0, 20, 0], 0x7b8792));
      } else if (landmark.kind === "bridge") {
        group.add(this.box([128, 5, 14], [0, 7, 0], 0x8f7a62));
        group.add(this.box([8, 26, 8], [-48, 13, 0], 0x71675f));
        group.add(this.box([8, 26, 8], [48, 13, 0], 0x71675f));
      } else {
        for (let i = 0; i < 9; i += 1) {
          const bx = (i % 3) * 22 - 22;
          const bz = Math.floor(i / 3) * 22 - 22;
          const height = 12 + ((i * 11) % 28);
          group.add(this.box([14, height, 14], [bx, height / 2, bz], i % 2 ? 0xc6d0d8 : 0x9db3bf));
        }
      }

      this.group.add(group);
      this.groundObjects.push(group);
    }
  }

  private createCheckpoints(checkpoints: CheckpointDefinition[]): void {
    for (const definition of checkpoints) {
      const activeMaterial = new THREE.MeshBasicMaterial({
        color: 0xffc247,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide
      });
      const completeMaterial = new THREE.MeshBasicMaterial({
        color: 0x73f4a3,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(definition.radius, 1.4, 8, 42), activeMaterial);
      const [x, y, z] = definition.position;
      mesh.position.set(x, y, z);
      mesh.rotation.y = Math.PI / 2;
      this.group.add(mesh);
      this.checkpoints.push(
        new Checkpoint(definition.id, mesh, activeMaterial, completeMaterial, definition.radius)
      );
    }
  }

  private addHill(
    x: number,
    z: number,
    radius: number,
    height: number,
    material: THREE.Material
  ): void {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 7), material);
    hill.position.set(x, height / 2 - 1, z);
    hill.rotation.y = Math.random() * Math.PI;
    hill.castShadow = true;
    hill.receiveShadow = true;
    this.group.add(hill);
  }

  private box(size: THREE.Vector3Tuple, position: THREE.Vector3Tuple, color: number): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size[0], size[1], size[2]),
      new THREE.MeshStandardMaterial({ color, roughness: 0.86 })
    );
    mesh.position.set(position[0], position[1], position[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export class Checkpoint {
  readonly position: THREE.Vector3;
  complete = false;

  constructor(
    readonly id: string,
    readonly mesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>,
    readonly activeMaterial: THREE.MeshBasicMaterial,
    readonly completeMaterial: THREE.MeshBasicMaterial,
    readonly radius: number
  ) {
    this.position = mesh.position.clone();
  }
}
