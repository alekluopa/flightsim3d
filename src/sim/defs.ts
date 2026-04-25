import * as THREE from "three";

export type AircraftDefinition = {
  id: string;
  name: string;
  mass: number;
  maxThrust: number;
  lift: number;
  drag: number;
  turnRate: {
    roll: number;
    pitch: number;
    yaw: number;
  };
  colors: {
    body: number;
    wing: number;
    accent: number;
    canopy: number;
    gear: number;
  };
};

export type CheckpointDefinition = {
  id: string;
  position: THREE.Vector3Tuple;
  radius: number;
};

export type LandmarkDefinition = {
  kind: "tower" | "hangar" | "blocks" | "bridge";
  position: THREE.Vector3Tuple;
  rotationY?: number;
  scale?: THREE.Vector3Tuple;
};

export type MapDefinition = {
  id: string;
  name: string;
  spawn: {
    position: THREE.Vector3Tuple;
    yaw: number;
    throttle: number;
  };
  boundsRadius: number;
  checkpoints: CheckpointDefinition[];
  landmarks: LandmarkDefinition[];
};

export const trainerAircraft: AircraftDefinition = {
  id: "sky-trainer",
  name: "Sky Trainer",
  mass: 900,
  maxThrust: 32,
  lift: 0.72,
  drag: 0.018,
  turnRate: {
    roll: 1.95,
    pitch: 1.18,
    yaw: 0.72
  },
  colors: {
    body: 0xf2f5f7,
    wing: 0xd8e2ea,
    accent: 0xff5a2f,
    canopy: 0x162e44,
    gear: 0x2c3037
  }
};

export const islandRange: MapDefinition = {
  id: "island-range",
  name: "Island Test Range",
  spawn: {
    position: [0, 16, -210],
    yaw: 0,
    throttle: 0.62
  },
  boundsRadius: 1450,
  checkpoints: [
    { id: "harbor-climb", position: [0, 82, 90], radius: 22 },
    { id: "east-ridge", position: [260, 132, 310], radius: 26 },
    { id: "north-turn", position: [40, 176, 610], radius: 30 },
    { id: "west-valley", position: [-330, 118, 280], radius: 26 },
    { id: "runway-pass", position: [-42, 48, -75], radius: 22 }
  ],
  landmarks: [
    { kind: "hangar", position: [-85, 4, -185], rotationY: 0.12, scale: [1, 1, 1] },
    { kind: "tower", position: [82, 4, -142], scale: [1, 1.1, 1] },
    { kind: "blocks", position: [185, 5, 45], rotationY: -0.22, scale: [1, 1, 1] },
    { kind: "bridge", position: [-210, 7, 110], rotationY: 0.72, scale: [1, 1, 1] }
  ]
};
