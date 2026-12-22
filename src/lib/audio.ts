// Audio engine: attempts local /media/*.mp3 first, gracefully falls back to Web Audio API chimes.

type FxName = 'hit' | 'miss' | 'level' | 'tick' | 'finish' | 'note' | 'reveal' | 'fanfare' | 'drum';

const FX_MP3_MAP: Partial<Record<FxName, string>> = {
  hit: '/media/04_efectos/acierto.mp3',
  miss: '/media/04_efectos/error.mp3',
  tick: '/media/04_efectos/reloj_final.mp3',
  finish: '/media/04_efectos/fin_turno.mp3',
  drum: '/media/04_efectos/redoble.mp3',
  fanfare: '/media/06_podio/fanfarria.mp3',
};

const MARIMBA_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];

class FestiveAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private missingUrls = new Set<string>();
  private musicEl: HTMLAudioElement | null = null;
  private currentMusicUrl: string | null = null;

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.musicEl) {
      this.musicEl.muted = m;
    }
  }

  public isMuted() {
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.getCtx();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.12,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playMusic(url: string | null, volume = 0.25) {
    if (!url) {
      this.stopMusic();
      return;
    }
    if (this.currentMusicUrl === url && this.musicEl && !this.musicEl.paused) {
      this.musicEl.muted = this.muted;
      return;
    }
    this.stopMusic();
    if (this.missingUrls.has(url)) return;
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = volume;
    audio.muted = this.muted;
    this.musicEl = audio;
    this.currentMusicUrl = url;
    audio.onerror = () => {
      this.missingUrls.add(url);
      if (this.currentMusicUrl === url) {
        this.musicEl = null;
        this.currentMusicUrl = null;
      }
    };
    audio.play().catch(() => {
      // Missing file or autoplay policy; degrade silently.
    });
  }

  public stopMusic() {
    if (this.musicEl) {
      this.musicEl.pause();
      this.musicEl.src = '';
      this.musicEl = null;
    }
    this.currentMusicUrl = null;
  }

  private tryLocalMp3(url: string): Promise<boolean> {
    if (this.missingUrls.has(url)) return Promise.resolve(false);
    return new Promise((resolve) => {
      const a = new Audio(url);
      a.volume = 0.65;
      a.muted = this.muted;
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (!ok) this.missingUrls.add(url);
        resolve(ok);
      };
      a.onerror = () => done(false);
      a.oncanplay = () => {
        a.play()
          .then(() => done(true))
          .catch(() => done(false));
      };
      // Guard fast fallback if file is 404 HTML
      window.setTimeout(() => done(false), 380);
    });
  }

  public playFx(fx: FxName, noteIndex = 0) {
    if (this.muted) return;
    const mp3 = FX_MP3_MAP[fx];
    if (mp3 && !this.missingUrls.has(mp3)) {
      // Try mp3 in background, fallback immediately if it fails
      this.tryLocalMp3(mp3).then((ok) => {
        if (!ok) this.playSynth(fx, noteIndex);
      });
      return;
    }
    this.playSynth(fx, noteIndex);
  }

  private playSynth(fx: FxName, noteIndex = 0) {
    switch (fx) {
      case 'note': {
        const f = MARIMBA_SCALE[Math.abs(noteIndex) % MARIMBA_SCALE.length];
        this.playTone(f, 0.24, 'sine', 0.14);
        this.playTone(f * 2, 0.12, 'triangle', 0.04);
        break;
      }
      case 'hit': {
        this.playTone(659.25, 0.12, 'triangle', 0.12, 0);
        this.playTone(987.77, 0.18, 'sine', 0.11, 0.06);
        break;
      }
      case 'miss': {
        this.playTone(195, 0.16, 'sawtooth', 0.07, 0, 140);
        this.playTone(155, 0.22, 'triangle', 0.09, 0.06, 110);
        break;
      }
      case 'level': {
        this.playTone(523.25, 0.14, 'triangle', 0.11, 0);
        this.playTone(659.25, 0.14, 'triangle', 0.11, 0.07);
        this.playTone(783.99, 0.16, 'triangle', 0.12, 0.14);
        this.playTone(1046.5, 0.3, 'sine', 0.14, 0.21);
        break;
      }
      case 'tick': {
        this.playTone(880, 0.06, 'square', 0.035, 0);
        break;
      }
      case 'finish': {
        // Warm sleigh-bell cadence
        this.playTone(783.99, 0.18, 'triangle', 0.13, 0);
        this.playTone(659.25, 0.18, 'triangle', 0.13, 0.11);
        this.playTone(523.25, 0.34, 'sine', 0.15, 0.22);
        this.playTone(1046.5, 0.4, 'sine', 0.06, 0.24);
        break;
      }
      case 'reveal': {
        // Kahoot-like suspense swell chord
        this.playTone(261.63, 0.42, 'triangle', 0.08, 0);
        this.playTone(329.63, 0.42, 'triangle', 0.08, 0.08);
        this.playTone(392.0, 0.45, 'triangle', 0.09, 0.16);
        this.playTone(523.25, 0.55, 'sine', 0.11, 0.26);
        break;
      }
      case 'drum': {
        for (let i = 0; i < 8; i++) {
          this.playTone(110 + i * 10, 0.08, 'triangle', 0.06 + i * 0.008, i * 0.085);
        }
        break;
      }
      case 'fanfare': {
        const notes = [
          { f: 523.25, t: 0, d: 0.14 },
          { f: 659.25, t: 0.12, d: 0.14 },
          { f: 783.99, t: 0.24, d: 0.18 },
          { f: 1046.5, t: 0.42, d: 0.55 },
          { f: 783.99, t: 0.42, d: 0.5 },
          { f: 659.25, t: 0.42, d: 0.5 },
        ];
        notes.forEach((n) => this.playTone(n.f, n.d, 'triangle', 0.12, n.t));
        break;
      }
    }
  }
}

export const festiveAudio = new FestiveAudio();
