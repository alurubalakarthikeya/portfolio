import * as THREE from "three";
import { C } from "./palette";
import { CABIN, GATE_Z, PLAZA, PLAZA_Y, POND, heightAt } from "./terrain";
import { GATE_X, LAYOUT, PASS_MAX, PASS_MIN, PATH_POINTS, RIDGE_MAX, RIDGE_MIN, blockedForScatter } from "./worldLayout";
import type { Collider, QualitySettings } from "./types";

/* ------------------------------------------------------------------ *
 * shared materials (flat shaded low-poly)
 * ------------------------------------------------------------------ */

export interface PropMaterials {
    trunk: THREE.MeshStandardMaterial;
    foliage: THREE.MeshStandardMaterial[];
    rock: THREE.MeshStandardMaterial;
    rockDeep: THREE.MeshStandardMaterial;
    bush: THREE.MeshStandardMaterial;
    wood: THREE.MeshStandardMaterial;
    woodDeep: THREE.MeshStandardMaterial;
    wall: THREE.MeshStandardMaterial;
    roof: THREE.MeshStandardMaterial;
    glow: THREE.MeshStandardMaterial;
    mint: THREE.MeshStandardMaterial;
    flame: THREE.MeshStandardMaterial;
    petal: THREE.MeshStandardMaterial;
    flowerCenter: THREE.MeshStandardMaterial;
}

function flat(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    return new THREE.MeshStandardMaterial({
        color,
        flatShading: true,
        roughness: 0.92,
        metalness: 0,
        ...extra,
    });
}

export function createMaterials(): PropMaterials {
    return {
        trunk: flat(C.wood),
        foliage: [flat(C.foliage), flat(C.foliageAlt), flat(C.foliageDeep)],
        rock: flat(C.stone),
        rockDeep: flat(C.stoneDeep),
        bush: flat(C.foliageAlt),
        wood: flat(C.wood),
        woodDeep: flat(C.woodDeep),
        wall: flat(C.offWhite, { roughness: 0.85 }),
        roof: flat(C.navyMid),
        glow: new THREE.MeshStandardMaterial({
            color: C.mintPale,
            emissive: C.mintSoft,
            emissiveIntensity: 0.75,
            flatShading: true,
        }),
        mint: flat(C.mint),
        flame: new THREE.MeshStandardMaterial({
            color: C.ember,
            emissive: C.ember,
            emissiveIntensity: 1.4,
            flatShading: true,
            transparent: true,
            opacity: 0.9,
        }),
        petal: flat(C.petal, { roughness: 0.75 }),
        flowerCenter: flat(C.mint),
    };
}

/* ------------------------------------------------------------------ *
 * tiny geometry batcher: merges many meshes into a handful of draw calls
 * ------------------------------------------------------------------ */

class Batch {
    private buckets = new Map<THREE.Material, { pos: number[]; nor: number[] }>();

    add(geo: THREE.BufferGeometry, mat: THREE.Material, matrix: THREE.Matrix4) {
        let bucket = this.buckets.get(mat);
        if (!bucket) {
            bucket = { pos: [], nor: [] };
            this.buckets.set(mat, bucket);
        }
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        g.applyMatrix4(matrix);
        const p = g.attributes.position.array as ArrayLike<number>;
        const n = g.attributes.normal.array as ArrayLike<number>;
        for (let i = 0; i < p.length; i++) bucket.pos.push(p[i]);
        for (let i = 0; i < n.length; i++) bucket.nor.push(n[i]);
        if (g !== geo) g.dispose();
    }

    build(name: string, cast = true, receive = true) {
        const group = new THREE.Group();
        group.name = name;
        for (const [mat, bucket] of this.buckets) {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.Float32BufferAttribute(bucket.pos, 3));
            geo.setAttribute("normal", new THREE.Float32BufferAttribute(bucket.nor, 3));
            geo.computeBoundingSphere();
            const mesh = new THREE.Mesh(geo, mat);
            mesh.castShadow = cast;
            mesh.receiveShadow = receive;
            group.add(mesh);
        }
        return group;
    }
}

