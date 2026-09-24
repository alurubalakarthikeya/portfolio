// Procedural audio for the little world: a low drone, soft wind, quiet
// footsteps and a small chime when a memory is found.
// No audio files, no network, no dependencies — everything is synthesised.

type ChimeKind = "memory" | "finale" | "dog" | "open";

class Ambience {
    private ctx: AudioContext | null = null;
    private master: GainNode | null = null;
    private sources: AudioScheduledSourceNode[] = [];
    private enabled = false;
    private started = false;
    private lastStep = 0;

    /** must be called from a user gesture (browser autoplay rules) */
    start() {
        if (this.started) {
            this.resume();
            return;
        }
        try {
            const Ctx =
                window.AudioContext ||
                (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const master = ctx.createGain();
            master.gain.value = 0;
            master.connect(ctx.destination);

            // --- drone pad -------------------------------------------------
            const pad = ctx.createGain();
            pad.gain.value = 0.055;
            const lowpass = ctx.createBiquadFilter();
            lowpass.type = "lowpass";
            lowpass.frequency.value = 640;
            pad.connect(lowpass);
            lowpass.connect(master);

            const voices: [number, number, number][] = [
                [98, 0, 1],
                [146.83, 5, 0.7],
                [196, -6, 0.5],
                [110, -4, 0.6],
            ];
            for (const [freq, detune, level] of voices) {
                const osc = ctx.createOscillator();
                osc.type = "triangle";
                osc.frequency.value = freq;
                osc.detune.value = detune;
                const gain = ctx.createGain();
                gain.gain.value = level;
                osc.connect(gain);
                gain.connect(pad);
                osc.start();
                this.sources.push(osc);
            }

            // slow breathing on the pad
            const lfo = ctx.createOscillator();
            lfo.frequency.value = 0.07;
            const lfoGain = ctx.createGain();
            lfoGain.gain.value = 0.024;
            lfo.connect(lfoGain);
            lfoGain.connect(pad.gain);
            lfo.start();
            this.sources.push(lfo);

            // --- wind ------------------------------------------------------
            const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
            const noise = ctx.createBufferSource();
            noise.buffer = buffer;
            noise.loop = true;
            const band = ctx.createBiquadFilter();
            band.type = "bandpass";
            band.frequency.value = 540;
            band.Q.value = 0.6;
            const wind = ctx.createGain();
            wind.gain.value = 0.05;
            noise.connect(band);
            band.connect(wind);
            wind.connect(master);
            noise.start();
            this.sources.push(noise);

            this.ctx = ctx;
            this.master = master;
            this.started = true;
            if (this.enabled) this.rampTo(0.55);
        } catch {
            /* audio simply stays off */
        }
    }

    private resume() {
        if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    }

    private rampTo(value: number) {
        if (!this.ctx || !this.master) return;
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(this.master.gain.value, now);
        this.master.gain.linearRampToValueAtTime(value, now + 1.2);
    }

    setEnabled(enabled: boolean) {
        this.enabled = enabled;
        if (!enabled) {
            if (this.started) this.rampTo(0);
            return;
        }
        if (!this.started) this.start();
        this.resume();
        this.rampTo(0.55);
    }

    get isEnabled() {
        return this.enabled;
    }

    private blip(freq: number, start: number, duration: number, level: number, type: OscillatorType = "sine") {
        const ctx = this.ctx;
        const master = this.master;
        if (!ctx || !master) return;
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const gain = ctx.createGain();
        const t = ctx.currentTime + start;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(level, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + duration + 0.05);
    }

    chime(kind: ChimeKind) {
        if (!this.started || !this.enabled) return;
        if (kind === "memory") {
            this.blip(523.25, 0, 0.7, 0.06);
            this.blip(659.25, 0.09, 0.8, 0.05);
            this.blip(783.99, 0.18, 1.1, 0.045);
        } else if (kind === "dog") {
            this.blip(659.25, 0, 0.4, 0.05);
            this.blip(880, 0.1, 0.7, 0.045);
        } else if (kind === "open") {
            this.blip(392, 0, 1.4, 0.05, "triangle");
            this.blip(587.33, 0.22, 1.6, 0.04, "sine");
        } else {
            this.blip(392, 0, 1.6, 0.05, "triangle");
            this.blip(493.88, 0.3, 1.6, 0.045, "sine");
            this.blip(587.33, 0.6, 2.4, 0.04, "sine");
        }
    }

    /** soft, rare footstep so the walk has texture */
    step() {
        if (!this.started || !this.enabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        if (now - this.lastStep < 0.22) return;
        this.lastStep = now;

        const ctx = this.ctx;
        const master = this.master!;
        const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 900;
        const gain = ctx.createGain();
        gain.gain.value = 0.05;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        source.start();
    }

    dispose() {
        this.sources.forEach((source) => {
            try {
                source.stop();
            } catch {
                /* already stopped */
            }
        });
        this.sources = [];
        if (this.ctx) this.ctx.close().catch(() => {});
        this.ctx = null;
        this.master = null;
        this.started = false;
    }
}

export const ambience = new Ambience();
