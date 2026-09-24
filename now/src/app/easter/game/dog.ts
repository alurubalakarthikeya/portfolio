import * as THREE from "three";
import { C } from "./palette";
import { MEADOW, heightAt } from "./terrain";
import { resolveCollisions } from "./player";
import type { Collider } from "./types";

export type DogState = "hidden" | "arriving" | "wander" | "sit" | "watch" | "follow" | "settle";

function flat(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.92, metalness: 0, ...extra });
}

export class Dog {
    readonly group = new THREE.Group();
    readonly position = new THREE.Vector3();
    state: DogState = "hidden";
    available = false;

    private body = new THREE.Group();
    private head = new THREE.Group();
    private legs: THREE.Group[] = [];
    private tail = new THREE.Group();
    private ear: THREE.Mesh[] = [];
    private target = new THREE.Vector3();
    private waitTimer = 1.5;
    private phase = 0;
    private yaw = 0;
    private wag = 0;
    private sitBlend = 0;
    private idleTime = 0;
    private speed = 0;

    constructor() {
        this.group.name = "memory-dog";
        this.buildRig();
        this.group.add(this.body);
        this.position.set(MEADOW.x - 21, heightAt(MEADOW.x - 21, MEADOW.z + 19), MEADOW.z + 19);
        this.group.position.copy(this.position);
        this.group.visible = false;
        this.target.set(MEADOW.x, 0, MEADOW.z);
    }

