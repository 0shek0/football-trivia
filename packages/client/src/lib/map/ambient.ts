import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  Object3D,
} from 'three';
import { Mesher } from './geometry';
import type { MapTile } from './types';

// Scenery in the sea around the island: boats, a lighthouse, buoys, islets and gulls.
// It only decorates; nothing here depends on the game.

const SQRT3 = Math.sqrt(3);
const POP_MS = 520;
const NEIGHBORS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]] as const;

// --- Shapes ---

interface Section {
  x: number;
  w: number;
  top: number;
}

// A boat hull with its bow along +x, sitting on the waterline at y = 0.
function hull(m: Mesher, sections: Section[], color: string, trim: string, inside: string, decked: boolean) {
  const bottom = -0.05;
  const band = 0.035;
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i];
    const b = sections[i + 1];
    for (const s of [1, -1]) {
      m.quad([a.x, a.top, a.w * s], [b.x, b.top, b.w * s], [b.x, b.top - band, b.w * s], [a.x, a.top - band, a.w * s], trim);
      m.quad([a.x, a.top - band, a.w * s], [b.x, b.top - band, b.w * s], [b.x, bottom, b.w * 0.55 * s], [a.x, bottom, a.w * 0.55 * s], color);
    }
    m.quad([a.x, bottom, -a.w * 0.55], [b.x, bottom, -b.w * 0.55], [b.x, bottom, b.w * 0.55], [a.x, bottom, a.w * 0.55], color, 0.7);
    const y = decked ? Math.min(a.top, b.top) - 0.012 : 0.02;
    const k = decked ? 1 : 0.8;
    m.quad([a.x, y, -a.w * k], [b.x, y, -b.w * k], [b.x, y, b.w * k], [a.x, y, a.w * k], inside);
  }
  const s = sections[0];
  m.quad([s.x, s.top, -s.w], [s.x, s.top, s.w], [s.x, bottom, s.w * 0.55], [s.x, bottom, -s.w * 0.55], color, 0.9);
}

const ROWBOAT: Section[] = [
  { x: -0.3, w: 0.11, top: 0.1 },
  { x: -0.02, w: 0.15, top: 0.085 },
  { x: 0.2, w: 0.11, top: 0.1 },
  { x: 0.34, w: 0, top: 0.15 },
];

function rowboatGeometry(color: string, rower: boolean): BufferGeometry {
  const m = new Mesher();
  hull(m, ROWBOAT, color, '#f4efe4', '#c8935a', false);
  m.box(-0.2, 0.02, -0.1, -0.12, 0.065, 0.1, '#a8763f');
  m.box(0.08, 0.02, -0.12, 0.14, 0.065, 0.12, '#a8763f');
  if (rower) {
    // Rowers face the stern.
    m.box(-0.06, 0.06, -0.055, 0.02, 0.2, 0.055, '#f2c14e');
    m.box(-0.045, 0.2, -0.035, 0.015, 0.26, 0.035, '#f0c8a0');
    m.box(-0.05, 0.255, -0.04, 0.02, 0.28, 0.04, '#3a4654');
  }
  return m.build();
}

// One oar, pivoting at the oarlock, reaching out along +z.
function oarGeometry(): BufferGeometry {
  const m = new Mesher();
  m.box(-0.008, -0.008, -0.06, 0.008, 0.008, 0.36, '#d9a56a');
  m.box(-0.03, -0.005, 0.28, 0.03, 0.005, 0.42, '#d9a56a');
  return m.build();
}

function sailboatGeometry(): BufferGeometry {
  const m = new Mesher();
  hull(
    m,
    [
      { x: -0.42, w: 0.14, top: 0.12 },
      { x: -0.1, w: 0.19, top: 0.11 },
      { x: 0.25, w: 0.15, top: 0.12 },
      { x: 0.5, w: 0, top: 0.18 },
    ],
    '#f7f7f2',
    '#2f6f9f',
    '#c8935a',
    true,
  );
  m.at(0.05, 0.1, 0);
  m.ring(5, 0.022, 0, 0.016, 1.05, '#7a5230');
  m.reset();
  m.box(-0.38, 0.17, -0.012, 0.07, 0.2, 0.012, '#7a5230');
  m.tri([0.06, 0.2, 0], [0.06, 1.12, 0], [-0.37, 0.21, 0], '#fbf6ea');
  m.tri([0.09, 0.21, 0], [0.09, 0.96, 0], [0.47, 0.19, 0], '#efe6d2');
  m.tri([0.05, 1.08, 0], [0.05, 1.15, 0], [-0.1, 1.115, 0], '#e0443a');
  return m.build();
}

