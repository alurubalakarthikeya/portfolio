import * as THREE from "three";
import { C } from "./palette";
import type { QualitySettings } from "./types";

/* ------------------------------------------------------------------ *
 * World constants + terrain height field.
 * Props, memories and colliders are all placed through heightAt(), so
 * the world can never drift out of sync with the ground mesh.
 * ------------------------------------------------------------------ */

export const WORLD_SIZE = 124;
export const PLAY_RADIUS = 41;
export const PLAZA = { x: 0, z: 4, r: 5.6 };
export const CABIN = { x: -17.2, z: -9.4, pad: 4.8 };
export const POND = { x: 17.5, z: 5, r: 6.2 };
export const HILL = { x: 2, z: -35, r: 15.5, h: 5.6 };
export const VIEWPOINT = { x: 2, z: -37.5 };
export const GATE_Z = -22;
export const GATE_PASS_HALF = 1.5;
export const MEADOW = { x: 8, z: 8, r: 7.5 };

function smoothstep(e0: number, e1: number, x: number) {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
}

function rawHeight(x: number, z: number): number {
    const dPlaza = Math.hypot(x - PLAZA.x, z - PLAZA.z);

    let h = 0;
    h += Math.sin(x * 0.085) * Math.cos(z * 0.1) * 0.85;
    h += Math.sin((x + z) * 0.052) * 0.7;
    h += Math.sin(x * 0.021 - 2.1) * 1.35;
    h += Math.cos(z * 0.027 + 0.7) * 1.05;
    // keep the clearing calm so the world reads as "intentionally designed"
    h *= 0.18 + 0.82 * smoothstep(PLAZA.r, 20, dPlaza);

    // the quiet hill to the north
    const dHill = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r;
    if (dHill < 1) h += HILL.h * Math.pow(Math.cos((dHill * Math.PI) / 2), 1.5);

    // pond bowl
    const dPond = Math.hypot(x - POND.x, z - POND.z);
    if (dPond < POND.r + 2.6) h -= 1.75 * smoothstep(POND.r + 2.6, POND.r * 0.3, dPond);

    // enclosing rim of hills (keeps the world small and cosy)
    const d = Math.hypot(x, z);
    if (d > 33) h += Math.min((d - 33) * 0.22, 5.4);

    return h;
}

/** flattened disc around the clearing (radial pad) */
const PLAZA_PAD_Y = rawHeight(PLAZA.x, PLAZA.z);
/** flattened pad under the cabin (box pad, so the walls sit level) */
const CABIN_PAD_Y = rawHeight(CABIN.x, CABIN.z);

function blendPad(h: number, t: number, padY: number) {
    return h * (1 - t) + padY * t;
}

export function heightAt(x: number, z: number): number {
    let h = rawHeight(x, z);

    const dPlaza = Math.hypot(x - PLAZA.x, z - PLAZA.z);
    if (dPlaza < PLAZA.r + 3.2) {
        h = blendPad(h, smoothstep(PLAZA.r + 3.2, PLAZA.r - 0.8, dPlaza), PLAZA_PAD_Y);
    }

    const dCab = Math.max(Math.abs(x - CABIN.x), Math.abs(z - CABIN.z));
    if (dCab < CABIN.pad + 2.6) {
        h = blendPad(h, smoothstep(CABIN.pad + 2.6, CABIN.pad, dCab), CABIN_PAD_Y);
    }

    return h;
}

export const PLAZA_Y = heightAt(PLAZA.x, PLAZA.z);
export const CABIN_Y = heightAt(CABIN.x, CABIN.z);
export const WATER_Y = heightAt(POND.x + POND.r, POND.z) - 0.42;

/** true when the spot is under water */
export function isWater(x: number, z: number) {
    return Math.hypot(x - POND.x, z - POND.z) < POND.r - 0.2;
}

/** the lowest a camera may sit at this spot: never below the pond surface */
export function cameraFloor(x: number, z: number) {
    const ground = heightAt(x, z);
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.8) {
        return Math.max(ground, WATER_Y + 0.35);
    }
    return ground;
}