    private buildRig() {
        const fur = flat(C.petal);
        const furDeep = flat(C.mintPale);
        const navy = flat(C.navyMid);
        const collar = flat(C.mint);

        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.26), fur);
        torso.position.y = 0.34;
        torso.castShadow = true;
        this.body.add(torso);

        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.28), furDeep);
        chest.position.set(0.2, 0.36, 0);
        chest.castShadow = true;
        this.body.add(chest);

        const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.3), collar);
        band.position.set(0.16, 0.36, 0);
        this.body.add(band);

        this.head.position.set(0.36, 0.5, 0);
        const skull = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), fur);
        skull.castShadow = true;
        this.head.add(skull);

        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.11), furDeep);
        snout.position.set(0.15, -0.03, 0);
        snout.castShadow = true;
        this.head.add(snout);

        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.05), navy);
        nose.position.set(0.21, -0.005, 0);
        this.head.add(nose);

        for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.035), navy);
            eye.position.set(0.09, 0.05, side * 0.075);
            this.head.add(eye);

            const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 3), furDeep);
            ear.position.set(-0.02, 0.15, side * 0.08);
            ear.rotation.set(side * 0.2, 0, side * 0.25);
            ear.castShadow = true;
            this.head.add(ear);
            this.ear.push(ear);
        }
        this.body.add(this.head);

        for (const [lx, lz, front] of [
            [0.16, 0.1, true],
            [0.16, -0.1, true],
            [-0.16, 0.1, false],
            [-0.16, -0.1, false],
        ] as [number, number, boolean][]) {
            const leg = new THREE.Group();
            leg.position.set(lx, 0.24, lz);
            const bone = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.07), front ? fur : furDeep);
            bone.position.y = -0.12;
            bone.castShadow = true;
            leg.add(bone);
            const paw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.1), furDeep);
            paw.position.set(0.01, -0.24, 0);
            leg.add(paw);
            this.body.add(leg);
            this.legs.push(leg);
        }

        this.tail.position.set(-0.24, 0.44, 0);
        const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), fur);
        tailMesh.position.x = -0.08;
        tailMesh.castShadow = true;
        this.tail.add(tailMesh);
        const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), furDeep);
        tailTip.position.x = -0.17;
        this.tail.add(tailTip);
        this.body.add(this.tail);
    }

    /** called when the controller is found: the dog trots in */
    summon() {
        this.available = true;
        this.group.visible = true;
        this.state = "arriving";
        this.target.set(MEADOW.x, 0, MEADOW.z);
    }

    follow() {
        this.available = true;
        this.group.visible = true;
        this.state = "follow";
    }

    settleAt(x: number, z: number) {
        this.state = "settle";
        this.group.visible = true;
        this.available = true;
        this.target.set(x, 0, z);
    }

    update(dt: number, playerPos: THREE.Vector3, colliders: Collider[], petFound: boolean) {
        if (!this.available) return;
        this.idleTime += dt;

        const toPlayer = new THREE.Vector3(playerPos.x - this.position.x, 0, playerPos.z - this.position.z);
        const playerDist = toPlayer.length() || 0.0001;
        const following = petFound && this.state !== "settle";
        const wasSettling = this.state === "settle";

        this.waitTimer -= dt;
        let speed = 0;
        let sitting = false;
        let desired: THREE.Vector3 | null = null;

        if (following) {
            this.state = "follow";
            if (playerDist > 2.5) {
                speed = playerDist > 5 ? 2.7 : 1.85;
                this.target.set(playerPos.x, 0, playerPos.z);
                desired = this.target;
            } else if (playerDist < 1.1) {
                // give the player a little space instead of pushing through them
                this.target.set(playerPos.x - toPlayer.x * 0.9, 0, playerPos.z - toPlayer.z * 0.9);
                speed = 1.0;
                desired = this.target;
            } else {
                sitting = this.waitTimer < 0;
                if (!sitting && this.waitTimer < -1.5) this.waitTimer = 1.5;
            }
        } else if (this.state === "arriving" || wasSettling) {
            speed = this.state === "arriving" ? 2.5 : 2.2;
            desired = this.target;
            if (this.position.distanceTo(this.target) < 0.45) {
                speed = 0;
                desired = null;
                if (wasSettling) {
                    this.state = "sit";
                    sitting = true;
                } else {
                    this.state = "wander";
                    this.waitTimer = 0.8;
                }
            }
        } else if (this.state === "sit") {
            sitting = true;
            if (this.waitTimer < 0) {
                this.state = "wander";
                this.waitTimer = 0.1;
            }
        } else {
            // wander the meadow: walk, stop, sit, look up
            if (this.state === "hidden") this.state = "wander";
            if (this.waitTimer <= 0) {
                if (this.position.distanceTo(this.target) < 0.7 || this.state === "watch") {
                    if (Math.random() < 0.45) {
                        this.state = "sit";
                        this.waitTimer = 2.5 + Math.random() * 3;
                    } else {
                        this.state = "watch";
                        this.waitTimer = 1.4 + Math.random() * 1.8;
                    }
                } else {
                    this.state = "wander";
                    speed = 1.45;
                    desired = this.target;
                }
            } else if (this.state === "watch") {
                const a = Math.random() * Math.PI * 2;
                const r = Math.random() * MEADOW.r;
                this.target.set(MEADOW.x + Math.cos(a) * r, 0, MEADOW.z + Math.sin(a) * r);
            }
        }

        // the dog looks up when the player comes close
        const watching = playerDist < 6 && !following;

        if (desired && speed > 0) {
            let moveX = desired.x - this.position.x;
            let moveZ = desired.z - this.position.z;
            const len = Math.hypot(moveX, moveZ) || 1;
            moveX /= len;
            moveZ /= len;
            this.position.x += moveX * speed * dt;
            this.position.z += moveZ * speed * dt;
            resolveCollisions(this.position, 0.34, colliders);
            const targetYaw = Math.atan2(moveX, moveZ);
            let diff = targetYaw - this.yaw;
            diff = ((diff + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            this.yaw += diff * (1 - Math.exp(-9 * dt));
        } else if (watching && playerDist > 1.2) {
            const targetYaw = Math.atan2(toPlayer.x, toPlayer.z);
            let diff = targetYaw - this.yaw;
            diff = ((diff + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            this.yaw += diff * (1 - Math.exp(-3.2 * dt));
        }

        this.position.y += (heightAt(this.position.x, this.position.z) - this.position.y) * (1 - Math.exp(-12 * dt));
        this.group.position.copy(this.position);
        this.group.rotation.y = this.yaw;
        this.speed = speed;

        // ---- animation ----
        this.sitBlend += ((sitting ? 1 : 0) - this.sitBlend) * (1 - Math.exp(-7 * dt));
        this.phase += dt * (speed > 0 ? 10 : 2);
        const swing = Math.sin(this.phase);

        this.legs.forEach((leg, index) => {
            const front = index < 2;
            if (front) {
                leg.rotation.x = swing * (index % 2 === 0 ? 1 : -1) * 0.5 * Math.min(1, speed);
            } else {
                leg.rotation.x = swing * (index % 2 === 0 ? -1 : 1) * 0.5 * Math.min(1, speed) - this.sitBlend * 0.9;
            }
        });

        // trot bounce + sit posture
        this.body.position.y = Math.abs(Math.sin(this.phase)) * 0.04 * Math.min(1, speed) - this.sitBlend * 0.12;
        this.body.rotation.z = this.sitBlend * -0.18;
        this.body.rotation.y = this.sitBlend * 0.1;

        // wag faster when the player is near
        const wagSpeed = playerDist < 4 ? 12 : 5.5;
        this.wag += dt * wagSpeed;
        this.tail.rotation.y = Math.sin(this.wag) * (playerDist < 4 ? 0.7 : 0.35);
        this.tail.rotation.z = 0.35 - this.sitBlend * 0.3;

        // head tracking + ear twitch
        const lookX = watching ? Math.max(-0.5, Math.min(0.5, (toPlayer.x * Math.cos(-this.yaw) - toPlayer.z * Math.sin(-this.yaw)) * 0.3)) : 0;
        this.head.rotation.y += (lookX - this.head.rotation.y) * (1 - Math.exp(-4 * dt));
        this.head.rotation.z = Math.sin(this.idleTime * 1.1) * 0.05 * (1 - Math.min(1, speed));
        this.ear.forEach((ear, i) => {
            ear.rotation.z = (i === 0 ? 1 : -1) * (0.25 + Math.sin(this.idleTime * 3 + i) * 0.06);
        });
    }
}
