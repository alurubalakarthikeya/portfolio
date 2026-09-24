import * as THREE from "three";
import { C } from "./palette";
import { HILL, heightAt } from "./terrain";
import { GATE_X, LAYOUT, PATH_POINTS } from "./worldLayout";
import type { FlowersBundle, CampfireBundle, GateBundle, PathBundle } from "./props";
import type { MemoryId, QualitySettings } from "./types";
import type { TerrainBundle } from "./terrain";

function softDot() {
    const size = 48;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
        const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        gradient.addColorStop(0, "rgba(255,255,255,1)");
        gradient.addColorStop(0.35, "rgba(255,255,255,0.7)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function glyphTexture(text: string, color: string) {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
        ctx.clearRect(0, 0, size, size);
        ctx.fillStyle = color;
        ctx.font = "bold 46px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, size / 2, size / 2 + 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function postcardTexture() {
    const w = 128;
    const h = 96;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
        ctx.fillStyle = "#081b3a";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#0d2a45";
        ctx.fillRect(0, h * 0.55, w, h * 0.45);
        ctx.fillStyle = "#1f6f66";
        ctx.beginPath();
        ctx.moveTo(0, h * 0.62);
        ctx.lineTo(34, h * 0.32);
        ctx.lineTo(70, h * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#27795f";
        ctx.beginPath();
        ctx.moveTo(52, h * 0.64);
        ctx.lineTo(92, h * 0.28);
        ctx.lineTo(128, h * 0.64);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#cbf3e3";
        ctx.beginPath();
        ctx.arc(w - 22, 20, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#10b981";
        ctx.fillRect(0, h - 10, w, 4);
        ctx.strokeStyle = "rgba(241,245,249,0.7)";
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

export interface EnvironmentRefs {
    terrain: TerrainBundle;
    flowers: FlowersBundle;
    campfire: CampfireBundle;
    gate: GateBundle;
    path: PathBundle;
    scene: THREE.Scene;
}

export class Environment {
    readonly discovered = new Set<MemoryId>();
    private notes: THREE.Group;
    private noteSeeds: number[] = [];
    private photos: THREE.Group;
    private photoSeeds: number[] = [];
    private photoCard: THREE.Group;
    private fireflies: THREE.Points | null = null;
    private fireflyData: { x: number; z: number; phase: number; height: number }[] = [];
    private moonbeam: THREE.Mesh;
    private starFade = 0;
    private gateProgress = 0;
    private gateOpening = false;
    private time = 0;

    constructor(private refs: EnvironmentRefs, private quality: QualitySettings) {
        /* music notes drifting up from the campfire */
        this.notes = new THREE.Group();
        this.notes.name = "music-notes";
        const noteTexture = glyphTexture("\u266a", "rgba(203,243,227,0.95)");
        for (let i = 0; i < 9; i++) {
            const mat = new THREE.SpriteMaterial({
                map: noteTexture,
                transparent: true,
                opacity: 0.0,
                depthWrite: false,
                fog: false,
            });
            const sprite = new THREE.Sprite(mat);
            sprite.scale.setScalar(0.34);
            const a = (i / 9) * Math.PI * 2;
            sprite.position.set(
                LAYOUT.campfire.x + Math.cos(a) * 0.9,
                heightAt(LAYOUT.campfire.x, LAYOUT.campfire.z) + 0.6,
                LAYOUT.campfire.z + Math.sin(a) * 0.9
            );
            this.noteSeeds.push(i * 0.37);
            this.notes.add(sprite);
        }
        this.notes.visible = false;
        refs.scene.add(this.notes);

        /* photo sparkles + a floating postcard near the pond rock */
        this.photos = new THREE.Group();
        this.photos.name = "photo-sparkles";
        const sparkGeo = new THREE.PlaneGeometry(0.16, 0.11);
        for (let i = 0; i < 12; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: C.white,
                transparent: true,
                opacity: 0,
                depthWrite: false,
                side: THREE.DoubleSide,
            });
            const spark = new THREE.Mesh(sparkGeo, mat);
            const a = (i / 12) * Math.PI * 2;
            spark.position.set(12.2 + Math.cos(a) * 0.7, heightAt(12.2, 4.6) + 0.7, 4.6 + Math.sin(a) * 0.7);
            spark.rotation.set(Math.random() * 0.6, a, Math.random() * 0.4);
            this.photoSeeds.push(i * 0.53);
            this.photos.add(spark);
        }
        this.photos.visible = false;
        refs.scene.add(this.photos);

        this.photoCard = new THREE.Group();
        this.photoCard.name = "postcard";
        const cardMat = new THREE.MeshBasicMaterial({
            map: postcardTexture(),
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
        });
        const card = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.39), cardMat);
        card.position.set(12.2, heightAt(12.2, 4.6) + 1.5, 4.6);
        this.photoCard.add(card);
        this.photoCard.visible = false;
        refs.scene.add(this.photoCard);

        /* a soft beam of moonlight that shows up when the path opens */
        const beamGeo = new THREE.ConeGeometry(2.1, 13, 14, 1, true);
        this.moonbeam = new THREE.Mesh(
            beamGeo,
            new THREE.MeshBasicMaterial({
                color: C.mintPale,
                transparent: true,
                opacity: 0,
                depthWrite: false,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending,
                fog: false,
            })
        );
        this.moonbeam.position.set(LAYOUT.viewpointBench.x, heightAt(HILL.x, HILL.z) + 8, LAYOUT.viewpointBench.z);
        this.moonbeam.visible = false;
        refs.scene.add(this.moonbeam);
    }

    apply(id: MemoryId) {
        this.discovered.add(id);
        if (id === "headphones") {
            this.notes.visible = true;
        } else if (id === "camera") {
            this.photos.visible = true;
            this.photoCard.visible = true;
        } else if (id === "filmreel") {
            this.refs.terrain.starsExtra.visible = true;
        } else if (id === "notebook") {
            this.refs.flowers.bloomAll();
        }
    }

    get pathOpen() {
        return this.gateOpening;
    }

    /** every memory found: the hidden path to the hill opens */
    openPath() {
        if (this.gateOpening) return;
        this.gateOpening = true;
        this.refs.gate.blocks.forEach((block) => {
            block.enabled = false;
        });
        this.moonbeam.visible = true;
        this.spawnFireflies();
    }

    private spawnFireflies() {
        const count = this.quality.tier === "low" ? 8 : 16;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            const t = (i + 1) / (count + 1);
            const point = PATH_POINTS[Math.min(PATH_POINTS.length - 1, Math.floor(t * PATH_POINTS.length))];
            const x = point.x + (Math.random() - 0.5) * 3;
            const z = point.z + (Math.random() - 0.5) * 3;
            const height = 0.8 + Math.random() * 1.4;
            this.fireflyData.push({ x, z, phase: Math.random() * Math.PI * 2, height });
            positions[i * 3] = x;
            positions[i * 3 + 1] = heightAt(x, z) + height;
            positions[i * 3 + 2] = z;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
            color: C.mintSoft,
            size: 0.22,
            map: softDot(),
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            fog: false,
        });
        this.fireflies = new THREE.Points(geo, mat);
        this.fireflies.frustumCulled = false;
        this.refs.scene.add(this.fireflies);
    }

    update(dt: number, elapsed: number) {
        this.time = elapsed;

        if (this.notes.visible) {
            this.notes.children.forEach((child, i) => {
                const sprite = child as THREE.Sprite;
                const base = heightAt(LAYOUT.campfire.x, LAYOUT.campfire.z) + 0.6;
                const cycle = (elapsed * 0.24 + this.noteSeeds[i]) % 1;
                sprite.position.y = base + cycle * 3.2;
                const sway = Math.sin(elapsed * 0.7 + this.noteSeeds[i] * 6) * 0.45;
                sprite.position.x = LAYOUT.campfire.x + Math.cos(this.noteSeeds[i] * 6) * 1.1 + sway;
                sprite.position.z = LAYOUT.campfire.z + Math.sin(this.noteSeeds[i] * 6) * 1.1 + sway * 0.5;
                const material = sprite.material as THREE.SpriteMaterial;
                material.opacity = Math.max(0, Math.sin(cycle * Math.PI)) * 0.7;
                sprite.scale.setScalar(0.3 + cycle * 0.12);
            });
        }

        if (this.photos.visible) {
            this.photos.children.forEach((child, i) => {
                const spark = child as THREE.Mesh;
                const cycle = (elapsed * 0.3 + this.photoSeeds[i]) % 1;
                const base = heightAt(12.2, 4.6);
                spark.position.y = base + 0.7 + cycle * 2.1;
                spark.rotation.z = cycle * 1.6 + i;
                const material = spark.material as THREE.MeshBasicMaterial;
                material.opacity = Math.max(0, Math.sin(cycle * Math.PI)) * 0.75;
            });
        }

        if (this.photoCard.visible) {
            const card = this.photoCard.children[0];
            card.position.y = heightAt(12.2, 4.6) + 1.5 + Math.sin(elapsed * 0.9) * 0.08;
            card.rotation.y = Math.sin(elapsed * 0.35) * 0.5;
        }

        if (this.refs.terrain.starsExtra.visible && this.starFade < 1) {
            this.starFade = Math.min(1, this.starFade + dt * 0.35);
            this.refs.terrain.starsExtraMat.opacity = this.starFade * 0.8;
        }

        this.refs.flowers.update(dt, elapsed);

        if (this.gateOpening && this.gateProgress < 1) {
            this.gateProgress = Math.min(1, this.gateProgress + dt * 0.45);
            const eased = this.gateProgress * this.gateProgress * (3 - 2 * this.gateProgress);
            this.refs.gate.left.position.x = GATE_X - 2.5 - eased * 2.6;
            this.refs.gate.left.position.y = heightAt(GATE_X - 2.5, LAYOUT.gate.z) + 0.85 - eased * 1.1;
            this.refs.gate.right.position.x = GATE_X + 2.5 + eased * 2.6;
            this.refs.gate.right.position.y = heightAt(GATE_X + 2.5, LAYOUT.gate.z) + 0.85 - eased * 1.1;
            this.refs.gate.log.rotation.z = Math.PI / 2 + eased * 1.2;
            this.refs.gate.log.position.y = heightAt(GATE_X, LAYOUT.gate.z) + 0.62 - eased * 1.5;
        }

        if (this.gateOpening) {
            this.refs.terrain.starsBase.visible = true;
            const glow = Math.min(0.55, this.gateProgress * 0.55 + Math.sin(elapsed * 1.2) * 0.05);
            this.refs.path.material.emissiveIntensity = glow;
            const beamMat = this.moonbeam.material as THREE.MeshBasicMaterial;
            beamMat.opacity = 0.028 + Math.sin(elapsed * 0.8) * 0.008;
            this.moonbeam.rotation.y = elapsed * 0.05;
        }

        if (this.fireflies) {
            const material = this.fireflies.material as THREE.PointsMaterial;
            material.opacity = Math.min(0.8, this.gateProgress * 0.8);
            const pos = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
            this.fireflyData.forEach((fly, i) => {
                pos.setX(i, fly.x + Math.sin(elapsed * 0.5 + fly.phase) * 0.9);
                pos.setZ(i, fly.z + Math.cos(elapsed * 0.4 + fly.phase) * 0.9);
                pos.setY(i, heightAt(fly.x, fly.z) + fly.height + Math.sin(elapsed * 0.9 + fly.phase) * 0.35);
            });
            pos.needsUpdate = true;
        }
    }

    /** gentle extra light so a found memory keeps glowing in the world */
    get noteIntensity() {
        return this.notes.visible ? 1 : 0;
    }

    get discoveredCount() {
        return this.discovered.size;
    }

    get elapsed() {
        return this.time;
    }

    /** the postcard sway uses the shared clock, exposed for the engine */
    get qualityTier() {
        return this.quality.tier;
    }
}
