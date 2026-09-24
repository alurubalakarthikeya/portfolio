export interface InputHooks {
    onInteract?: () => void;
    onEscape?: () => void;
    onToggleSound?: () => void;
}

const LOOK_SENSITIVITY = 0.0034;

/**
 * Keyboard + mouse live here. Touch is injected from the React overlay
 * (floating joystick, look-drag, pinch, tap-to-interact) so the mobile
 * controls never need to sit on top of the 3D canvas.
 */
export class Input {
    private keys = new Set<string>();
    private lookAccum = { x: 0, y: 0 };
    private zoomAccum = 0;
    private interactQueued = false;
    private taps: { x: number; y: number }[] = [];
    private stick = { x: 0, z: 0 };
    stickActive = false;
    dragging = false;
    enabled = true;

    constructor(private el: HTMLElement, private hooks: InputHooks = {}) {}

    attach() {
        window.addEventListener("keydown", this.onKeyDown);
        window.addEventListener("keyup", this.onKeyUp);
        window.addEventListener("blur", this.onBlur);
        this.el.addEventListener("pointerdown", this.onPointerDown);
        window.addEventListener("pointermove", this.onPointerMove);
        window.addEventListener("pointerup", this.onPointerUp);
        window.addEventListener("pointercancel", this.onPointerUp);
        this.el.addEventListener("wheel", this.onWheel, { passive: false });
    }

    detach() {
        window.removeEventListener("keydown", this.onKeyDown);
        window.removeEventListener("keyup", this.onKeyUp);
        window.removeEventListener("blur", this.onBlur);
        this.el.removeEventListener("pointerdown", this.onPointerDown);
        window.removeEventListener("pointermove", this.onPointerMove);
        window.removeEventListener("pointerup", this.onPointerUp);
        window.removeEventListener("pointercancel", this.onPointerUp);
        this.el.removeEventListener("wheel", this.onWheel);
    }

    private onKeyDown = (event: KeyboardEvent) => {
        const key = event.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
        if (!this.enabled) return;
        this.keys.add(key);

        if (key === "e" || key === "enter" || key === " ") {
            if (!event.repeat) this.hooks.onInteract?.();
        }
        if (key === "m") this.hooks.onToggleSound?.();
        if (key === "escape") this.hooks.onEscape?.();
    };

    private onKeyUp = (event: KeyboardEvent) => {
        this.keys.delete(event.key.toLowerCase());
    };

    private onBlur = () => {
        this.keys.clear();
        this.dragging = false;
        this.stickActive = false;
        this.stick.x = 0;
        this.stick.z = 0;
    };

    private onPointerDown = (event: PointerEvent) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        this.dragging = true;
    };

    private onPointerMove = (event: PointerEvent) => {
        if (!this.dragging || !this.enabled) return;
        this.lookAccum.x += event.movementX * LOOK_SENSITIVITY;
        this.lookAccum.y += event.movementY * LOOK_SENSITIVITY;
    };

    private onPointerUp = () => {
        this.dragging = false;
    };

    private onWheel = (event: WheelEvent) => {
        event.preventDefault();
        if (!this.enabled) return;
        this.zoomAccum += Math.sign(event.deltaY) * 0.6;
    };

    /* ---- touch injection (from TouchControls) ---- */

    setStick(x: number, z: number) {
        this.stick.x = x;
        this.stick.z = z;
        this.stickActive = Math.hypot(x, z) > 0.06;
    }

    releaseStick() {
        this.stick.x = 0;
        this.stick.z = 0;
        this.stickActive = false;
    }

    addLook(dx: number, dy: number) {
        this.lookAccum.x += dx * LOOK_SENSITIVITY;
        this.lookAccum.y += dy * LOOK_SENSITIVITY;
    }

    addZoom(amount: number) {
        this.zoomAccum += amount;
    }

    queueInteract() {
        this.interactQueued = true;
    }

    /** queue a screen-space tap for tap-to-interact raycasting */
    queueTap(x: number, y: number) {
        this.taps.push({ x, y });
    }

    /* ---- consumed by the engine each frame ---- */

    moveVector() {
        let x = 0;
        let z = 0;
        if (this.enabled) {
            if (this.stickActive) {
                x = this.stick.x;
                z = this.stick.z;
            } else {
                if (this.keys.has("a") || this.keys.has("arrowleft")) x -= 1;
                if (this.keys.has("d") || this.keys.has("arrowright")) x += 1;
                if (this.keys.has("w") || this.keys.has("arrowup")) z -= 1;
                if (this.keys.has("s") || this.keys.has("arrowdown")) z += 1;
            }
        }
        const len = Math.hypot(x, z);
        if (len > 1) {
            x /= len;
            z /= len;
        }
        return { x, z };
    }

    consumeLook() {
        const value = { x: this.lookAccum.x, y: this.lookAccum.y };
        this.lookAccum.x = 0;
        this.lookAccum.y = 0;
        return value;
    }

    consumeZoom() {
        const value = this.zoomAccum;
        this.zoomAccum = 0;
        return value;
    }

    consumeInteract() {
        const value = this.interactQueued;
        this.interactQueued = false;
        return value;
    }

    consumeTaps() {
        const value = this.taps;
        this.taps = [];
        return value;
    }
}
