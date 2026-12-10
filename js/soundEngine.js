import { USER_CONFIG } from "./config.js";

/* =========================================================================
   HỆ THỐNG ÂM THANH:
   - Khi ở bánh kem: Hộp nhạc Web Audio API ("Blink Blink" Happy Birthday)
   - Khi ấn bánh kem -> chữ hạt -> ảnh: Phát mượt mà file Shape_Of_My_Heart.mp3
   ========================================================================= */

export class BlinkSoundEngine {
  constructor(onStateChange, onLyricChange) {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = false;
    this.mode = "cake"; // "cake" | "climax"

    this.bgmAudio = null;
    this.hasSeekedClimax = false;
    this.lastLyric = "";

    this.bgmTimer = null;
    this.sparkleTimer = null;
    this.noteIndex = 0;
    this.onStateChange = onStateChange || (() => {});
    this.onLyricChange = onLyricChange || (() => {});

    // Tải trước file MP3 dạng stream (không decodeAudioData gây giật lag)
    if (USER_CONFIG.bgmUrl) {
      this.bgmAudio = new Audio(USER_CONFIG.bgmUrl);
      this.bgmAudio.loop = true;
      this.bgmAudio.volume = 0.85;
      this.bgmAudio.preload = "none";

      const syncLyric = () => {
        if (!this.enabled || this.mode !== "climax") return;
        const t = this.bgmAudio.currentTime || 0;
        const lyrics = USER_CONFIG.bgmLyrics || [];
        let activeLine = "";
        for (let i = 0; i < lyrics.length; i++) {
          if (t >= lyrics[i][0]) {
            activeLine = lyrics[i][1];
          } else {
            break;
          }
        }
        if (activeLine !== this.lastLyric) {
          this.lastLyric = activeLine;
          this.onLyricChange(activeLine);
        }
      };

      this.bgmAudio.addEventListener("timeupdate", syncLyric);
      this.bgmAudio.addEventListener("playing", syncLyric);
      this.bgmAudio.addEventListener("seeked", syncLyric);
      this._syncLyric = syncLyric;
    }

    // Giai điệu Happy Birthday kiểu hộp nhạc "Blink Blink" khi đang ở bánh kem
    this.cakeMelody = [
      [523.25, 0.42], [523.25, 0.28], [587.33, 0.70], [523.25, 0.70], [698.46, 0.70], [659.25, 1.25],
      [523.25, 0.42], [523.25, 0.28], [587.33, 0.70], [523.25, 0.70], [783.99, 0.70], [698.46, 1.25],
      [523.25, 0.42], [523.25, 0.28], [1046.50, 0.70], [880.00, 0.70], [698.46, 0.70], [659.25, 0.70], [587.33, 1.25],
      [932.33, 0.42], [932.33, 0.28], [880.00, 0.70], [698.46, 0.70], [783.99, 0.70], [698.46, 1.45]
    ];
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
    }
  }

  unlockMedia() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  enable() {
    this.init();
    this.unlockMedia();
    if (this.bgmAudio && this.bgmAudio.preload === "none") {
      this.bgmAudio.preload = "auto";
    }
    if (!this.enabled) {
      this.enabled = true;
      this.masterGain.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.05);
      this.startBGM();
    }
    this.onStateChange(this.enabled);
  }

  disable() {
    this.enabled = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
    }
    this.stopBGM();
    this.onStateChange(this.enabled);
  }

  toggle() {
    if (this.enabled) this.disable();
    else this.enable();
  }

  destroy() {
    this.disable();
    if (this.bgmAudio) {
      this.bgmAudio.src = "";
      this.bgmAudio = null;
    }
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    if (!this.enabled) return;

    this.stopBGM();
    this.startBGM();
  }

  startBGM() {
    if (!this.enabled) return;
    if (this.mode === "climax") {
      this.stopCakeBGM();
      this.stopSparkles();
      this.startClimaxBGM();
    } else {
      this.stopClimaxBGM();
      this.startCakeBGM();
      this.startSparkles();
    }
  }

  stopBGM() {
    this.stopClimaxBGM();
    this.stopCakeBGM();
    this.stopSparkles();
  }

  startClimaxBGM() {
    if (!this.bgmAudio) return;
    const startSec = USER_CONFIG.bgmClimaxStart ?? 0;

    const trySeekToClimax = () => {
      if (this.hasSeekedClimax) return;
      if (startSec === 0) {
        this.bgmAudio.currentTime = 0;
        this.hasSeekedClimax = true;
        return;
      }
      if (
        this.bgmAudio &&
        this.bgmAudio.seekable.length > 0 &&
        this.bgmAudio.seekable.end(0) >= startSec
      ) {
        this.bgmAudio.currentTime = startSec;
        this.hasSeekedClimax = true;
      }
    };

    if (this.bgmAudio.readyState >= 1) {
      trySeekToClimax();
    } else {
      this.bgmAudio.addEventListener("canplay", trySeekToClimax, { once: true });
    }

    // Phát liền mạch toàn bộ bài hát từ đầu đoạn cắt
    this.bgmAudio.play().catch(() => {});
    if (this._syncLyric) this._syncLyric();
  }

  stopClimaxBGM() {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      try {
        this.bgmAudio.currentTime = USER_CONFIG.bgmClimaxStart ?? 0;
      } catch (_) {}
    }
    this.hasSeekedClimax = false;
    this.lastLyric = "";
    this.onLyricChange("");
  }

  // Tạo nốt chuông pha lê / hộp nhạc "blink blink"
  playBell(freq, duration = 0.9, volume = 0.14, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);

    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(freq * 3, now);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.25;
    const g3 = this.ctx.createGain();
    g3.gain.value = 0.1;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    harmonic.connect(g3);
    g3.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    harmonic.start(now);

    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
    harmonic.stop(now + duration + 0.05);
  }

  startCakeBGM() {
    this.stopCakeBGM();
    const scheduleNext = () => {
      if (!this.enabled || this.mode !== "cake") return;
      const [freq, beats] = this.cakeMelody[this.noteIndex];
      this.playBell(freq, beats * 1.4, 0.17, 0);
      if (this.noteIndex % 3 === 0) {
        this.playBell(freq * 0.5, 1.3, 0.07, 0);
      }
      this.noteIndex = (this.noteIndex + 1) % this.cakeMelody.length;
      this.bgmTimer = setTimeout(scheduleNext, beats * 640);
    };
    scheduleNext();
  }

  stopCakeBGM() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startSparkles() {
    this.stopSparkles();
    const tick = () => {
      if (!this.enabled || this.mode !== "cake") return;
      const freq = 1500 + Math.random() * 1700;
      this.playBell(freq, 0.55 + Math.random() * 0.35, 0.032, 0);
      this.sparkleTimer = setTimeout(tick, 450 + Math.random() * 900);
    };
    this.sparkleTimer = setTimeout(tick, 350);
  }

  stopSparkles() {
    if (this.sparkleTimer) {
      clearTimeout(this.sparkleTimer);
      this.sparkleTimer = null;
    }
  }

  playAssembleSFX() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    notes.forEach((f, idx) => {
      this.playBell(f, 0.9, 0.09, idx * 0.12);
    });
  }

  playBlowSFX() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.55;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.5);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    const chimes = [2637.02, 2093.0, 2349.32, 1760.0, 2793.83, 3135.96, 2093.0];
    chimes.forEach((f, i) => {
      this.playBell(f, 1.1, 0.075, 0.55 + i * 0.11);
    });
  }

  playTypeTick() {
    if (!this.enabled) return;
    const f = 1900 + Math.random() * 700;
    this.playBell(f, 0.14, 0.024, 0);
  }

  playClickBlink() {
    if (!this.enabled) return;
    this.playBell(1567.98, 0.35, 0.11, 0);
    this.playBell(2093.0, 0.45, 0.09, 0.06);
  }

  playFountainSFX() {
    if (!this.enabled) return;
    const notes = [698.46, 880.0, 1046.5, 1318.5, 1567.98, 2093.0, 2637.02];
    notes.forEach((f, idx) => {
      this.playBell(f, 1.1, 0.075, idx * 0.09);
    });
  }
}