const M = (x: number, y: number, z: number, ry = 0, s = 1, sy = s) =>
    new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
        new THREE.Vector3(s, sy, s)
    );

/* ------------------------------------------------------------------ *
 * nature
 * ------------------------------------------------------------------ */

export function buildTrees(mats: PropMaterials) {
    const batch = new Batch();
    LAYOUT.trees.forEach((spot, index) => {
        const s = spot.scale;
        const y = heightAt(spot.x, spot.z) - 0.08;
        const ry = (index * 1.7) % (Math.PI * 2);

        batch.add(
            new THREE.CylinderGeometry(0.16 * s, 0.25 * s, 1.6 * s, 5),
            mats.trunk,
            M(spot.x, y + 0.8 * s, spot.z, ry)
        );

        const foliage = mats.foliage[index % 3];
        if (spot.round) {
            batch.add(
                new THREE.IcosahedronGeometry(1.2 * s, 0),
                foliage,
                M(spot.x, y + 2.1 * s, spot.z, ry, 1, 0.86)
            );
            batch.add(
                new THREE.IcosahedronGeometry(0.78 * s, 0),
                mats.foliage[(index + 1) % 3],
                M(spot.x - 0.6 * s, y + 1.6 * s, spot.z + 0.35 * s, ry * 0.5)
            );
        } else {
            batch.add(new THREE.ConeGeometry(1.05 * s, 1.6 * s, 6), foliage, M(spot.x, y + 1.75 * s, spot.z, ry));
            batch.add(new THREE.ConeGeometry(0.82 * s, 1.35 * s, 6), foliage, M(spot.x, y + 2.5 * s, spot.z, ry + 0.5));
            batch.add(new THREE.ConeGeometry(0.56 * s, 1.15 * s, 6), foliage, M(spot.x, y + 3.18 * s, spot.z, ry + 1));
        }
    });
    return batch.build("trees");
}

export function buildRocks(mats: PropMaterials) {
    const batch = new Batch();
    const addRock = (x: number, z: number, r: number, deep: boolean) => {
        const y = heightAt(x, z);
        const geo = new THREE.DodecahedronGeometry(r, 0);
        const matrix = new THREE.Matrix4().compose(
            new THREE.Vector3(x, y + r * 0.34, z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(r * 0.4, x * 0.7, z * 0.3)),
            new THREE.Vector3(1 + r * 0.18, 0.78 + r * 0.08, 1 - r * 0.14)
        );
        batch.add(geo, deep ? mats.rockDeep : mats.rock, matrix);
    };

    LAYOUT.rocks.forEach((rock) => addRock(rock.x, rock.z, rock.r, false));

    // the ridge that hides the hill, split by the pass
    const step = 2.2;
    for (let x = RIDGE_MIN; x <= RIDGE_MAX; x += step) {
        if (x > PASS_MIN - 1.4 && x < PASS_MAX + 1.4) continue;
        const jitter = ((x * 37) % 11) / 11;
        addRock(x + (jitter - 0.5) * 0.7, GATE_Z + (jitter - 0.5) * 1.1, 0.75 + jitter * 0.75, jitter > 0.6);
    }
    return batch.build("rocks");
}

export function buildBushes(mats: PropMaterials) {
    const batch = new Batch();
    const addBush = (x: number, z: number, r: number) => {
        const y = heightAt(x, z);
        batch.add(new THREE.IcosahedronGeometry(r, 0), mats.bush, M(x, y + r * 0.55, z, x * 0.5, 1, 0.78));
        batch.add(
            new THREE.IcosahedronGeometry(r * 0.72, 0),
            mats.bush,
            M(x + r * 0.7, y + r * 0.4, z - r * 0.5, z * 0.4, 1, 0.8)
        );
    };
    LAYOUT.bushes.forEach((b) => addBush(b.x, b.z, b.r));
    for (let x = RIDGE_MIN + 1; x <= RIDGE_MAX - 1; x += 3.4) {
        if (x > PASS_MIN - 1.6 && x < PASS_MAX + 1.6) continue;
        addBush(x + 0.6, GATE_Z - 1.5, 0.7);
    }
    return batch.build("bushes");
}

