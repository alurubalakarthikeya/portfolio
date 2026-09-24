import * as THREE from "three";
import { C, CSS } from "./palette";
import { CameraRig } from "./cameraRig";
import { Dog } from "./dog";
import { Environment } from "./environment";
import { Input } from "./input";
import { MEMORIES, MEMORY_TOTAL, buildMemoryVisual, memoryDef } from "./memories";
import { Player } from "./player";
import { LAYOUT } from "./worldLayout";
import { POND, VIEWPOINT, buildTerrain, heightAt, updateTerrain } from "./terrain";
import {
    buildBench,
    buildBushes,
    buildCabin,
    buildCampfire,
    buildFlowers,
    buildGate,
    buildGrass,
    buildLanterns,
    buildPath,
    buildPlaza,
    buildRocks,
    buildTrees,
    createMaterials,
    ridgeColliders,
} from "./props";
import type { Collider, EngineEvents, MemoryId, QualitySettings, ViewportMode } from "./types";
import type { MemoryVisual } from "./memories";
import type { FlowersBundle, PathBundle } from "./props";
import type { TerrainBundle } from "./terrain";

export interface EngineOptions {
    canvas: HTMLCanvasElement;
    host: HTMLElement;
    quality: QualitySettings;
    viewportMode: ViewportMode;
    touch: boolean;
    events: EngineEvents;
}

const BADGE_STYLE = [
    "position:absolute",
    "transform:translate(-50%,-100%)",
    "display:none",
    "align-items:center",
    "gap:5px",
    "padding:3px 9px 3px 5px",
    "border-radius:999px",
    `background:${CSS.navy}`,
    `border:1px solid ${CSS.border}`,
    "backdrop-filter:blur(6px)",
    "font:500 11px/1.2 system-ui,-apple-system,sans-serif",
    `color:${CSS.mintPale}`,
    "white-space:nowrap",
    "pointer-events:none",
    "will-change:transform",
].join(";");

export class WorldEngine {
    readonly input: Input;
    private renderer: THREE.WebGLRenderer;
    private scene = new THREE.Scene();
    private camera: THREE.PerspectiveCamera;
    private rig: CameraRig;
    private clock = new THREE.Clock();
    private terrain: TerrainBundle;
    private flowers: FlowersBundle;
    private path: PathBundle;
    private environment: Environment;
    private player: Player;
    private dog = new Dog();
    private colliders: Collider[] = [];
    private moonLight: THREE.DirectionalLight;
    private readyFired = false;
    private visuals = new Map<MemoryId, MemoryVisual>();
    private badges = new Map<MemoryId, HTMLDivElement>();
    private badgeLayer: HTMLDivElement;
    private guideLight: THREE.PointLight;
    private fire: ReturnType<typeof buildCampfire>;
    private found = new Set<MemoryId>();
    private nearby: MemoryId | null = null;
    private elapsed = 0;
    private raf = 0;
    private running = false;
    private cinematic = true;
    private disposed = false;
    private viewpointFired = false;
    private frames = 0;
    private fpsWindow = 0;
    private fps = 60;
    private downgraded = false;
    private projected = new THREE.Vector3();
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();