/* ------------------------------------------------------------------ *
 * builders
 * ------------------------------------------------------------------ */

function roundSprite(color: string, soft = true) {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
        ctx.clearRect(0, 0, size, size);
        const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        if (soft) {
            g.addColorStop(0, color);
            g.addColorStop(0.45, color);
            g.addColorStop(1, "rgba(255,255,255,0)");
        } else {
            g.addColorStop(0, color);
            g.addColorStop(1, color);
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function buildGround(quality: QualitySettings) {
    const segments = quality.tier === "low" ? 48 : 76;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const low = new THREE.Color(C.groundLow);
    const mid = new THREE.Color(C.groundMid);
    const high = new THREE.Color(C.groundHigh);
    const stone = new THREE.Color(C.stone);
    const shore = new THREE.Color(C.mintPale);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = heightAt(x, z);
        pos.setY(i, y);

        const t = Math.min(1, Math.max(0, (y + 3.4) / 9));
        tmp.copy(low).lerp(mid, Math.min(1, t * 1.7)).lerp(high, Math.max(0, t - 0.5) * 1.4);

        // sampling neighbours gives us a cheap slope value
        const slope = Math.abs(heightAt(x + 1.1, z) - y) + Math.abs(heightAt(x, z + 1.1) - y);
        if (slope > 0.85) tmp.lerp(stone, Math.min(0.5, (slope - 0.85) * 0.7));

        // soft sandy ring around the pond
        const dPond = Math.hypot(x - POND.x, z - POND.z);
        if (dPond < POND.r + 2.1) tmp.lerp(shore, 0.34 * smoothstep(POND.r + 2.1, POND.r - 0.4, dPond));

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        roughness: 0.95,
        metalness: 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
}

function buildWater() {
    const group = new THREE.Group();
    const geo = new THREE.CircleGeometry(POND.r + 0.35, 22);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
        color: C.water,
        flatShading: true,
        roughness: 0.25,
        metalness: 0.05,
        transparent: true,
        opacity: 0.82,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(POND.x, WATER_Y, POND.z);
    group.add(mesh);

    const rimGeo = new THREE.RingGeometry(POND.r + 0.1, POND.r + 1.1, 26);
    rimGeo.rotateX(-Math.PI / 2);
    const rimMat = new THREE.MeshBasicMaterial({
        color: C.mintSoft,
        transparent: true,
        opacity: 0.12,
        fog: false,
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(POND.x, WATER_Y + 0.06, POND.z);
    group.add(rim);

    return { group, mesh, rim };
}

function buildMountains(quality: QualitySettings) {
    const group = new THREE.Group();
    const count = quality.tier === "low" ? 12 : 18;
    const matA = new THREE.MeshStandardMaterial({ color: C.navySoft, flatShading: true, roughness: 1 });
    const matB = new THREE.MeshStandardMaterial({ color: C.teal, flatShading: true, roughness: 1 });

    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (i % 3) * 0.06;
        const dist = 74 + ((i * 37) % 26) + (i % 5) * 3.5;
        const x = Math.cos(a) * dist;
        const z = Math.sin(a) * dist;
        const h = 17 + ((i * 53) % 15) + (i % 4) * 2.4;
        const r = 9 + ((i * 17) % 6);
        const segs = i % 3 === 0 ? 4 : 5;
        const geo = new THREE.ConeGeometry(r, h, segs, 1);
        const mesh = new THREE.Mesh(geo, i % 3 === 1 ? matB : matA);
        mesh.position.set(x, heightAt(x, z) - 3 + h / 2, z);
        mesh.rotation.y = (i * 0.7) % Math.PI;
        group.add(mesh);
    }
    return group;
}

function buildSky() {
    const geo = new THREE.SphereGeometry(420, 24, 16);
    const mat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
            topColor: { value: new THREE.Color(C.deepNavy) },
            midColor: { value: new THREE.Color(C.navyMid) },
            horizonColor: { value: new THREE.Color(C.teal) },
        },
        vertexShader: /* glsl */ `
            varying vec3 vWorld;
            void main() {
                vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform vec3 topColor;
            uniform vec3 midColor;
            uniform vec3 horizonColor;
            varying vec3 vWorld;
            void main() {
                float h = normalize(vWorld).y;
                float t = smoothstep(-0.04, 0.5, h);
                vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.4, t));
                col = mix(col, topColor, smoothstep(0.22, 1.0, t));
                gl_FragColor = vec4(col, 1.0);
            }
        `,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return mesh;
}

function buildStarLayer(count: number, size: number) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        // only above the horizon, hugging a dome
        const a = Math.random() * Math.PI * 2;
        const y = 0.08 + Math.random() * 0.9;
        const r = Math.sqrt(1 - y * y);
        const dist = 330 + Math.random() * 30;
        positions[i * 3] = Math.cos(a) * r * dist;
        positions[i * 3 + 1] = y * dist;
        positions[i * 3 + 2] = Math.sin(a) * r * dist;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
        color: C.mintPale,
        size,
        map: roundSprite("rgba(255,255,255,0.95)"),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return { points, mat };
}

function buildMoon() {
    const group = new THREE.Group();
    const geo = new THREE.SphereGeometry(9, 18, 12);
    const mat = new THREE.MeshBasicMaterial({ color: C.mintPale, fog: false });
    const moon = new THREE.Mesh(geo, mat);
    group.add(moon);

    const haloMat = new THREE.SpriteMaterial({
        map: roundSprite("rgba(203,243,227,0.5)"),
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        fog: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(46);
    group.add(halo);

    group.position.set(-96, 118, -168);
    return { group, halo: haloMat };
}

function buildMotes(count: number) {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 74;
        positions[i * 3 + 1] = 1 + Math.random() * 9;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 74;
        seeds[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
        color: C.mintSoft,
        size: 0.34,
        map: roundSprite("rgba(255,255,255,0.9)"),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return { points, seeds, mat };
}

export interface TerrainBundle {
    group: THREE.Group;
    water: THREE.Mesh;
    waterRim: THREE.Mesh;
    starsBase: THREE.Points;
    starsExtra: THREE.Points;
    starsExtraMat: THREE.PointsMaterial;
    moonsHalo: THREE.SpriteMaterial;
    motes: THREE.Points;
    motesSeeds: Float32Array;
}

export function buildTerrain(quality: QualitySettings): TerrainBundle {
    const group = new THREE.Group();

    const ground = buildGround(quality);
    group.add(ground);

    const water = buildWater();
    group.add(water.group);

    group.add(buildMountains(quality));
    group.add(buildSky());

    const base = buildStarLayer(quality.stars, 2.1);
    const extra = buildStarLayer(Math.round(quality.stars * 0.9), 2.6);
    extra.points.visible = false;
    extra.mat.opacity = 0;
    group.add(base.points, extra.points);

    const moon = buildMoon();
    group.add(moon.group);

    const motes = buildMotes(quality.motes);
    group.add(motes.points);

    return {
        group,
        water: water.mesh,
        waterRim: water.rim,
        starsBase: base.points,
        starsExtra: extra.points,
        starsExtraMat: extra.mat,
        moonsHalo: moon.halo,
        motes: motes.points,
        motesSeeds: motes.seeds,
    };
}

/** per-frame terrain life: water breathing + drifting motes */
export function updateTerrain(bundle: TerrainBundle, dt: number, elapsed: number) {
    bundle.water.position.y = WATER_Y + Math.sin(elapsed * 0.6) * 0.035;

    const pos = bundle.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
        const seed = bundle.motesSeeds[i];
        let y = pos.getY(i) + dt * (0.12 + (i % 5) * 0.02);
        if (y > 12) y = 0.6;
        pos.setY(i, y);
        pos.setX(i, pos.getX(i) + Math.sin(elapsed * 0.25 + seed) * dt * 0.12);
    }
    pos.needsUpdate = true;

    const rimMaterial = bundle.waterRim.material as THREE.MeshBasicMaterial;
    rimMaterial.opacity = 0.1 + Math.sin(elapsed * 0.8) * 0.035;
}

export { roundSprite };