export function buildGrass(quality: QualitySettings, mats: PropMaterials) {
    const geo = new THREE.ConeGeometry(0.055, 0.34, 3);
    geo.translate(0, 0.17, 0);
    // white base material: instance colours tint the blades
    const blade = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.95, metalness: 0 });
    const mesh = new THREE.InstancedMesh(geo, blade, quality.grass);
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    const colors = [
        new THREE.Color(C.foliageAlt),
        new THREE.Color(0x3f9c76),
        new THREE.Color(C.mintSoft),
    ];
    const matrix = new THREE.Matrix4();
    let placed = 0;
    let guard = 0;
    while (placed < quality.grass && guard < quality.grass * 30) {
        guard++;
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * 38;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (blockedForScatter(x, z)) continue;

        const s = 0.8 + Math.random() * 0.7;
        matrix.compose(
            new THREE.Vector3(x, heightAt(x, z), z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25)),
            new THREE.Vector3(s, s * (0.8 + Math.random() * 0.7), s)
        );
        mesh.setMatrixAt(placed, matrix);
        // mostly green, with the occasional mint blade catching the light
        mesh.setColorAt(placed, colors[placed % 5 === 0 ? 2 : placed % 3]);
        placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
}

export function buildPlaza() {
    const group = new THREE.Group();
    group.name = "plaza";

    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
        ctx.clearRect(0, 0, size, size);
        ctx.strokeStyle = "rgba(127,220,184,0.30)";
        ctx.lineWidth = 2;
        for (let i = 0; i <= size; i += 16) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, size);
            ctx.moveTo(0, i);
            ctx.lineTo(size, i);
            ctx.stroke();
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 4);
    texture.colorSpace = THREE.SRGBColorSpace;

    const disc = new THREE.Mesh(
        new THREE.CircleGeometry(PLAZA.r, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            opacity: 0.4,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
        })
    );
    disc.position.set(PLAZA.x, PLAZA_Y + 0.03, PLAZA.z);
    disc.renderOrder = 1;
    group.add(disc);

    const ring = new THREE.Mesh(
        new THREE.RingGeometry(PLAZA.r - 0.28, PLAZA.r, 28).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
            color: C.mint,
            transparent: true,
            opacity: 0.22,
            polygonOffset: true,
            polygonOffsetFactor: -3,
            polygonOffsetUnits: -3,
        })
    );
    ring.position.set(PLAZA.x, PLAZA_Y + 0.04, PLAZA.z);
    ring.renderOrder = 2;
    group.add(ring);

    return group;
}

/* ------------------------------------------------------------------ *
 * path + gate
 * ------------------------------------------------------------------ */

export interface PathBundle {
    group: THREE.Group;
    material: THREE.MeshStandardMaterial;
}

export function buildPath(mats: PropMaterials): PathBundle {
    const curve = new THREE.CatmullRomCurve3(
        PATH_POINTS.map((p) => new THREE.Vector3(p.x, heightAt(p.x, p.z), p.z))
    );
    const count = 48;
    const geo = new THREE.CylinderGeometry(0.3, 0.34, 0.09, 6);
    const material = mats.rock.clone();
    material.emissive = new THREE.Color(C.mint);
    material.emissiveIntensity = 0.0;
    const mesh = new THREE.InstancedMesh(geo, material, count);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;

    const matrix = new THREE.Matrix4();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const side = new THREE.Vector3().crossVectors(tan, up).normalize().multiplyScalar(Math.sin(i * 1.7) * 0.22);
        const s = 0.82 + ((i * 13) % 7) / 14;
        matrix.compose(
            new THREE.Vector3(p.x + side.x, heightAt(p.x, p.z) + 0.03, p.z + side.z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * 0.9, 0)),
            new THREE.Vector3(s, 1, s)
        );
        mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    const group = new THREE.Group();
    group.name = "path";
    group.add(mesh);
    return { group, material };
}