function lighthouseGeometry(): BufferGeometry {
  const m = new Mesher();
  // The rock it stands on
  m.ring(7, 0.66, -0.2, 0.56, 0.06, '#8d97a3');
  m.ring(7, 0.56, 0.06, 0.44, 0.14, '#a9b2bc');
  m.cap(7, 0.44, 0.14, '#5cb85c', [1, 0.94, 1.05, 0.97]);
  m.at(0.42, 0, 0.26, 1, 0.5);
  m.ring(5, 0.42, -0.2, 0.26, 0.32, '#97a1ab');
  m.ring(5, 0.26, 0.32, 0.05, 0.46, '#b7c0c8');
  m.reset();
  // The striped tower
  const stripes = ['#ffffff', '#e0443a', '#ffffff', '#e0443a'];
  const radii = [0.21, 0.195, 0.18, 0.165, 0.15];
  stripes.forEach((c, i) => m.ring(8, radii[i], 0.14 + i * 0.27, radii[i + 1], 0.14 + (i + 1) * 0.27, c));
  m.box(-0.05, 0.14, 0.17, 0.05, 0.3, 0.2, '#3a4654');
  // Gallery, lamp room roof and cap
  m.ring(8, 0.23, 1.22, 0.23, 1.27, '#39424e');
  m.cap(8, 0.23, 1.27, '#39424e');
  m.ring(8, 0.17, 1.43, 0.17, 1.46, '#39424e');
  m.cone(8, 0.17, 1.46, 1.66, '#e0443a');
  m.at(0, 1.66, 0);
  m.ring(6, 0.03, 0, 0.03, 0.05, '#39424e');
  return m.build();
}

// The glass lamp room, drawn unlit so it glows.
function lampGeometry(): BufferGeometry {
  const m = new Mesher();
  m.ring(8, 0.12, 1.27, 0.12, 1.43, '#ffe27a');
  return m.build();
}

// Two light beams sweeping out from the lamp, fading to nothing at the ends.
function beamGeometry(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const glow = new Color('#fff1b0');
  const length = 2.3;
  const spread = 0.17;
  for (const dir of [0, Math.PI]) {
    const ends = [dir - spread, dir + spread].map((a) => [Math.cos(a) * length, 0, Math.sin(a) * length]);
    positions.push(0, 0, 0, ...ends[0], ...ends[1]);
    colors.push(glow.r * 0.26, glow.g * 0.26, glow.b * 0.26, 0, 0, 0, 0, 0, 0);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return g;
}

function buoyGeometry(): BufferGeometry {
  const m = new Mesher();
  m.ring(6, 0.1, -0.06, 0.13, 0.05, '#e0443a');
  m.ring(6, 0.13, 0.05, 0.08, 0.15, '#ffffff');
  m.ring(6, 0.08, 0.15, 0.05, 0.25, '#e0443a');
  m.ring(6, 0.05, 0.25, 0.025, 0.3, '#ffffff');
  m.at(0, 0.3, 0);
  m.ring(5, 0.03, 0, 0.0, 0.05, '#ffe27a');
  return m.build();
}

function palmIsletGeometry(): BufferGeometry {
  const m = new Mesher();
  m.ring(7, 0.55, -0.18, 0.46, 0.05, '#e3cb8c');
  m.cap(7, 0.46, 0.05, '#f1dfaa', [1, 0.96, 1.03]);
  // A leaning trunk
  for (let i = 0; i < 5; i++) {
    m.at(0.016 * i * i, 0.05 + i * 0.14, 0);
    m.ring(5, 0.05 - i * 0.004, 0, 0.046 - i * 0.004, 0.15, i % 2 ? '#8a6038' : '#7a5230');
  }
  m.reset();
  const tx = 0.27;
  const ty = 0.76;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    const tip: [number, number, number] = [tx + Math.cos(a) * 0.44, ty - 0.16, Math.sin(a) * 0.44];
    const mid = (o: number): [number, number, number] => [tx + Math.cos(a + o) * 0.2, ty + 0.05, Math.sin(a + o) * 0.2];
    m.tri([tx, ty, 0], mid(-0.3), tip, '#3fa858');
    m.tri([tx, ty, 0], tip, mid(0.3), '#2f8a48');
  }
  m.at(tx - 0.03, ty - 0.06, 0.04);
  m.ring(5, 0.035, -0.03, 0.035, 0.03, '#7a5230');
  return m.build();
}

