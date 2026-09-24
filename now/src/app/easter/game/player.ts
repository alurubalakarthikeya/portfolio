import * as THREE from "three";
import { C } from "./palette";
import { PLAY_RADIUS, heightAt } from "./terrain";
import type { Collider } from "./types";

const WALK_SPEED = 3.35;
const RADIUS = 0.42;

function flat(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0, ...extra });
}

export class Player {
    readonly group = new THREE.Group();
    readonly position: THREE.Vector3;
    yaw = 0;
    moving = false;
    frozen = false;

    private body = new THREE.Group();
    private head = new THREE.Group();
    private arms: THREE.Group[] = [];
    private legs: THREE.Group[] = [];
    private blend = 0;
    private phase = 0;
    private idleTime = 0;
    private stepAccumulator = 0;

    constructor(x: number, z: number) {
        this.position = new THREE.Vector3(x, heightAt(x, z), z);
        this.buildRig();
        this.group.add(this.body);
        this.group.position.copy(this.position);
    }

    private buildRig() {
        const hoodie = flat(C.mint);
        const hoodieDeep = flat(C.mintDeep);
        const skin = flat(C.offWhite);
        const navy = flat(C.navyMid);
        const hair = flat(C.deepNavy);
        const shoe = flat(C.mintDeep);

        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.3), hoodie);
        torso.position.y = 0.92;
        torso.castShadow = true;
        this.body.add(torso);

        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.32), hoodieDeep);
        collar.position.y = 1.2;
        this.body.add(collar);

        this.head.position.y = 1.42;
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), skin);
        skull.castShadow = true;
        this.head.add(skull);

        const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.21, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.62),
            hair
        );
        cap.position.y = 0.02;
        cap.castShadow = true;
        this.head.add(cap);

        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.16), hair);
        brim.position.set(0, 0.08, 0.2);
        this.head.add(brim);

        for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.03), navy);
            eye.position.set(side * 0.075, 0.0, 0.185);
            this.head.add(eye);
        }
        this.body.add(this.head);

        for (const side of [-1, 1]) {
            const arm = new THREE.Group();
            arm.position.set(side * 0.29, 1.14, 0);
            const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.15), hoodie);
            sleeve.position.y = -0.21;
            sleeve.castShadow = true;
            arm.add(sleeve);
            const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), skin);
            hand.position.y = -0.44;
            hand.castShadow = true;
            arm.add(hand);
            this.body.add(arm);
            this.arms.push(arm);
        }

        for (const side of [-1, 1]) {
            const leg = new THREE.Group();
            leg.position.set(side * 0.12, 0.64, 0);
            const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.17), navy);
            thigh.position.y = -0.26;
            thigh.castShadow = true;
            leg.add(thigh);
            const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.26), shoe);
            boot.position.set(0, -0.55, 0.04);
            boot.castShadow = true;
            leg.add(boot);
            this.body.add(leg);
            this.legs.push(leg);
        }
    }

    update(
        dt: number,
        move: { x: number; z: number },
        cameraAngle: number,
        colliders: Collider[]
    ) {
        const mx = move.x;
        const mz = move.z;
        const length = Math.hypot(mx, mz);
        const wants = !this.frozen && length > 0.08;

        let dirX = 0;
        let dirZ = 0;
        if (wants) {
            // camera-relative movement
            const forwardX = -Math.sin(cameraAngle);
            const forwardZ = -Math.cos(cameraAngle);
            const rightX = Math.cos(cameraAngle);
            const rightZ = -Math.sin(cameraAngle);
            dirX = forwardX * -mz + rightX * mx;
            dirZ = forwardZ * -mz + rightZ * mx;
            const len = Math.hypot(dirX, dirZ) || 1;
            dirX /= len;
            dirZ /= len;

            const target = Math.atan2(dirX, dirZ);
            let diff = target - this.yaw;
            diff = ((diff + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            this.yaw += diff * (1 - Math.exp(-13 * dt));
            this.group.rotation.y = this.yaw;

            this.position.x += dirX * WALK_SPEED * dt;
            this.position.z += dirZ * WALK_SPEED * dt;
            resolveCollisions(this.position, RADIUS, colliders);
        }

        this.moving = wants;
        const groundY = heightAt(this.position.x, this.position.z);
        this.position.y += (groundY - this.position.y) * (1 - Math.exp(-14 * dt));
        this.group.position.copy(this.position);

        // ---- animation ----
        this.idleTime += dt;
        const targetBlend = wants ? 1 : 0;
        this.blend += (targetBlend - this.blend) * (1 - Math.exp(-9 * dt));
        this.phase += dt * (this.moving ? 9.2 : 1.6);

        const walk = this.blend;
        const swing = Math.sin(this.phase);
        this.legs.forEach((leg, index) => {
            const sign = index === 0 ? 1 : -1;
            leg.rotation.x = swing * 0.62 * sign * walk;
        });
        this.arms.forEach((arm, index) => {
            const sign = index === 0 ? -1 : 1;
            arm.rotation.x = swing * 0.44 * sign * walk;
            arm.rotation.z = (index === 0 ? 1 : -1) * (0.06 + 0.05 * walk);
        });

        const bob = Math.abs(Math.sin(this.phase)) * 0.045 * walk;
        const breath = Math.sin(this.idleTime * 1.5) * 0.012 * (1 - walk);
        this.body.position.y = bob + breath;
        this.head.rotation.y = Math.sin(this.idleTime * 0.32) * 0.28 * (1 - walk);
        this.head.rotation.x = walk * 0.06;
        this.body.rotation.z = -swing * 0.035 * walk;

        // footstep rhythm for the audio layer
        if (this.moving) {
            this.stepAccumulator += dt;
        } else {
            this.stepAccumulator = 0.22;
        }
    }

    /** true exactly once per footstep */
    consumeStep() {
        if (this.moving && this.stepAccumulator > 0.42) {
            this.stepAccumulator = 0;
            return true;
        }
        return false;
    }
}

export function resolveCollisions(pos: THREE.Vector3, radius: number, colliders: Collider[]) {
    for (const c of colliders) {
        if (!c.enabled) continue;
        if (c.kind === "circle") {
            const dx = pos.x - c.x;
            const dz = pos.z - c.z;
            const dist = Math.hypot(dx, dz);
            const min = c.r + radius;
            if (dist < min) {
                if (dist < 1e-4) {
                    pos.x += min;
                } else {
                    const push = (min - dist) / dist;
                    pos.x += dx * push;
                    pos.z += dz * push;
                }
            }
        } else {
            const cx = Math.min(Math.max(pos.x, c.x - c.hx), c.x + c.hx);
            const cz = Math.min(Math.max(pos.z, c.z - c.hz), c.z + c.hz);
            const dx = pos.x - cx;
            const dz = pos.z - cz;
            const dist = Math.hypot(dx, dz);
            if (dist < radius) {
                if (dist > 1e-4) {
                    const push = (radius - dist) / dist;
                    pos.x += dx * push;
                    pos.z += dz * push;
                } else {
                    const penX = c.hx + radius - Math.abs(pos.x - c.x);
                    const penZ = c.hz + radius - Math.abs(pos.z - c.z);
                    if (penX < penZ) pos.x += Math.sign(pos.x - c.x || 1) * penX;
                    else pos.z += Math.sign(pos.z - c.z || 1) * penZ;
                }
            }
        }
    }

    const d = Math.hypot(pos.x, pos.z);
    const max = PLAY_RADIUS - radius;
    if (d > max) {
        const k = max / d;
        pos.x *= k;
        pos.z *= k;
    }
}
