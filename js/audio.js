/**
 * Audio Manager - Lightweight procedural sound effects
 * Uses Web Audio API to generate sounds without external files
 */
const AudioManager = (() => {
    let ctx = null;
    let enabled = true;
    let masterGain = null;

    function init() {
        try {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            masterGain = ctx.createGain();
            masterGain.gain.value = 0.3;
            masterGain.connect(ctx.destination);
        } catch (e) {
            enabled = false;
        }
    }

    function resume() {
        if (ctx && ctx.state === 'suspended') ctx.resume();
    }

    function playTone(freq, duration, type = 'sine', volume = 0.3) {
        if (!enabled || !ctx) return;
        resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + duration);
    }

    function diceRoll() {
        if (!enabled || !ctx) return;
        resume();
        for (let i = 0; i < 6; i++) {
            setTimeout(() => {
                playTone(200 + Math.random() * 400, 0.05, 'square', 0.15);
            }, i * 60);
        }
    }

    function diceResult() {
        playTone(600, 0.15, 'sine', 0.25);
        setTimeout(() => playTone(800, 0.2, 'sine', 0.2), 100);
    }

    function move() {
        playTone(440, 0.08, 'sine', 0.15);
    }

    function land() {
        playTone(523, 0.12, 'triangle', 0.2);
        setTimeout(() => playTone(659, 0.15, 'triangle', 0.15), 80);
    }

    function safeZone() {
        playTone(523, 0.15, 'sine', 0.2);
        setTimeout(() => playTone(659, 0.15, 'sine', 0.2), 100);
        setTimeout(() => playTone(784, 0.25, 'sine', 0.15), 200);
    }

    function eliminate() {
        playTone(400, 0.15, 'sawtooth', 0.2);
        setTimeout(() => playTone(300, 0.2, 'sawtooth', 0.15), 100);
        setTimeout(() => playTone(200, 0.3, 'sawtooth', 0.1), 200);
    }

    function victory() {
        const notes = [523, 659, 784, 1047];
        notes.forEach((n, i) => {
            setTimeout(() => playTone(n, 0.3, 'sine', 0.2), i * 150);
        });
    }

    function click() {
        playTone(800, 0.05, 'sine', 0.1);
    }

    return { init, diceRoll, diceResult, move, land, safeZone, eliminate, victory, click };
})();