function rockOutcropGeometry(): BufferGeometry {
  const m = new Mesher();
  const rock = (x: number, z: number, s: number) => {
    m.at(x, -0.12, z, x * 5 + z, s);
    m.ring(5, 0.32, 0, 0.22, 0.3, '#7d8794');
    m.ring(5, 0.22, 0.3, 0.06, 0.46, '#a3adb7');
  };
  rock(0, 0, 1);
  rock(0.32, 0.14, 0.62);
  rock(-0.24, 0.22, 0.5);
  return m.build();
}

// A gull flying along +x. Scaling it on y flaps the wings.
function gullGeometry(): BufferGeometry {
  const m = new Mesher();
  m.box(-0.07, -0.016, -0.022, 0.08, 0.016, 0.022, '#ffffff');
  m.box(0.08, -0.008, -0.008, 0.11, 0.004, 0.008, '#f2c14e');
  for (const s of [1, -1]) {
    m.tri([-0.04, 0, 0.02 * s], [0.05, 0, 0.02 * s], [0.0, 0.06, 0.17 * s], '#f4f7fa');
    m.tri([0.0, 0.06, 0.17 * s], [0.03, 0.06, 0.16 * s], [-0.03, 0.04, 0.28 * s], '#4a5563');
  }
  return m.build();
}

function foamDiscGeometry(): BufferGeometry {
  const m = new Mesher();
  m.cap(10, 1, 0, '#bfeaf4');
  return m.build();
}

// --- Placement ---

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Cell {
  q: number;
  r: number;
  x: number;
  z: number;
  dist: number; // steps from the nearest land
  out: [number, number]; // unit vector pointing away from the land
}

type Motion =
  | { kind: 'still' }
  | { kind: 'bob'; amount: number }
  | { kind: 'row'; cx: number; cz: number; radius: number; oars: [Object3D, Object3D] }
  | { kind: 'sail'; cx: number; cz: number; rx: number; rz: number }
  | { kind: 'gull'; cx: number; cz: number; radius: number; height: number; speed: number };

interface Prop {
  obj: Object3D;
  size: number;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  appear: number;
  motion: Motion;
}

const easeOutBack = (t: number) => {
  const c = 1.70158;
  const p = t - 1;
  return 1 + (c + 1) * p * p * p + c * p * p;
};

export class Ambient {
  readonly group = new Group();
  private props: Prop[] = [];
  private beam: Object3D | null = null;
  private still = false;

  private lit = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private unlit = new MeshBasicMaterial({ vertexColors: true });
  private glow = new MeshBasicMaterial({
    vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
  });
  private geo = {
    rowboatRed: rowboatGeometry('#d8553f', true),
    rowboatBlue: rowboatGeometry('#3f86c4', false),
    oar: oarGeometry(),
    sailboat: sailboatGeometry(),
    lighthouse: lighthouseGeometry(),
    lamp: lampGeometry(),
    beam: beamGeometry(),
    buoy: buoyGeometry(),
    palm: palmIsletGeometry(),
    rocks: rockOutcropGeometry(),
    gull: gullGeometry(),
    foam: foamDiscGeometry(),
  };

  constructor(private waterY: number) {}