export interface GateBundle {
    group: THREE.Group;
    blocks: Collider[];
    left: THREE.Mesh;
    right: THREE.Mesh;
    log: THREE.Mesh;
}

export function buildGate(mats: PropMaterials): GateBundle {
    const group = new THREE.Group();
    group.name = "gate";
    const y = heightAt(GATE_X, GATE_Z);

    const makeBoulder = (x: number, scale: number) => {
        const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), mats.rockDeep);
        mesh.position.set(x, heightAt(x, GATE_Z) + 0.85 * scale, GATE_Z);
        mesh.scale.set(scale, 0.82 * scale, scale * 0.9);
        mesh.rotation.set(0.2, x, 0.15);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        return mesh;
    };

    const left = makeBoulder(GATE_X - 2.5, 1.1);
    const right = makeBoulder(GATE_X + 2.5, 1.05);

    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 4.4, 6), mats.woodDeep);
    log.rotation.z = Math.PI / 2;
    log.position.set(GATE_X, y + 0.62, GATE_Z + 0.2);
    log.castShadow = true;
    log.receiveShadow = true;
    group.add(log);

    const blocks: Collider[] = [
        { kind: "box", x: GATE_X, z: GATE_Z, hx: 5.5, hz: 1.05, enabled: true, id: "gate" },
        { kind: "circle", x: GATE_X - 2.5, z: GATE_Z, r: 1.5, enabled: true, id: "gate-rock-l" },
        { kind: "circle", x: GATE_X + 2.5, z: GATE_Z, r: 1.45, enabled: true, id: "gate-rock-r" },
    ];

    return { group, blocks, left, right, log };
}

/** the ridge itself is permanent scenery-collision, the pass is not */
export function ridgeColliders(): Collider[] {
    const leftTo = PASS_MIN - 1.4;
    const rightFrom = PASS_MAX + 1.4;
    return [
        {
            kind: "box",
            x: (RIDGE_MIN + leftTo) / 2,
            z: GATE_Z,
            hx: (leftTo - RIDGE_MIN) / 2,
            hz: 1,
            enabled: true,
        },
        {
            kind: "box",
            x: (rightFrom + RIDGE_MAX) / 2,
            z: GATE_Z,
            hx: (RIDGE_MAX - rightFrom) / 2,
            hz: 1,
            enabled: true,
        },
    ];
}

/* ------------------------------------------------------------------ *
 * the clearing: campfire, benches, cabin, lanterns
 * ------------------------------------------------------------------ */

export interface CampfireBundle {
    group: THREE.Group;
    flame: THREE.Mesh;
    flameInner: THREE.Mesh;
    light: THREE.PointLight;
}

export function buildCampfire(mats: PropMaterials): CampfireBundle {
    const group = new THREE.Group();
    group.name = "campfire";
    const { x, z } = LAYOUT.campfire;
    const y = heightAt(x, z);

    for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.rock);
        stone.position.set(x + Math.cos(a) * 0.85, y + 0.12, z + Math.sin(a) * 0.85);
        stone.scale.set(1, 0.75, 1);
        stone.rotation.set(a, a * 2, 0);
        stone.castShadow = true;
        group.add(stone);
    }

    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.15, 5), mats.woodDeep);
        log.rotation.set(Math.PI / 2.3, a, 0);
        log.position.set(x, y + 0.2, z);
        log.castShadow = true;
        group.add(log);
    }

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 5), mats.flame);
    flame.position.set(x, y + 0.36, z);
    group.add(flame);

    const flameInner = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.28, 5),
        new THREE.MeshBasicMaterial({ color: C.mintPale, transparent: true, opacity: 0.85, fog: false })
    );
    flameInner.position.set(x, y + 0.3, z);
    group.add(flameInner);

    const light = new THREE.PointLight(C.ember, 4.2, 11, 2);
    light.position.set(x, y + 0.8, z);
    group.add(light);

    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.44, 7), mats.wood);
    seat.position.set(x - 1.5, heightAt(x - 1.5, z + 0.9) + 0.22, z + 0.9);
    seat.castShadow = true;
    seat.receiveShadow = true;
    group.add(seat);

    return { group, flame, flameInner, light };
}

