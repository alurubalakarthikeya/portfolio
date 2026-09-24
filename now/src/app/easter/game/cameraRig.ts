import * as THREE from "three";
import { cameraFloor } from "./terrain";
import type { ViewportMode } from "./types";

interface Framing {
    distance: number;
    pitch: number;
    fov: number;
    height: number;
    lookAhead: number;
    smoothing: number;
}

const FRAMING: Record<ViewportMode, Framing> = {
    desktop: { distance: 8.4, pitch: 0.44, fov: 50, height: 1.05, lookAhead: 0.9, smoothing: 9 },
    tablet: { distance: 9.0, pitch: 0.48, fov: 52, height: 1.05, lookAhead: 0.85, smoothing: 9 },
    "mobile-portrait": { distance: 9.6, pitch: 0.58, fov: 56, height: 1.15, lookAhead: 0.8, smoothing: 7 },
    "mobile-landscape": { distance: 8.2, pitch: 0.48, fov: 58, height: 1.0, lookAhead: 0.85, smoothing: 8 },
};

export class CameraRig {
    yaw = 0;
    pitch = 0.44;
    distance = 8.4;
    minDistance = 4.2;
    maxDistance = 15;

    private framing: Framing = FRAMING.desktop;
    private currentDistance = 8.4;
    private currentPitch = 0.44;
    private currentFov = 50;
    private smoothTarget = new THREE.Vector3();
    private desired = new THREE.Vector3();
    private lookAt = new THREE.Vector3();
    private initialised = false;

    constructor(private camera: THREE.PerspectiveCamera) {}

    setMode(mode: ViewportMode) {
        this.framing = FRAMING[mode];
    }

    look(dx: number, dy: number) {
        this.yaw -= dx;
        this.pitch = Math.min(1.15, Math.max(0.03, this.pitch + dy));
    }

    zoom(amount: number) {
        this.distance = Math.min(this.maxDistance, Math.max(this.minDistance, this.distance + amount));
    }

    /** used by the intro drift and after teleports */
    snap(playerPos: THREE.Vector3, playerYaw: number) {
        this.initialised = false;
        this.yaw = playerYaw + Math.PI;
    }

    update(dt: number, playerPos: THREE.Vector3, playerYaw: number, align: boolean) {
        const f = this.framing;
        this.currentDistance += (this.distance - this.currentDistance) * (1 - Math.exp(-6 * dt));
        this.currentPitch += (this.pitch - this.currentPitch) * (1 - Math.exp(-6 * dt));
        const wantFov = f.fov;
        this.currentFov += (wantFov - this.currentFov) * (1 - Math.exp(-4 * dt));
        if (Math.abs(this.camera.fov - this.currentFov) > 0.01) {
            this.camera.fov = this.currentFov;
            this.camera.updateProjectionMatrix();
        }

        if (align) {
            let diff = playerYaw + Math.PI - this.yaw;
            diff = ((diff + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            this.yaw += diff * (1 - Math.exp(-1.1 * dt));
        }

        const target = this.lookAt.set(playerPos.x, playerPos.y + f.height, playerPos.z);
        const cosP = Math.cos(this.currentPitch);
        const desired = this.desired.set(
            playerPos.x + Math.sin(this.yaw) * cosP * this.currentDistance,
            playerPos.y + f.height + Math.sin(this.currentPitch) * this.currentDistance,
            playerPos.z + Math.cos(this.yaw) * cosP * this.currentDistance
        );

        // never let the camera dip into the hills or through the pond
        const floor = cameraFloor(desired.x, desired.z) + 0.85;
        if (desired.y < floor) desired.y = floor;

        if (!this.initialised) {
            this.smoothTarget.copy(desired);
            this.initialised = true;
        } else {
            const k = 1 - Math.exp(-7.5 * dt);
            this.smoothTarget.lerp(desired, k);
        }

        this.camera.position.copy(this.smoothTarget);
        const aheadX = -Math.sin(this.yaw) * f.lookAhead;
        const aheadZ = -Math.cos(this.yaw) * f.lookAhead;
        this.camera.lookAt(target.x + aheadX, target.y - 0.12, target.z + aheadZ);
    }

    /** intro: a slow drift around the clearing before the player takes over */
    cinematic(dt: number, elapsed: number, centre: THREE.Vector3) {
        this.yaw = elapsed * 0.045;
        const distance = 13.5;
        const desired = this.desired.set(
            centre.x + Math.sin(this.yaw) * distance,
            centre.y + 5.2,
            centre.z + Math.cos(this.yaw) * distance
        );
        if (!this.initialised) {
            this.smoothTarget.copy(desired);
            this.initialised = true;
        } else {
            this.smoothTarget.lerp(desired, 1 - Math.exp(-4 * dt));
        }
        this.camera.position.copy(this.smoothTarget);
        this.camera.lookAt(centre.x, centre.y + 1.1, centre.z);
    }
}