  // Places scenery in the open sea around these tiles. `appear` is when it starts popping in.
  // On a tall screen the island fills the width, so the lighthouse goes behind it rather than beside it.
  build(tiles: MapTile[], appear: number, tall: boolean) {
    this.group.clear();
    this.props = [];
    this.beam = null;
    this.still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (tiles.length === 0) return;

    let seed = 17;
    for (const t of tiles) seed = Math.imul(seed ^ (t.q * 73856093) ^ (t.r * 19349663), 2654435761);
    const rng = mulberry32(seed);
    const pickFrom = <T>(items: T[]) => items[Math.floor(rng() * items.length)];

    const sea = this.openSea(tiles);
    const centerX = tiles.reduce((s, t) => s + SQRT3 * (t.q + t.r / 2), 0) / tiles.length;
    const centerZ = tiles.reduce((s, t) => s + 1.5 * t.r, 0) / tiles.length;
    const blocked = new Set<string>();
    const key = (q: number, r: number) => `${q},${r}`;
    const free = (dist: number) => sea.filter((c) => c.dist === dist && !blocked.has(key(c.q, c.r)));
    const take = (c: Cell | undefined) => {
      if (!c) return undefined;
      blocked.add(key(c.q, c.r));
      for (const [dq, dr] of NEIGHBORS) blocked.add(key(c.q + dq, c.r + dr));
      return c;
    };
    // Prefer cells in a direction from the island, so tall things stand behind or beside it rather than in front.
    const toward = (cells: Cell[], dx: number, dz: number) => {
      const len = Math.hypot(dx, dz);
      let best: Cell | undefined;
      let score = -Infinity;
      for (const c of cells) {
        const vx = c.x - centerX;
        const vz = c.z - centerZ;
        const s = (vx * dx + vz * dz) / (Math.hypot(vx, vz) * len || 1) + rng() * 0.25;
        if (s > score) {
          score = s;
          best = c;
        }
      }
      return best;
    };
    const side = rng() < 0.5 ? -1 : 1;
    let order = 0;
    const add = (obj: Object3D, size: number, x: number, z: number, motion: Motion, yaw = rng() * Math.PI * 2) => {
      obj.rotation.order = 'YXZ';
      this.group.add(obj);
      const prop: Prop = { obj, size, x, z, yaw, phase: rng() * Math.PI * 2, appear: appear + order++ * 90, motion };
      this.props.push(prop);
      return prop;
    };
    const mesh = (geo: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial = this.lit) => new Mesh(geo, material);
    const at = (c: Cell, push: number): [number, number] => [c.x + c.out[0] * push, c.z + c.out[1] * push];
    const withFoam = (obj: Object3D, radius: number) => {
      const foam = mesh(this.geo.foam, this.unlit);
      foam.scale.set(radius, 1, radius);
      foam.position.y = 0.012;
      obj.add(foam);
      return obj;
    };

    // The lighthouse, on a rock just off the island, never in front of it so it hides no land.
    const lh = take(toward(free(1), side, tall ? -1.3 : -0.15)) ?? take(pickFrom(free(2)));
    if (lh) {
      const [x, z] = at(lh, 0.75);
      const g = new Group();
      g.add(mesh(this.geo.lighthouse), mesh(this.geo.lamp, this.unlit));
      const beam = mesh(this.geo.beam, this.glow);
      beam.position.y = 1.35;
      g.add(beam);
      this.beam = beam;
      add(withFoam(g, 0.78), 1.35, x, z, { kind: 'still' }, 0);
      for (let i = 0; i < 2; i++) {
        add(mesh(this.geo.gull), 1.4, x, z, {
          kind: 'gull', cx: x, cz: z, radius: 0.9 + i * 0.4, height: 2.5 + i * 0.35, speed: (i ? -0.55 : 0.7),
        });
      }
    }

    // A palm islet and some rocks further out, towards the front corners.
    const palm = take(toward(free(2), -side, 1)) ?? take(pickFrom(free(2)));
    if (palm) add(withFoam(mesh(this.geo.palm), 0.66), 1.25, ...at(palm, 0.3), { kind: 'still' });
    const rocks = take(toward(free(2), side, 0.6)) ?? take(pickFrom(free(3)));
    if (rocks) add(withFoam(mesh(this.geo.rocks), 0.58), 1.2, ...at(rocks, 0.2), { kind: 'still' });

    // A rower going round in slow circles, and a boat at anchor.
    const rowing = take(toward(free(2), -side, -0.4)) ?? take(pickFrom(free(2)));
    if (rowing) {
      const g = new Group();
      g.add(mesh(this.geo.rowboatRed));
      const oars: Object3D[] = [];
      for (const s of [1, -1]) {
        const oar = mesh(this.geo.oar);
        oar.position.set(-0.02, 0.09, 0.15 * s);
        oar.scale.z = s;
        g.add(oar);
        oars.push(oar);
      }
      const [x, z] = at(rowing, 0.2);
      add(g, 1.5, x, z, { kind: 'row', cx: x, cz: z, radius: 0.5, oars: oars as [Object3D, Object3D] });
    }
    const moored = take(pickFrom(free(1)));
    if (moored) add(mesh(this.geo.rowboatBlue), 1.5, ...at(moored, 0.45), { kind: 'bob', amount: 1 });

    // Buoys
    for (let i = 0; i < 3; i++) {
      const c = take(pickFrom(free(i === 2 ? 2 : 1)));
      if (c) add(withFoam(mesh(this.geo.buoy), 0.2), 1.4, ...at(c, 0.5), { kind: 'bob', amount: 1.5 });
    }

    // A sailboat on a slow lap of the whole island, outside everything else so it never sails through it.
    let rx = 0;
    let rz = 0;
    for (const t of tiles) {
      rx = Math.max(rx, Math.abs(SQRT3 * (t.q + t.r / 2) - centerX));
      rz = Math.max(rz, Math.abs(1.5 * t.r - centerZ));
    }
    rx += 1.5;
    rz += 1.5;
    let reach = 1;
    for (const p of this.props) {
      if (p.motion.kind === 'gull') continue;
      const extra = p.motion.kind === 'row' ? p.motion.radius : 0;
      reach = Math.max(reach, Math.hypot((p.x - centerX) / rx, (p.z - centerZ) / rz) + extra / Math.min(rx, rz));
    }
    rx = rx * reach + 1.4;
    rz = rz * reach + 1.4;
    add(mesh(this.geo.sailboat), 1.4, centerX, centerZ, { kind: 'sail', cx: centerX, cz: centerZ, rx, rz });

    this.step(performance.now());
  }