export function buildBench(mats: PropMaterials, spot: { x: number; z: number }, rotationY: number, scale = 1) {
    const group = new THREE.Group();
    group.name = "bench";
    const y = heightAt(spot.x, spot.z);
    group.position.set(spot.x, y, spot.z);
    group.rotation.y = rotationY;

    const add = (w: number, h: number, d: number, px: number, py: number, pz: number, rx = 0) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.wood);
        mesh.position.set(px, py, pz);
        mesh.rotation.x = rx;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
    };

    // seat planks
    add(2.1 * scale, 0.08, 0.24, 0, 0.48 * scale, 0.16);
    add(2.1 * scale, 0.08, 0.24, 0, 0.48 * scale, -0.12);
    // backrest
    add(2.1 * scale, 0.22, 0.08, 0, 0.86 * scale, -0.24, -0.16);
    add(2.1 * scale, 0.16, 0.07, 0, 1.06 * scale, -0.28, -0.16);
    // legs
    add(0.12, 0.5 * scale, 0.12, -0.88 * scale, 0.24 * scale, 0.04);
    add(0.12, 0.5 * scale, 0.12, 0.88 * scale, 0.24 * scale, 0.04);
    add(0.1, 0.44 * scale, 0.1, -0.88 * scale, 0.5 * scale, -0.22);
    add(0.1, 0.44 * scale, 0.1, 0.88 * scale, 0.5 * scale, -0.22);
    return group;
}

export interface CabinBundle {
    group: THREE.Group;
    colliders: Collider[];
    light: THREE.PointLight;
}

