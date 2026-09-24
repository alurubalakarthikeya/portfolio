import * as THREE from "three";
import { C } from "./palette";
import { MEADOW, heightAt } from "./terrain";
import { LAYOUT } from "./worldLayout";
import type { MemoryDef, MemoryId } from "./types";
import type { PropMaterials } from "./props";

const campfireSeat = { x: LAYOUT.campfire.x - 1.62, z: LAYOUT.campfire.z + 0.78 };
const cameraRock = { x: 12.2, z: 4.6 };
const controllerRock = { x: -7.1, z: -16.9 };
const cabinReel = { x: LAYOUT.cabin.x - 1.9, z: LAYOUT.cabin.z - 1.7 };
const notebookBench = { x: LAYOUT.pondBench.x + 0.18, z: LAYOUT.pondBench.z + 0.55 };

export const MEMORIES: MemoryDef[] = [
    {
        id: "headphones",
        label: "Headphones",
        text: "Some songs make ordinary moments feel different.",
        position: [campfireSeat.x, heightAt(campfireSeat.x, campfireSeat.z) + 0.5, campfireSeat.z],
        radius: 2.7,
        badgeHeight: 0.5,
    },
    {
        id: "notebook",
        label: "Notebook",
        text: "Ideas become interesting when you build them.",
        position: [notebookBench.x, heightAt(notebookBench.x, notebookBench.z) + 0.58, notebookBench.z],
        radius: 2.7,
        badgeHeight: 0.45,
    },
    {
        id: "camera",
        label: "Camera",
        text: "Some moments are worth keeping.",
        position: [cameraRock.x, heightAt(cameraRock.x, cameraRock.z) + 0.6, cameraRock.z],
        radius: 2.7,
        badgeHeight: 0.45,
    },
    {
        id: "controller",
        label: "Controller",
        text: "Sometimes another world is enough.",
        position: [controllerRock.x, heightAt(controllerRock.x, controllerRock.z) + 0.82, controllerRock.z],
        radius: 2.7,
        badgeHeight: 0.42,
    },
    {
        id: "filmreel",
        label: "Film reel",
        text: "Good stories tend to stay.",
        position: [cabinReel.x, heightAt(cabinReel.x, cabinReel.z) + 0.76, cabinReel.z],
        radius: 2.8,
        badgeHeight: 0.45,
    },
    {
        id: "dog",
        label: "Dog",
        text: "Some company just walks beside you.",
        // the dog moves, so the engine tracks its real position
        position: [MEADOW.x, heightAt(MEADOW.x, MEADOW.z), MEADOW.z],
        radius: 2.6,
        badgeHeight: 0.75,
    },
];

export const MEMORY_TOTAL = MEMORIES.length;

export function memoryDef(id: MemoryId) {
    return MEMORIES.find((m) => m.id === id)!;
}

/* ------------------------------------------------------------------ *
 * the little objects themselves
 * ------------------------------------------------------------------ */

export interface MemoryVisual {
    group: THREE.Group;
    halo: THREE.MeshBasicMaterial;
    /** slow idle spin for the halo only (the object keeps its pose) */
    haloMesh: THREE.Mesh;
}

function halo(group: THREE.Group) {
    const mat = new THREE.MeshBasicMaterial({
        color: C.mintSoft,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.5, 18).rotateX(-Math.PI / 2), mat);
    mesh.position.y = 0.02;
    group.add(mesh);
    return { mat, mesh };
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
}