  // Moves everything to where it is at `now`. Returns 2 while popping in (needs every frame),
  // 1 while it just drifts (a low frame rate is enough), and 0 when nothing moves.
  step(now: number): 0 | 1 | 2 {
    if (this.props.length === 0) return 0;
    const t = this.still ? 0 : now / 1000;
    let popping = false;
    for (const p of this.props) {
      const raw = this.still ? 1 : (now - p.appear) / POP_MS;
      if (raw < 1) popping = true;
      const pop = raw <= 0 ? 0.001 : raw >= 1 ? 1 : Math.max(0.001, easeOutBack(raw));
      const o = p.obj;
      const ph = p.phase;
      let x = p.x;
      let z = p.z;
      let y = this.waterY;
      let yaw = p.yaw;
      let roll = 0;
      let pitch = 0;
      let flap = 1;
      const m = p.motion;
      switch (m.kind) {
        case 'still':
          break;
        case 'bob':
          y += Math.sin(t * 1.6 + ph) * 0.022 * m.amount;
          roll = Math.sin(t * 1.3 + ph) * 0.05 * m.amount;
          pitch = Math.cos(t * 1.1 + ph) * 0.04 * m.amount;
          yaw += Math.sin(t * 0.21 + ph) * 0.25;
          break;
        case 'row': {
          const stroke = t * 2.4 + ph;
          const a = ph + t * 0.16 + Math.sin(stroke) * 0.012;
          x = m.cx + Math.cos(a) * m.radius;
          z = m.cz + Math.sin(a) * m.radius;
          yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
          y += Math.sin(t * 1.7 + ph) * 0.018;
          roll = Math.sin(t * 1.2 + ph) * 0.04;
          const sweep = Math.sin(stroke) * 0.5;
          const droop = 0.32 - Math.cos(stroke) * 0.14;
          m.oars[0].rotation.set(droop, sweep, 0);
          m.oars[1].rotation.set(-droop, -sweep, 0);
          break;
        }
        case 'sail': {
          const a = ph + t * 0.028;
          x = m.cx + Math.cos(a) * m.rx;
          z = m.cz + Math.sin(a) * m.rz;
          yaw = Math.atan2(-Math.cos(a) * m.rz, -Math.sin(a) * m.rx);
          y += Math.sin(t * 1.4 + ph) * 0.02;
          roll = -0.1 + Math.sin(t * 1.1 + ph) * 0.04;
          pitch = Math.cos(t * 1.4 + ph) * 0.03;
          break;
        }
        case 'gull': {
          const a = ph + t * m.speed;
          x = m.cx + Math.cos(a) * m.radius;
          z = m.cz + Math.sin(a) * m.radius;
          y += m.height + Math.sin(t * 0.8 + ph) * 0.12;
          const dir = Math.sign(m.speed);
          yaw = Math.atan2(-Math.cos(a) * dir, -Math.sin(a) * dir);
          roll = 0.35 * dir;
          // Flap for a while, then glide.
          const beat = Math.sin(t * 0.9 + ph) > -0.2;
          flap = beat ? Math.sin(t * 10 + ph) * 1.1 + 0.3 : 0.6;
          break;
        }
      }
      o.position.set(x, y, z);
      // Bows and beaks point along +x, so rolling is about x and pitching about z.
      o.rotation.set(roll, yaw, pitch);
      const s = pop * p.size;
      o.scale.set(s, s * flap, s);
    }
    if (this.beam) this.beam.rotation.y = this.still ? 0.6 : t * 0.75;
    if (this.still) return 0;
    return popping ? 2 : 1;
  }