export function buildCabin(mats: PropMaterials): CabinBundle {
    const { x: cx, z: cz } = CABIN;
    const y = heightAt(cx, cz);
    const group = new THREE.Group();
    group.name = "cabin";

    const wall = (hx: number, hz: number, px: number, pz: number, height = 2.5) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, height, hz * 2), mats.wall);
        mesh.position.set(px, y + height / 2, pz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
    };

    const halfX = 2.95;
    const halfZ = 3.05;
    const doorHalf = 0.85;
    const t = 0.16;

    // north + side walls
    wall(halfX, t, cx, cz - halfZ);
    wall(t, halfZ, cx - halfX, cz);
    wall(t, halfZ, cx + halfX, cz);
    // south wall, split by the doorway
    const segHalf = (halfX - doorHalf) / 2;
    wall(segHalf, t, cx - (doorHalf + segHalf), cz + halfZ);
    wall(segHalf, t, cx + (doorHalf + segHalf), cz + halfZ);

    // gable roof
    const roofGeo = new THREE.BoxGeometry(halfX * 2 + 0.7, 0.18, 3.1);
    for (const side of [-1, 1]) {
        const slope = new THREE.Mesh(roofGeo, mats.roof);
        slope.position.set(cx, y + 3.15, cz + side * 0.78);
        slope.rotation.x = side * 0.62;
        slope.castShadow = true;
        slope.receiveShadow = true;
        group.add(slope);
    }

    // gable triangles
    const gableGeo = new THREE.BufferGeometry();
    gableGeo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute([-halfZ - 0.1, 2.5, 0, halfZ + 0.1, 2.5, 0, 0, 4.05, 0], 3)
    );
    gableGeo.computeVertexNormals();
    for (const side of [-1, 1]) {
        const gable = new THREE.Mesh(gableGeo, mats.roof);
        gable.rotation.y = Math.PI / 2;
        gable.position.set(cx + side * halfX, y, cz);
        gable.castShadow = true;
        group.add(gable);
    }

    // chimney + door frame + windows
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.5), mats.rockDeep);
    chimney.position.set(cx - 1.1, y + 3.5, cz - 1.5);
    chimney.castShadow = true;
    group.add(chimney);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(doorHalf * 2 + 0.24, 2.1, 0.14), mats.woodDeep);
    frame.position.set(cx, y + 1.05, cz + halfZ + 0.06);
    group.add(frame);

    const windowGeo = new THREE.BoxGeometry(0.9, 0.7, 0.06);
    const windows: [number, number, number][] = [
        [cx - halfX - 0.05, y + 1.5, cz - 1.4, ],
        [cx - halfX - 0.05, y + 1.5, cz + 1.4],
        [cx + 0.9, y + 1.5, cz - halfZ - 0.05],
    ];
    for (const [wx, wy, wz] of windows) {
        const win = new THREE.Mesh(windowGeo, mats.glow);
        win.position.set(wx, wy, wz);
        win.rotation.y = Math.abs(wx - cx) > halfZ - 0.2 ? Math.PI / 2 : 0;
        group.add(win);
    }

    // a little furniture so the reel has somewhere to sit
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.7, 0.86), mats.wood);
    crate.position.set(cx - 1.9, y + 0.35, cz - 1.7);
    crate.rotation.y = 0.3;
    crate.castShadow = true;
    crate.receiveShadow = true;
    group.add(crate);

    const table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.8), mats.wood);
    table.position.set(cx + 1.5, y + 0.72, cz - 2.2);
    table.castShadow = true;
    group.add(table);
    for (const [ox, oz] of [
        [-0.55, -0.3],
        [0.55, -0.3],
        [-0.55, 0.3],
        [0.55, 0.3],
    ]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.1), mats.woodDeep);
        leg.position.set(cx + 1.5 + ox, y + 0.36, cz - 2.2 + oz);
        group.add(leg);
    }

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), mats.glow);
    lamp.position.set(cx + 1.5, y + 0.95, cz - 2.2);
    group.add(lamp);

    const light = new THREE.PointLight(C.mintSoft, 3.2, 8, 2);
    light.position.set(cx + 1.5, y + 1.15, cz - 2.2);
    group.add(light);

    const colliders: Collider[] = [
        { kind: "box", x: cx, z: cz - halfZ, hx: halfX, hz: t + 0.06, enabled: true },
        { kind: "box", x: cx - halfX, z: cz, hx: t + 0.06, hz: halfZ, enabled: true },
        { kind: "box", x: cx + halfX, z: cz, hx: t + 0.06, hz: halfZ, enabled: true },
        { kind: "box", x: cx - (doorHalf + segHalf), z: cz + halfZ, hx: segHalf + t, hz: t + 0.06, enabled: true },
        { kind: "box", x: cx + (doorHalf + segHalf), z: cz + halfZ, hx: segHalf + t, hz: t + 0.06, enabled: true },
        { kind: "box", x: cx - 1.9, z: cz - 1.7, hx: 0.5, hz: 0.5, enabled: true },
        { kind: "box", x: cx + 1.5, z: cz - 2.2, hx: 0.7, hz: 0.45, enabled: true },
    ];

    return { group, colliders, light };
}

export function buildLanterns(mats: PropMaterials) {
    const group = new THREE.Group();
    group.name = "lanterns";
    LAYOUT.lanterns.forEach((spot) => {
        const y = heightAt(spot.x, spot.z);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.5, 5), mats.woodDeep);
        post.position.set(spot.x, y + 0.75, spot.z);
        post.castShadow = true;
        group.add(post);

        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), mats.glow);
        glass.position.set(spot.x, y + 1.62, spot.z);
        group.add(glass);
    });

    const light = new THREE.PointLight(C.mintSoft, 4, 10, 2);
    light.position.set((LAYOUT.lanterns[0].x + LAYOUT.lanterns[1].x) / 2, heightAt(-17, -7) + 1.7, -7);
    group.add(light);
    return { group, light };
}

/* ------------------------------------------------------------------ *
 * flowers (instanced, so the bloom stays cheap)
 * ------------------------------------------------------------------ */