export function buildMemoryVisual(id: MemoryId, mats: PropMaterials): MemoryVisual {
    const group = new THREE.Group();
    group.name = `memory-${id}`;
    const navy = mats.roof;
    const mint = mats.mint;
    const pale = mats.wall;

    if (id === "headphones") {
        const band = mesh(new THREE.TorusGeometry(0.21, 0.032, 5, 14, Math.PI), mint);
        band.rotation.z = 0;
        band.position.y = 0.16;
        group.add(band);
        for (const side of [-1, 1]) {
            const cup = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 8), navy, side * 0.21, 0.16, 0);
            cup.rotation.z = Math.PI / 2;
            group.add(cup);
            const cushion = mesh(new THREE.TorusGeometry(0.085, 0.03, 5, 10), pale, side * 0.255, 0.16, 0);
            cushion.rotation.y = Math.PI / 2;
            group.add(cushion);
        }
        group.rotation.z = -0.25;
        group.scale.setScalar(1.15);
    } else if (id === "camera") {
        group.add(mesh(new THREE.BoxGeometry(0.38, 0.24, 0.2), pale, 0, 0.12, 0));
        const lens = mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.14, 8), navy, 0, 0.12, 0.15);
        lens.rotation.x = Math.PI / 2;
        group.add(lens);
        const glass = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), mats.glow, 0, 0.12, 0.23);
        glass.rotation.x = Math.PI / 2;
        group.add(glass);
        group.add(mesh(new THREE.BoxGeometry(0.16, 0.06, 0.14), mats.glow, -0.1, 0.26, 0));
        group.add(mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), mint, 0.13, 0.26, 0));
        group.rotation.y = -0.5;
    } else if (id === "filmreel") {
        const reel = new THREE.Group();
        for (const side of [-1, 1]) {
            const disc = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 12), navy, 0, side * 0.05, 0);
            disc.rotation.z = Math.PI / 2;
            reel.add(disc);
        }
        const hub = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), mint, 0, 0, 0);
        hub.rotation.z = Math.PI / 2;
        reel.add(hub);
        for (let i = 0; i < 4; i++) {
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.02), mats.woodDeep);
            spoke.rotation.x = (i / 4) * Math.PI;
            reel.add(spoke);
        }
        reel.position.y = 0.22;
        group.add(reel);
        group.add(mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), mats.wood, 0.24, 0.07, 0.1));
    } else if (id === "notebook") {
        group.add(mesh(new THREE.BoxGeometry(0.32, 0.05, 0.42), pale, 0, 0.03, 0));
        group.add(mesh(new THREE.BoxGeometry(0.34, 0.03, 0.44), mint, 0, 0.07, 0));
        const pencil = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), mats.wood, 0.02, 0.11, -0.05);
        pencil.rotation.set(Math.PI / 2, 0, 0.25);
        group.add(pencil);
        const tip = mesh(new THREE.ConeGeometry(0.022, 0.05, 6), mats.woodDeep, 0.06, 0.11, 0.12);
        tip.rotation.x = Math.PI / 2;
        group.add(tip);
        group.rotation.y = 0.4;
    } else if (id === "controller") {
        group.add(mesh(new THREE.BoxGeometry(0.34, 0.13, 0.17), navy, 0, 0.1, 0));
        for (const side of [-1, 1]) {
            const grip = mesh(new THREE.SphereGeometry(0.09, 6, 5), navy, side * 0.17, 0.08, 0);
            grip.scale.set(1, 1.2, 1);
            group.add(grip);
        }
        group.add(mesh(new THREE.BoxGeometry(0.1, 0.03, 0.04), mint, -0.06, 0.17, 0));
        group.add(mesh(new THREE.BoxGeometry(0.04, 0.03, 0.1), mint, -0.06, 0.17, 0));
        for (const [dx, dz] of [
            [0.1, 0.04],
            [0.13, -0.03],
        ]) {
            group.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 6), mats.glow, dx, 0.17, dz));
        }
        group.rotation.y = 0.6;
    } else {
        // the dog placeholder is a small collar tag; the real dog lives in dog.ts
        group.add(mesh(new THREE.TorusGeometry(0.12, 0.03, 5, 12), mint, 0, 0.12, 0));
        group.rotation.x = Math.PI / 2;
    }

    const glowRing = halo(group);
    group.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material !== glowRing.mat) {
            child.castShadow = true;
        }
    });

    return { group, halo: glowRing.mat, haloMesh: glowRing.mesh };
}