  // Water cells reachable from the open sea (not lakes inside the island), up to 3 steps from land.
  private openSea(tiles: MapTile[]): Cell[] {
    const key = (q: number, r: number) => `${q},${r}`;
    const land = new Set(tiles.map((t) => key(t.q, t.r)));
    const reach = Math.max(...tiles.map((t) => (Math.abs(t.q) + Math.abs(t.q + t.r) + Math.abs(t.r)) / 2)) + 4;
    const inside = (q: number, r: number) => (Math.abs(q) + Math.abs(q + r) + Math.abs(r)) / 2 <= reach;

    const dist = new Map<string, number>();
    let frontier = tiles.map((t) => [t.q, t.r] as [number, number]);
    for (const [q, r] of frontier) dist.set(key(q, r), 0);
    for (let d = 1; d <= 3; d++) {
      const next: [number, number][] = [];
      for (const [q, r] of frontier) {
        for (const [dq, dr] of NEIGHBORS) {
          const nq = q + dq;
          const nr = r + dr;
          if (!inside(nq, nr) || dist.has(key(nq, nr))) continue;
          dist.set(key(nq, nr), d);
          next.push([nq, nr]);
        }
      }
      frontier = next;
    }

    // Flood the sea from the outer edge; water it can't reach is a lake.
    const open = new Set<string>();
    const stack: [number, number][] = [[reach, 0]];
    open.add(key(reach, 0));
    while (stack.length) {
      const [q, r] = stack.pop()!;
      for (const [dq, dr] of NEIGHBORS) {
        const nq = q + dq;
        const nr = r + dr;
        const k = key(nq, nr);
        if (!inside(nq, nr) || open.has(k) || land.has(k)) continue;
        open.add(k);
        stack.push([nq, nr]);
      }
    }

    const cells: Cell[] = [];
    for (const [k, d] of dist) {
      if (d === 0 || !open.has(k)) continue;
      const [q, r] = k.split(',').map(Number);
      const x = SQRT3 * (q + r / 2);
      const z = 1.5 * r;
      // Point away from the neighbouring land, or from the nearer land when there is none next to it.
      let ox = 0;
      let oz = 0;
      for (const [dq, dr] of NEIGHBORS) {
        const nd = dist.get(key(q + dq, r + dr));
        if (nd !== undefined && nd < d) {
          ox -= SQRT3 * (dq + dr / 2);
          oz -= 1.5 * dr;
        }
      }
      const len = Math.hypot(ox, oz) || 1;
      cells.push({ q, r, x, z, dist: d, out: [ox / len, oz / len] });
    }
    return cells;
  }
}
