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
    this.christmasAudio = null;
    this.bgmBuffer = null;
    this.bgmDecodePromise = null;
    this.climaxSource = null;
    this.climaxGain = null;
    this.climaxLoopStart = 0;
    this.climaxLoopEnd = 0;
    this.climaxPlayStartCtxTime = 0;
    this.lyricTimer = null;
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
    this.preloadClimaxBuffer();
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
    if (this.christmasAudio) {
      this.christmasAudio.pause();
      this.christmasAudio.src = "";
      this.christmasAudio = null;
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
      this.stopChristmasBGM();
      this.startClimaxBGM();
    } else if (this.mode === "christmas") {
      this.stopCakeBGM();
      this.stopSparkles();
      this.stopClimaxBGM();
      this.startChristmasBGM();
    } else {
      this.stopClimaxBGM();
      this.stopChristmasBGM();
      this.startCakeBGM();
      this.startSparkles();
    }
  }

  stopBGM() {
    this.stopClimaxBGM();
    this.stopChristmasBGM();
    this.stopCakeBGM();
    this.stopSparkles();
  }

  startChristmasBGM() {
    if (!USER_CONFIG.christmasBgmUrl) return;
    if (!this.christmasAudio) {
      this.christmasAudio = new Audio(USER_CONFIG.christmasBgmUrl);
      this.christmasAudio.loop = true;
      this.christmasAudio.volume = 0.85;
      this.christmasAudio.preload = "auto";
    }
    this.christmasAudio.play().catch(() => {});
  }

  stopChristmasBGM() {
    if (this.christmasAudio) {
      this.christmasAudio.pause();
      try {
        this.christmasAudio.currentTime = 0;
      } catch (_) {}
    }
  }

  // Tải & giải mã MP3 thành AudioBuffer để lặp lại mượt mà không khựng (gapless loop)
  preloadClimaxBuffer() {
    if (!USER_CONFIG.bgmUrl || !this.ctx || this.bgmBuffer || this.bgmDecodePromise) {
      return this.bgmDecodePromise;
    }
    this.bgmDecodePromise = fetch(USER_CONFIG.bgmUrl)
      .then((res) => {
        if (!res.ok) throw new Error("BGM fetch failed");
        return res.arrayBuffer();
      })
      .then((arrBuf) => this.ctx.decodeAudioData(arrBuf))
      .then((decoded) => {
        // Cắt bỏ khoảng lặng đầu/cuối do MP3 encoder tạo ra để vòng lặp liền mạch
        const sr = decoded.sampleRate;
        const len = decoded.length;
        const ch0 = decoded.getChannelData(0);
        const ch1 = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : ch0;
        const threshold = 0.0025;

        let startSample = 0;
        while (
          startSample < len - 1 &&
          Math.abs(ch0[startSample]) < threshold &&
          Math.abs(ch1[startSample]) < threshold
        ) {
          startSample++;
        }

        let endSample = len - 1;
        while (
          endSample > startSample + sr &&
          Math.abs(ch0[endSample]) < threshold &&
          Math.abs(ch1[endSample]) < threshold
        ) {
          endSample--;
        }

        // Crossfade nhẹ 0.35s cuối vào đầu buffer để điểm lặp chuyển êm hoàn toàn
        const trimmedLen = endSample - startSample + 1;
        const fadeSamples = Math.min(Math.floor(sr * 0.35), Math.floor(trimmedLen * 0.05));
        const loopLen = trimmedLen - fadeSamples;

        if (fadeSamples > 64 && loopLen > sr) {
          const seamlessBuf = this.ctx.createBuffer(decoded.numberOfChannels, loopLen, sr);
          for (let c = 0; c < decoded.numberOfChannels; c++) {
            const src = decoded.getChannelData(c);
            const dst = seamlessBuf.getChannelData(c);
            for (let i = 0; i < loopLen; i++) {
              dst[i] = src[startSample + i];
            }
            // Trộn êm phần đuôi vào phần đầu của vòng lặp
            for (let i = 0; i < fadeSamples; i++) {
              const t = i / fadeSamples;
              const tailSample = src[startSample + loopLen + i];
              dst[i] = dst[i] * t + tailSample * (1 - t);
            }
          }
          this.bgmBuffer = seamlessBuf;
          this.climaxLoopStart = 0;
          this.climaxLoopEnd = seamlessBuf.duration;
        } else {
          this.bgmBuffer = decoded;
          this.climaxLoopStart = startSample / sr;
          this.climaxLoopEnd = endSample / sr;
        }
        return this.bgmBuffer;
      })
      .catch(() => {
        this.bgmDecodePromise = null;
        return null;
      });
    return this.bgmDecodePromise;
  }

  syncLyricAtTime(t) {
    if (!this.enabled || this.mode !== "climax") return;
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
  }

  startClimaxBGM() {
    const startSec = USER_CONFIG.bgmClimaxStart ?? 0;

    // Ưu tiên phát bằng Web Audio AudioBuffer (sample-accurate gapless loop, không khựng khi lặp)
    if (this.bgmBuffer && this.ctx) {
      this.stopClimaxAudioElement();
      if (this.climaxSource) {
        try {
          this.climaxSource.stop();
        } catch (_) {}
        this.climaxSource.disconnect();
      }
      if (this.climaxGain) {
        this.climaxGain.disconnect();
      }

      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.9, now + 0.45);
      gain.connect(this.masterGain);

      const src = this.ctx.createBufferSource();
      src.buffer = this.bgmBuffer;
      src.loop = true;
      src.loopStart = this.climaxLoopStart;
      src.loopEnd = this.climaxLoopEnd;
      src.connect(gain);

      const loopDur = Math.max(0.1, this.climaxLoopEnd - this.climaxLoopStart);
      const offset = Math.max(this.climaxLoopStart, Math.min(this.climaxLoopEnd - 0.1, startSec));
      src.start(now, offset);

      this.climaxSource = src;
      this.climaxGain = gain;
      this.climaxPlayStartCtxTime = now - (offset - this.climaxLoopStart);

      clearInterval(this.lyricTimer);
      this.syncLyricAtTime(offset);
      this.lyricTimer = setInterval(() => {
        if (!this.enabled || this.mode !== "climax" || !this.ctx) return;
        const elapsed = ((this.ctx.currentTime - this.climaxPlayStartCtxTime) % loopDur) + this.climaxLoopStart;
        this.syncLyricAtTime(elapsed);
      }, 250);
      return;
    }

    // Dự phòng nếu AudioBuffer chưa giải mã xong
    this.preloadClimaxBuffer();
    if (!this.bgmAudio) return;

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

  stopClimaxAudioElement() {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      try {
        this.bgmAudio.currentTime = USER_CONFIG.bgmClimaxStart ?? 0;
      } catch (_) {}
    }
  }

  stopClimaxBGM() {
    clearInterval(this.lyricTimer);
    this.lyricTimer = null;
    if (this.climaxSource) {
      try {
        this.climaxSource.stop();
      } catch (_) {}
      this.climaxSource.disconnect();
      this.climaxSource = null;
    }
    if (this.climaxGain) {
      this.climaxGain.disconnect();
      this.climaxGain = null;
    }
    this.stopClimaxAudioElement();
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

  // Tiếng "Ho-Ho-Ho!" trầm ấm + chuông xe trượt tuyết của ông già Noel
  playSantaHoHo() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const pitches = [118, 132, 146];
    pitches.forEach((freq, idx) => {
      const start = now + idx * 0.28;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, start + 0.22);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(440, start);
      filter.Q.value = 2.4;

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.23);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.25);

      // Tiếng chuông nhỏ leng keng đi kèm
      this.playBell(2637 + idx * 240, 0.22, 0.045, idx * 0.28);
    });
  }

  // Tiếng trượt vấp té dễ thương khi ông già Noel đi bộ trên tuyết
  playSantaTripSFX() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.26);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);

    this.playBell(880, 0.28, 0.05, 0.16);
  }
}