    constructor(private options: EngineOptions) {
        const { canvas, host, quality, events } = options;

        this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: quality.antialias,
            powerPreference: "high-performance",
            alpha: false,
            stencil: false,
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap));
        this.renderer.setClearColor(C.deepNavy, 1);
        if (quality.shadows) {
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }

        this.scene.fog = new THREE.Fog(0x123c52, 42, 168);

        this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
        this.rig = new CameraRig(this.camera);
        this.rig.setMode(options.viewportMode);

        this.scene.add(new THREE.HemisphereLight(0xa8ded0, 0x16323d, 0.85));

        // a soft counter light keeps the low-poly faces readable from every angle
        const fill = new THREE.DirectionalLight(0x9fe0cd, 0.24);
        fill.position.set(34, 24, 30);
        this.scene.add(fill);

        this.moonLight = new THREE.DirectionalLight(0xeafaf1, 1.45);
        this.moonLight.position.set(-38, 48, -34);
        this.moonLight.target.position.set(0, 0, 0);
        this.moonLight.castShadow = quality.shadows;
        this.moonLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
        this.moonLight.shadow.camera.left = -26;
        this.moonLight.shadow.camera.right = 26;
        this.moonLight.shadow.camera.top = 26;
        this.moonLight.shadow.camera.bottom = -26;
        this.moonLight.shadow.camera.near = 1;
        this.moonLight.shadow.camera.far = 150;
        this.moonLight.shadow.bias = -0.0006;
        this.moonLight.shadow.normalBias = 0.035;
        this.scene.add(this.moonLight, this.moonLight.target);

        const materials = createMaterials();

        this.terrain = buildTerrain(quality);
        this.scene.add(this.terrain.group);

        this.flowers = buildFlowers(materials, quality);
        const path = buildPath(materials);
        const gate = buildGate(materials);
        const cabin = buildCabin(materials);
        const lanterns = buildLanterns(materials);
        this.fire = buildCampfire(materials);
        this.path = path;

        this.scene.add(
            buildTrees(materials),
            buildRocks(materials),
            buildBushes(materials),
            buildGrass(quality, materials),
            buildPlaza(),
            path.group,
            gate.group,
            cabin.group,
            lanterns.group,
            this.fire.group,
            buildBench(materials, LAYOUT.pondBench, Math.PI / 2),
            buildBench(materials, LAYOUT.viewpointBench, Math.PI * 0.02)
        );

        // colliders: cabins, ridge, gate, rocks and trees the player should not walk through
        this.colliders.push(...cabin.colliders, ...ridgeColliders(), ...gate.blocks);
        LAYOUT.rocks.forEach((rock) => {
            if (rock.r >= 0.75) this.colliders.push({ kind: "circle", x: rock.x, z: rock.z, r: rock.r * 0.9, enabled: true });
        });
        LAYOUT.trees.forEach((tree) => {
            this.colliders.push({ kind: "circle", x: tree.x, z: tree.z, r: 0.42 * tree.scale, enabled: true });
        });
        this.colliders.push({ kind: "circle", x: POND.x, z: POND.z, r: POND.r - 0.9, enabled: true });
        this.colliders.push({ kind: "circle", x: LAYOUT.campfire.x, z: LAYOUT.campfire.z, r: 0.85, enabled: true });

        this.guideLight = new THREE.PointLight(C.mintSoft, 0, 7, 2);
        this.scene.add(this.guideLight);

        // memory objects + their small floating badges
        this.badgeLayer = document.createElement("div");
        this.badgeLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden;";
        host.appendChild(this.badgeLayer);

        for (const def of MEMORIES) {
            const visual = buildMemoryVisual(def.id, materials);
            visual.group.position.set(def.position[0], def.position[1], def.position[2]);
            this.scene.add(visual.group);
            this.visuals.set(def.id, visual);

            const badge = document.createElement("div");
            badge.style.cssText = BADGE_STYLE;
            const cap = def.id === "dog" ? "dog" : "E";
            badge.innerHTML =
                `<span style="display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;border-radius:999px;background:rgba(16,185,129,0.22);color:${CSS.mintSoft};font-size:10px;font-weight:700">${options.touch ? "\u25cf" : cap}</span>` +
                `<span>${def.label}</span>`;
            this.badgeLayer.appendChild(badge);
            this.badges.set(def.id, badge);
        }

        this.player = new Player(LAYOUT.spawn.x, LAYOUT.spawn.z);
        this.player.yaw = Math.PI;
        this.player.group.rotation.y = this.player.yaw;
        this.scene.add(this.player.group);
        this.scene.add(this.dog.group);

        this.environment = new Environment({ terrain: this.terrain, flowers: this.flowers, campfire: this.fire, gate, path, scene: this.scene }, quality);

        this.input = new Input(host, {
            onInteract: () => this.interact(),
            onToggleSound: () => events.onToggleSound?.(),
            onEscape: () => events.onEscape?.(),
        });

        this.resize();
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.input.attach();
        this.clock.start();
        this.rig.snap(this.player.position, this.player.yaw);
        this.loop();
    }

    setCinematic(value: boolean) {
        this.cinematic = value;
        if (!value) this.rig.snap(this.player.position, this.player.yaw);
    }

    setInputEnabled(value: boolean) {
        this.input.enabled = value;
    }

    setViewportMode(mode: ViewportMode) {
        this.rig.setMode(mode);
    }

    get playerPosition() {
        return this.player.position;
    }

    get foundCount() {
        return this.found.size;
    }

    resize() {
        const width = this.options.host.clientWidth || window.innerWidth;
        const height = this.options.host.clientHeight || window.innerHeight;
        this.renderer.setSize(width, height, false);
        this.camera.aspect = width / Math.max(1, height);
        this.camera.updateProjectionMatrix();
    }

    /* -------------------------------------------------------------- *
     * interactions
     * -------------------------------------------------------------- */

    private memoryPosition(id: MemoryId) {
        if (id === "dog") return this.dog.position;
        const visual = this.visuals.get(id);
        return visual ? visual.group.position : this.dog.position;
    }

    private evaluateProximity() {
        let closest: MemoryId | null = null;
        let closestDistance = Infinity;
        for (const def of MEMORIES) {
            if (this.found.has(def.id)) continue;
            if (def.id === "dog" && !this.dog.available) continue;
            const pos = this.memoryPosition(def.id);
            const distance = Math.hypot(pos.x - this.player.position.x, pos.z - this.player.position.z);
            if (distance < def.radius && distance < closestDistance) {
                closest = def.id;
                closestDistance = distance;
            }
        }

        if (closest !== this.nearby) {
            this.nearby = closest;
            this.options.events.onNearby(closest ? memoryDef(closest).label : null, closest);
        }

        // a single soft light travels to the nearest unfound memory
        if (closest) {
            const pos = this.memoryPosition(closest);
            this.guideLight.position.set(pos.x, pos.y + 0.5, pos.z);
            this.guideLight.intensity = 2.4;
        } else {
            this.guideLight.intensity = 0;
        }

        // badges (only in world, never in the HUD chrome)
        const width = this.options.host.clientWidth || window.innerWidth;
        const height = this.options.host.clientHeight || window.innerHeight;
        for (const def of MEMORIES) {
            const badge = this.badges.get(def.id);
            if (!badge) continue;
            if (this.found.has(def.id) || (def.id === "dog" && !this.dog.available)) {
                badge.style.display = "none";
                continue;
            }
            const pos = this.memoryPosition(def.id);
            const distance = Math.hypot(pos.x - this.player.position.x, pos.z - this.player.position.z);
            if (distance > 11) {
                badge.style.display = "none";
                continue;
            }
            this.projected.set(pos.x, pos.y + def.badgeHeight, pos.z).project(this.camera);
            if (this.projected.z > 1 || this.projected.z < -1) {
                badge.style.display = "none";
                continue;
            }
            const x = (this.projected.x * 0.5 + 0.5) * width;
            const y = (-this.projected.y * 0.5 + 0.5) * height;
            const fade = distance < def.radius ? 1 : Math.max(0.28, 1 - (distance - def.radius) / 9);
            badge.style.display = "inline-flex";
            badge.style.left = `${x}px`;
            badge.style.top = `${y}px`;
            badge.style.opacity = String(fade);
        }
    }

    /** called from E / space / the mobile button / a tap on the object */
    interact() {
        if (!this.nearby) return;
        this.discover(this.nearby);
    }

    private discover(id: MemoryId) {
        if (this.found.has(id)) return;
        this.found.add(id);
        const def = memoryDef(id);
        this.environment.apply(id);
        if (id === "camera") this.options.events.onFlash();
        if (id === "controller") this.dog.summon();
        if (id === "dog") this.dog.follow();
        if (this.found.size === MEMORY_TOTAL) this.environment.openPath();
        this.options.events.onDiscovery(id, this.found.size, MEMORY_TOTAL, def.text);
        // one soft in-world pulse instead of a UI toast
        const light = new THREE.PointLight(C.mintSoft, 5, 9, 2);
        const pos = this.memoryPosition(id);
        light.position.set(pos.x, pos.y + 0.6, pos.z);
        this.scene.add(light);
        const born = this.elapsed;
        this.pulses.push({ light, born });
    }

    private pulses: { light: THREE.PointLight; born: number }[] = [];

    private handleTaps() {
        const taps = this.input.consumeTaps();
        if (!taps.length) return;
        const width = this.options.host.clientWidth || window.innerWidth;
        const height = this.options.host.clientHeight || window.innerHeight;
        for (const tap of taps) {
            this.pointer.set((tap.x / width) * 2 - 1, -(tap.y / height) * 2 + 1);
            this.raycaster.setFromCamera(this.pointer, this.camera);
            const targets = Array.from(this.visuals.values()).map((visual) => visual.group);
            if (this.dog.available) targets.push(this.dog.group);
            const hits = this.raycaster.intersectObjects(targets, true);
            if (!hits.length) continue;
            const root = findRoot(hits[0].object, targets);
            if (!root) continue;
            const candidate = root.name.replace("memory-", "");
            const def = MEMORIES.find((m) => m.id === candidate);
            if (!def) continue;
            const id = def.id;
            const pos = this.memoryPosition(id);
            const distance = Math.hypot(pos.x - this.player.position.x, pos.z - this.player.position.z);
            if (id === "dog" && !this.dog.available) continue;
            if (distance < Math.max(def.radius + 3.4, 6)) this.discover(id);
        }
    }

    /* -------------------------------------------------------------- *
     * loop
     * -------------------------------------------------------------- */

    private loop = () => {
        if (this.disposed) return;
        this.raf = requestAnimationFrame(this.loop);

        const dt = Math.min(this.clock.getDelta(), 0.05);
        this.elapsed += dt;

        const rawMove = this.input.moveVector();
        this.player.frozen = this.cinematic;
        this.player.update(dt, rawMove, this.rig.yaw, this.colliders);
        if (this.player.consumeStep()) this.options.events.onStep?.();

        const following = this.found.has("dog");
        this.dog.update(dt, this.player.position, this.colliders, following);

        if (this.cinematic) {
            this.input.consumeLook();
            this.input.consumeZoom();
            this.rig.cinematic(
                dt,
                this.elapsed,
                new THREE.Vector3(LAYOUT.campfire.x, heightAt(LAYOUT.campfire.x, LAYOUT.campfire.z) + 0.6, LAYOUT.campfire.z)
            );
        } else {
            const look = this.input.consumeLook();
            if (look.x || look.y) this.rig.look(look.x, look.y);
            const zoom = this.input.consumeZoom();
            if (zoom) this.rig.zoom(zoom);
            // only drift the camera behind the player while they walk forward:
            // strafing must never rotate the walk direction under their feet
            const aligning =
                this.player.moving &&
                !this.input.dragging &&
                !this.input.stickActive &&
                Math.abs(rawMove.z) > 0.4 &&
                Math.abs(rawMove.x) < 0.35;
            if (this.insideCabin()) this.rig.distance = Math.min(this.rig.distance, 3.6);
            this.rig.update(dt, this.player.position, this.player.yaw, aligning);
        }

        if (!this.cinematic) {
            const interactPressed = this.input.consumeInteract();
            if (interactPressed) this.interact();
            this.handleTaps();
            this.evaluateProximity();
            this.checkViewpoint();
        } else {
            this.input.consumeInteract();
            this.input.consumeTaps();
        }

        // memory idle motion
        for (const [id, visual] of this.visuals) {
            if (id === "dog") continue;
            const def = memoryDef(id);
            const phase = this.elapsed + def.position[0];
            visual.group.position.y = def.position[1] + Math.sin(phase * 1.1) * 0.045;
            visual.haloMesh.rotation.y += dt * 0.35;
            const near = this.nearby === id;
            visual.halo.opacity = near ? 0.42 : this.found.has(id) ? 0.06 : 0.16;
        }

        // the dog memory visual follows the dog's collar
        const dogVisual = this.visuals.get("dog");
        if (dogVisual) {
            dogVisual.group.position.set(this.dog.position.x, this.dog.position.y + 0.45, this.dog.position.z);
            dogVisual.group.visible = this.dog.available && !this.found.has("dog");
        }

        // keep the moon shadow tight around the player
        this.moonLight.position.set(this.player.position.x - 38, 48, this.player.position.z - 34);
        this.moonLight.target.position.copy(this.player.position);
        this.moonLight.target.updateMatrixWorld();

        updateTerrain(this.terrain, dt, this.elapsed);
        this.environment.update(dt, this.elapsed);

        // campfire life
        const flicker = 1 + Math.sin(this.elapsed * 9.5) * 0.07 + Math.sin(this.elapsed * 3.7) * 0.04;
        this.fire.flame.scale.set(flicker, flicker * 1.06, flicker);
        this.fire.flame.rotation.y = this.elapsed * 1.6;
        this.fire.flameInner.scale.setScalar(0.9 + Math.sin(this.elapsed * 12) * 0.12);
        this.fire.light.intensity = 7 * flicker;

        // discovery pulses fade out
        this.pulses = this.pulses.filter((pulse) => {
            const age = this.elapsed - pulse.born;
            if (age > 1.4) {
                this.scene.remove(pulse.light);
                pulse.light.dispose();
                return false;
            }
            pulse.light.intensity = 5 * (1 - age / 1.4);
            return true;
        });

        this.renderer.render(this.scene, this.camera);
        if (!this.readyFired) {
            this.readyFired = true;
            this.options.events.onReady();
        }
        this.watchPerformance(dt);
    };

    private insideCabin() {
        return (
            Math.abs(this.player.position.x - LAYOUT.cabin.x) < 3.1 &&
            Math.abs(this.player.position.z - LAYOUT.cabin.z) < 3.2
        );
    }

    private checkViewpoint() {
        if (this.viewpointFired || this.found.size < MEMORY_TOTAL) return;
        const distance = Math.hypot(this.player.position.x - VIEWPOINT.x, this.player.position.z - VIEWPOINT.z);
        if (distance > 3.6) return;
        this.viewpointFired = true;
        this.dog.settleAt(VIEWPOINT.x + 1.35, VIEWPOINT.z + 0.5);
        this.options.events.onViewpoint();
    }

    private watchPerformance(dt: number) {
        this.frames++;
        this.fpsWindow += dt;
        if (this.fpsWindow < 2) return;
        this.fps = this.frames / this.fpsWindow;
        this.frames = 0;
        this.fpsWindow = 0;

        if (this.fps < 24 && !this.downgraded) {
            this.downgraded = true;
            this.renderer.setPixelRatio(1);
            this.renderer.shadowMap.enabled = false;
            this.options.events.onPerf("reduced");
        } else if (this.fps < 18 && this.downgraded) {
            this.options.events.onPerf("poor");
        }
    }

    dispose() {
        this.disposed = true;
        cancelAnimationFrame(this.raf);
        this.running = false;
        this.input.detach();
        this.badgeLayer.remove();
        this.scene.traverse((object) => {
            if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
                object.geometry?.dispose();
                const material = object.material;
                if (Array.isArray(material)) material.forEach((m) => m.dispose());
                else material?.dispose();
            }
        });
        this.renderer.dispose();
        // release the WebGL context immediately: browsers only allow a
        // handful of live contexts, and this page remounts in dev
        try {
            this.renderer.forceContextLoss();
        } catch {
            /* context already gone */
        }
    }
}

function findRoot(object: THREE.Object3D, roots: THREE.Object3D[]): THREE.Object3D | null {
    let current: THREE.Object3D | null = object;
    while (current) {
        if (roots.includes(current)) return current;
        current = current.parent;
    }
    return null;
}