export interface FlowersBundle {
    group: THREE.Group;
    bloomAll: () => void;
    update: (dt: number, elapsed: number) => void;
}

export function buildFlowers(mats: PropMaterials, quality: QualitySettings): FlowersBundle {
    const spots: { x: number; z: number }[] = [];
    const perPatch = Math.max(1, Math.round(quality.flowers / LAYOUT.flowerPatches.length));
    for (const patch of LAYOUT.flowerPatches) {
        for (let i = 0; i < perPatch; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * 1.7;
            const x = patch.x + Math.cos(a) * r;
            const z = patch.z + Math.sin(a) * r;
            if (blockedForScatter(x, z)) continue;
            if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.6) continue;
            spots.push({ x, z });
        }
    }

    const count = spots.length;
    const stemGeo = new THREE.CylinderGeometry(0.02, 0.025, 0.36, 4);
    stemGeo.translate(0, 0.18, 0);
    const petalGeo = new THREE.BoxGeometry(0.12, 0.02, 0.06);
    petalGeo.translate(0.09, 0, 0);
    const centerGeo = new THREE.IcosahedronGeometry(0.05, 0);

    const stems = new THREE.InstancedMesh(stemGeo, mats.bush, count);
    const petals = new THREE.InstancedMesh(petalGeo, mats.petal, count * 5);
    const centers = new THREE.InstancedMesh(centerGeo, mats.flowerCenter, count);
    for (const mesh of [stems, petals, centers]) {
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.count = 0;
    }

    const group = new THREE.Group();
    group.name = "flowers";
    group.add(stems, petals, centers);

    const baseY = spots.map((s) => heightAt(s.x, s.z));
    const yaw = spots.map(() => Math.random() * Math.PI * 2);
    const delays = spots.map(() => Math.random());
    let bloom = 0; // 0 → 1
    let blooming = false;

    const write = (grow: (i: number) => number) => {
        const m = new THREE.Matrix4();
        let stemCount = 0;
        let petalCount = 0;
        let centerCount = 0;
        spots.forEach((spot, i) => {
            const g = grow(i);
            if (g <= 0.001) return;
            const phase = 1 + Math.sin(performance.now() * 0.0012 + i) * 0.05;
            const s = g * phase;
            const y = baseY[i];
            const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw[i], Math.sin(performance.now() * 0.0008 + i) * 0.08));

            m.compose(new THREE.Vector3(spot.x, y, spot.z), rot, new THREE.Vector3(s, g, s));
            stems.setMatrixAt(stemCount++, m);

            m.compose(new THREE.Vector3(spot.x, y + 0.36 * g, spot.z), rot, new THREE.Vector3(s, g, s));
            centers.setMatrixAt(centerCount++, m);

            for (let p = 0; p < 5; p++) {
                const q = new THREE.Quaternion().setFromEuler(
                    new THREE.Euler(0, yaw[i] + (p / 5) * Math.PI * 2, Math.sin(performance.now() * 0.001 + i + p) * 0.07)
                );
                m.compose(new THREE.Vector3(spot.x, y + 0.36 * g, spot.z), q, new THREE.Vector3(s, g, s));
                petals.setMatrixAt(petalCount++, m);
            }
        });
        stems.count = stemCount;
        petals.count = petalCount;
        centers.count = centerCount;
        stems.instanceMatrix.needsUpdate = true;
        petals.instanceMatrix.needsUpdate = true;
        centers.instanceMatrix.needsUpdate = true;
    };

    write(() => 0);

    return {
        group,
        bloomAll: () => {
            blooming = true;
        },
        update: (dt, elapsed) => {
            if (!blooming) return;
            bloom = Math.min(1, bloom + dt * 0.28);
            write((i) => {
                const local = Math.min(1, Math.max(0, (bloom - delays[i] * 0.55) / 0.45));
                return local * local * (3 - 2 * local) * 1.05;
            });
            if (elapsed % 1 < dt && bloom >= 1) blooming = false;
        },
    };
}
