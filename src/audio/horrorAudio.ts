// Realistic Web Audio API Horror Sound Synthesizer
// Generates cavernous impulse reverb, formant-filtered girl ghost laugh,
// binaural whispers, heavy door creaks, wet squish footsteps, radio static,
// heartbeat pulses, and dissonant jumpscare stingers with zero external files.

class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous ambience nodes
  private ambienceActive = false;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;

  // Continuous radio static nodes
  private radioSource: AudioBufferSourceNode | null = null;
  private radioGain: GainNode | null = null;
  private radioFilter: BiquadFilterNode | null = null;
  private carrierOsc: OscillatorNode | null = null;
  private carrierGain: GainNode | null = null;

  // Silent Hill 2 Pocket Radio proximity monster detector
  private pocketSource: AudioBufferSourceNode | null = null;
  private pocketGain: GainNode | null = null;
  private pocketCrackleGain: GainNode | null = null;
  private pocketCrackleOsc: OscillatorNode | null = null;

  private enabled = false;
  private volume = 0.8;
  private waveformArray = new Uint8Array(64);

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      // Soft limiter compressor to keep loud scares punchy without clipping
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 12;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.2;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.waveformArray = new Uint8Array(this.analyser.frequencyBinCount);

      this.masterGain.connect(compressor);
      compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Build mathematical dark corridor reverb impulse (3.4s cold concrete decay)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(3.4, 2.8);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.55;
      this.reverbSend.connect(this.reverbNode);
      this.reverbNode.connect(this.masterGain);

      // Build reusable 4-second pink/brown textured noise buffer
      this.noiseBuffer = this.createNoiseBuffer(4.0);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private createImpulseResponse(duration: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const white = Math.random() * 2 - 1;
        // Darken high frequencies as tail decays (concrete hallway absorption)
        last = last * 0.68 + white * 0.32;
        data[i] = last * Math.pow(1 - t, decay);
      }
    }
    return impulse;
  }

  private createNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public enable(): void {
    const ctx = this.ensureContext();
    this.enabled = true;
    this.masterGain?.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.12);
    this.startAmbience();
  }

  public disable(): void {
    this.enabled = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
    this.stopRadioStatic();
    this.setPocketRadioProximity(0);
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  public getWaveformData(): Uint8Array {
    if (!this.analyser || !this.enabled) {
      this.waveformArray.fill(128);
      return this.waveformArray;
    }
    this.analyser.getByteTimeDomainData(this.waveformArray);
    return this.waveformArray;
  }

  private startAmbience(): void {
    if (this.ambienceActive || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    this.ambienceActive = true;

    this.ambienceGain = ctx.createGain();
    this.ambienceGain.gain.value = 0.36;
    this.ambienceGain.connect(this.masterGain);

    // 1. Sub-bass dread drone (41 Hz & 42.8 Hz slow oppressive beating)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 145;
    droneFilter.connect(this.ambienceGain);

    this.droneOsc1 = ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.value = 41.2;

    this.droneOsc2 = ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 42.9;

    const droneSubGain = ctx.createGain();
    droneSubGain.gain.value = 0.42;
    this.droneOsc1.connect(droneSubGain);
    this.droneOsc2.connect(droneSubGain);
    droneSubGain.connect(droneFilter);

    this.droneOsc1.start();
    this.droneOsc2.start();

    // 2. Howling cold wind & rain hiss through cracked glass
    this.windSource = ctx.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 2.8;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 260;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = 0.38;

    this.windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambienceGain);
    if (this.reverbSend) windGain.connect(this.reverbSend);
    this.windSource.start();
  }

  // Real-time radio dial static + heterodyne tuning tone
  public updateRadioTuning(freqMhz: number, active: boolean): void {
    if (!this.enabled || !active) {
      this.stopRadioStatic();
      return;
    }

    const ctx = this.ensureContext();
    if (!this.masterGain || !this.noiseBuffer) return;

    if (!this.radioSource) {
      this.radioSource = ctx.createBufferSource();
      this.radioSource.buffer = this.noiseBuffer;
      this.radioSource.loop = true;

      this.radioFilter = ctx.createBiquadFilter();
      this.radioFilter.type = 'bandpass';
      this.radioFilter.frequency.value = 1800;
      this.radioFilter.Q.value = 1.4;

      this.radioGain = ctx.createGain();
      this.radioGain.gain.value = 0.16;

      this.radioSource.connect(this.radioFilter);
      this.radioFilter.connect(this.radioGain);
      this.radioGain.connect(this.masterGain);
      this.radioSource.start();

      this.carrierOsc = ctx.createOscillator();
      this.carrierOsc.type = 'sine';
      this.carrierOsc.frequency.value = 1200;
      this.carrierGain = ctx.createGain();
      this.carrierGain.gain.value = 0;
      this.carrierOsc.connect(this.carrierGain);
      this.carrierGain.connect(this.masterGain);
      if (this.reverbSend) this.carrierGain.connect(this.reverbSend);
      this.carrierOsc.start();
    }

    const distTo1044 = Math.abs(freqMhz - 104.4);
    const now = ctx.currentTime;

    if (this.radioFilter && this.radioGain) {
      const center = 900 + ((freqMhz - 88) / 20) * 2100;
      this.radioFilter.frequency.setTargetAtTime(center, now, 0.04);
      // Drop static slightly when locked onto 104.4 MHz so whispers stand out
      const staticLvl = distTo1044 < 0.35 ? 0.09 : 0.2;
      this.radioGain.gain.setTargetAtTime(staticLvl, now, 0.05);
    }

    if (this.carrierOsc && this.carrierGain) {
      if (distTo1044 < 2.2) {
        const whistleFreq = 420 + distTo1044 * 680;
        const whistleAmp = distTo1044 < 0.25 ? 0.03 : 0.075 * (1 - distTo1044 / 2.2);
        this.carrierOsc.frequency.setTargetAtTime(whistleFreq, now, 0.03);
        this.carrierGain.gain.setTargetAtTime(whistleAmp, now, 0.04);
      } else {
        this.carrierGain.gain.setTargetAtTime(0, now, 0.05);
      }
    }
  }

  public stopRadioStatic(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.radioGain) this.radioGain.gain.setTargetAtTime(0, now, 0.05);
    if (this.carrierGain) this.carrierGain.gain.setTargetAtTime(0, now, 0.05);
  }

  // Spine-chilling Girl Ghost Laugh:
  // Synthesized spectral child-female laugh ("he-he-he... ha-ha...") with
  // dual-formant vocal tract resonance, breathy aspiration, vibrato & cold hall reverb.
  public playGirlGhostLaugh(pan = 0, intensity = 1): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, pan)), now);
    panner.connect(this.masterGain);
    panner.connect(this.reverbSend);

    // 6 eerie descending giggles: quick nervous bursts then trailing hollow laugh
    const syllables = [
      { t: 0.0, dur: 0.14, pitch: 540, f1: 380, f2: 2250, amp: 0.38 },
      { t: 0.19, dur: 0.13, pitch: 515, f1: 420, f2: 2150, amp: 0.42 },
      { t: 0.37, dur: 0.15, pitch: 485, f1: 520, f2: 1950, amp: 0.48 },
      { t: 0.58, dur: 0.17, pitch: 455, f1: 660, f2: 1700, amp: 0.50 },
      { t: 0.81, dur: 0.22, pitch: 420, f1: 720, f2: 1520, amp: 0.44 },
      { t: 1.09, dur: 0.42, pitch: 365, f1: 680, f2: 1320, amp: 0.34 },
    ];

    syllables.forEach((s, idx) => {
      const start = now + s.t;
      const end = start + s.dur;

      // Glottal harmonic source (sawtooth + triangle)
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(s.pitch * (1 + (Math.random() - 0.5) * 0.03), start);
      osc.frequency.exponentialRampToValueAtTime(s.pitch * (idx === 5 ? 0.72 : 0.91), end);

      // Eerie pitch tremor
      const vib = ctx.createOscillator();
      vib.frequency.value = 6.5 + idx * 0.6;
      const vibGain = ctx.createGain();
      vibGain.gain.value = 11;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);
      vib.start(start);
      vib.stop(end + 0.05);

      // Breathy throat air noise
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer!;
      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.value = 2400;
      breathFilter.Q.value = 1.6;
      const breathGain = ctx.createGain();
      breathGain.gain.value = 0.55;
      breath.connect(breathFilter);
      breathFilter.connect(breathGain);

      // Vocal Formants F1 & F2
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(s.f1, start);
      f1.Q.value = 5.5;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(s.f2, start);
      f2.Q.value = 7.5;

      const env = ctx.createGain();
      const peak = s.amp * intensity;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(f1);
      osc.connect(f2);
      breathGain.connect(f1);
      breathGain.connect(f2);
      f1.connect(env);
      f2.connect(env);
      env.connect(panner);

      osc.start(start);
      osc.stop(end + 0.05);
      breath.start(start, Math.random() * 1.5, s.dur + 0.05);
    });
  }

  // Creepy Ghost Whisper / EVP breath behind your neck
  public playGhostWhisper(pan = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.value = 8;
    formant.frequency.setValueAtTime(950, now);
    formant.frequency.linearRampToValueAtTime(2100, now + 0.45);
    formant.frequency.linearRampToValueAtTime(750, now + 1.1);
    formant.frequency.linearRampToValueAtTime(1750, now + 1.6);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.55, now + 0.25);
    env.gain.linearRampToValueAtTime(0.18, now + 0.65);
    env.gain.linearRampToValueAtTime(0.48, now + 1.15);
    env.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan, now);

    src.connect(formant);
    formant.connect(env);
    env.connect(panner);
    panner.connect(this.masterGain);
    panner.connect(this.reverbSend);

    src.start(now, Math.random(), 2.0);
  }

  // Heavy Timber Door Creaking open slowly
  public playDoorCreak(pan = -0.7): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.linearRampToValueAtTime(118, now + 0.5);
    osc.frequency.linearRampToValueAtTime(54, now + 1.35);

    const woodRes = ctx.createBiquadFilter();
    woodRes.type = 'bandpass';
    woodRes.frequency.setValueAtTime(380, now);
    woodRes.frequency.linearRampToValueAtTime(640, now + 0.6);
    woodRes.Q.value = 9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.32, now + 0.15);
    env.gain.linearRampToValueAtTime(0.14, now + 0.7);
    env.gain.linearRampToValueAtTime(0.28, now + 1.0);
    env.gain.exponentialRampToValueAtTime(0.001, now + 1.45);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan, now);

    osc.connect(woodRes);
    woodRes.connect(env);
    env.connect(panner);
    panner.connect(this.masterGain);
    panner.connect(this.reverbSend);

    osc.start(now);
    osc.stop(now + 1.5);
  }

  // Wet Organic Squish / Flesh Footstep
  public playSquishScare(pan = -0.5): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'bandpass';
    wetFilter.Q.value = 6.5;
    wetFilter.frequency.setValueAtTime(1400, now);
    wetFilter.frequency.exponentialRampToValueAtTime(220, now + 0.18);
    wetFilter.frequency.exponentialRampToValueAtTime(980, now + 0.32);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.65, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan, now);

    src.connect(wetFilter);
    wetFilter.connect(env);
    env.connect(panner);
    panner.connect(this.masterGain);
    panner.connect(this.reverbSend);

    src.start(now, Math.random(), 0.4);
  }

  // Sharp Fingernail Tap / Scratch on Rain Glass
  public playWindowScratch(pan = 0.75): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    [0, 0.18, 0.39].forEach((offset, idx) => {
      const start = now + offset;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer!;

      const glassFilter = ctx.createBiquadFilter();
      glassFilter.type = 'highpass';
      glassFilter.frequency.value = 3200 + idx * 450;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.36, start + 0.01);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, start);

      src.connect(glassFilter);
      glassFilter.connect(env);
      env.connect(panner);
      panner.connect(this.masterGain!);
      panner.connect(this.reverbSend!);

      src.start(start, Math.random(), 0.14);
    });
  }

  // Realistic Panic Heartbeat (lub-dub)
  public playHeartbeat(intensity = 0.6): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    const beats = [
      { t: 0, f1: 72, f2: 34, amp: 0.48 * intensity },
      { t: 0.19, f1: 60, f2: 30, amp: 0.35 * intensity },
    ];

    beats.forEach((b) => {
      const start = now + b.t;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.f1, start);
      osc.frequency.exponentialRampToValueAtTime(b.f2, start + 0.14);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(b.amp, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.16);

      osc.connect(env);
      env.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  // Mechanical Heavy Deadbolt / Flashlight Switch Click
  public playSwitchClick(heavy = false): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = heavy ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(heavy ? 180 : 950, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 48 : 220, now + (heavy ? 0.09 : 0.03));

    const env = ctx.createGain();
    env.gain.setValueAtTime(heavy ? 0.45 : 0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.11 : 0.04));

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Terrifying Dissonant Jumpscare Screamer + Sub Impact
  public playJumpscare(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    // Sub slam
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.65);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.95, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.8);

    // Dissonant shriek cluster
    [587, 622, 830, 1175, 1660].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.76, now + 0.9);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

      osc.connect(g);
      g.connect(this.masterGain!);
      g.connect(this.reverbSend!);
      osc.start(now);
      osc.stop(now + 1.0);
    });

    // Harsh noise burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.75, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    noise.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now, 0, 0.75);
  }

  // Silent Hill 2 Iconic Pocket Radio Proximity Static (0 = silent, 1 = monster right behind you)
  public setPocketRadioProximity(level: number): void {
    if (!this.enabled || level <= 0.02) {
      if (this.ctx && this.pocketGain) {
        this.pocketGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      if (this.ctx && this.pocketCrackleGain) {
        this.pocketCrackleGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!this.masterGain || !this.noiseBuffer) return;

    if (!this.pocketSource) {
      this.pocketSource = ctx.createBufferSource();
      this.pocketSource.buffer = this.noiseBuffer;
      this.pocketSource.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 2600;
      hp.Q.value = 0.9;

      this.pocketGain = ctx.createGain();
      this.pocketGain.gain.value = 0;

      this.pocketSource.connect(hp);
      hp.connect(this.pocketGain);
      this.pocketGain.connect(this.masterGain);
      this.pocketSource.start();

      // Harsh low-rate digital/FM crackle modulator
      this.pocketCrackleOsc = ctx.createOscillator();
      this.pocketCrackleOsc.type = 'square';
      this.pocketCrackleOsc.frequency.value = 18;
      this.pocketCrackleGain = ctx.createGain();
      this.pocketCrackleGain.gain.value = 0;

      const crackleFilter = ctx.createBiquadFilter();
      crackleFilter.type = 'bandpass';
      crackleFilter.frequency.value = 1600;
      crackleFilter.Q.value = 3.5;

      this.pocketCrackleOsc.connect(crackleFilter);
      crackleFilter.connect(this.pocketCrackleGain);
      this.pocketCrackleGain.connect(this.masterGain);
      this.pocketCrackleOsc.start();
    }

    const clamped = Math.max(0, Math.min(1, level));
    const now = ctx.currentTime;
    this.pocketGain?.gain.setTargetAtTime(clamped * 0.24, now, 0.08);
    this.pocketCrackleGain?.gain.setTargetAtTime(clamped * 0.09, now, 0.08);
    if (this.pocketCrackleOsc) {
      this.pocketCrackleOsc.frequency.setTargetAtTime(11 + clamped * 34, now, 0.1);
    }
  }

  // Silent Hill Otherworld Air-Raid Siren Transition
  public playOtherworldSiren(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    [1.0, 1.015].forEach((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145 * detune, now);
      osc.frequency.exponentialRampToValueAtTime(495 * detune, now + 2.2);
      osc.frequency.setValueAtTime(495 * detune, now + 3.4);
      osc.frequency.exponentialRampToValueAtTime(135 * detune, now + 5.6);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1150;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.24, now + 1.1);
      env.gain.setValueAtTime(0.24, now + 3.5);
      env.gain.exponentialRampToValueAtTime(0.001, now + 5.8);

      osc.connect(lp);
      lp.connect(env);
      env.connect(this.masterGain!);
      env.connect(this.reverbSend!);
      osc.start(now);
      osc.stop(now + 6.0);
    });
  }

  // Heavy Metallic Blade Dragging on Concrete (Pyramid-inspired pursuer)
  public playHeavyMetalDrag(pan = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const scrapeFilter = ctx.createBiquadFilter();
    scrapeFilter.type = 'bandpass';
    scrapeFilter.frequency.setValueAtTime(620, now);
    scrapeFilter.frequency.linearRampToValueAtTime(1480, now + 0.45);
    scrapeFilter.frequency.linearRampToValueAtTime(480, now + 1.05);
    scrapeFilter.Q.value = 11;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.42, now + 0.14);
    env.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, pan)), now);

    src.connect(scrapeFilter);
    scrapeFilter.connect(env);
    env.connect(panner);
    panner.connect(this.masterGain);
    panner.connect(this.reverbSend);
    src.start(now, Math.random(), 1.2);
  }

  // Steel Pipe Melee Swing & Impact
  public playPipeSwing(hit: boolean): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const whoosh = ctx.createBiquadFilter();
    whoosh.type = 'bandpass';
    whoosh.frequency.setValueAtTime(320, now);
    whoosh.frequency.exponentialRampToValueAtTime(1350, now + 0.11);
    whoosh.Q.value = 2.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.36, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(whoosh);
    whoosh.connect(env);
    env.connect(this.masterGain);
    src.start(now, Math.random(), 0.25);

    if (hit) {
      const thud = ctx.createOscillator();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(170, now + 0.06);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.28);
      const tGain = ctx.createGain();
      tGain.gain.setValueAtTime(0.65, now + 0.06);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      thud.connect(tGain);
      tGain.connect(this.masterGain);
      tGain.connect(this.reverbSend);
      thud.start(now + 0.06);
      thud.stop(now + 0.32);
    }
  }

  // Akira Yamaoka-inspired Lonely Detuned Minor Chord
  public playAkiraChord(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    // D minor add9 haunting voicing
    const notes = [146.83, 220.0, 261.63, 329.63, 349.23];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.008), start);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.11, start + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0005, start + 3.4);

      osc.connect(env);
      env.connect(this.masterGain!);
      env.connect(this.reverbSend!);
      osc.start(start);
      osc.stop(start + 3.5);
    });
  }

  public playItemPickup(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const t = now + i * 0.08;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.16, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(env);
      env.connect(this.masterGain!);
      env.connect(this.reverbSend!);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playLockedDoor(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    [0, 0.11].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.06);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.22, t);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(env);
      env.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  // Punchy 320ms Micro-Jumpscare Stinger (for sudden scares during exploration)
  public playMicroJumpscare(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.85, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    sub.connect(sGain);
    sGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.36);

    [740, 1046, 1480].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.32);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(g);
      g.connect(this.masterGain!);
      g.connect(this.reverbSend!);
      osc.start(now);
      osc.stop(now + 0.38);
    });

    const burst = ctx.createBufferSource();
    burst.buffer = this.noiseBuffer;
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.55, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    burst.connect(bGain);
    bGain.connect(this.masterGain);
    burst.start(now, Math.random(), 0.25);
  }

  // Eternal Darkness Sanity Hallucination: Reverse-swell whisper + warped chime
  public playSanityHallucination(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const bell = ctx.createOscillator();
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(311.13, now);
    bell.frequency.linearRampToValueAtTime(293.66, now + 1.4);

    const bEnv = ctx.createGain();
    bEnv.gain.setValueAtTime(0.001, now);
    bEnv.gain.exponentialRampToValueAtTime(0.28, now + 1.1);
    bEnv.gain.exponentialRampToValueAtTime(0.001, now + 1.7);

    bell.connect(bEnv);
    bEnv.connect(this.masterGain);
    bEnv.connect(this.reverbSend);
    bell.start(now);
    bell.stop(now + 1.8);

    this.playGhostWhisper((Math.random() - 0.5) * 1.4);
  }

  // Eternal Darkness Magickal Rune Cast (Pargon / Recover Sanity)
  public playRuneCast(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    [196, 293.66, 392, 587.33].forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.18, t + 0.05);
      env.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      osc.connect(env);
      env.connect(this.masterGain!);
      env.connect(this.reverbSend!);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  public playGunshot(kind: 'pistol' | 'shotgun' = 'pistol'): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dur = kind === 'shotgun' ? 0.34 : 0.2;

    const burst = ctx.createBufferSource();
    burst.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(kind === 'shotgun' ? 2800 : 3800, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(kind === 'shotgun' ? 0.9 : 0.62, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    burst.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbSend);
    burst.start(now, Math.random() * 0.5, dur + 0.05);

    const punch = ctx.createOscillator();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(kind === 'shotgun' ? 140 : 185, now);
    punch.frequency.exponentialRampToValueAtTime(38, now + 0.12);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.55, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    punch.connect(pGain);
    pGain.connect(this.masterGain);
    punch.start(now);
    punch.stop(now + 0.14);
  }

  public playCarDoor(enter = true): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(enter ? 120 : 95, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    thud.connect(g);
    g.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.14);

    if (enter) {
      // Ignition crank
      const ign = ctx.createOscillator();
      ign.type = 'sawtooth';
      ign.frequency.setValueAtTime(52, now + 0.12);
      ign.frequency.linearRampToValueAtTime(88, now + 0.34);
      ign.frequency.linearRampToValueAtTime(64, now + 0.52);
      const ig = ctx.createGain();
      ig.gain.setValueAtTime(0.001, now + 0.12);
      ig.gain.linearRampToValueAtTime(0.14, now + 0.22);
      ig.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      ign.connect(ig);
      ig.connect(this.masterGain);
      ign.start(now + 0.12);
      ign.stop(now + 0.58);
    }
  }

  public playCarHorn(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    [349.23, 440].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, now);
      g.gain.setValueAtTime(0.16, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      g.connect(this.reverbSend!);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  public playPoliceSirenBlip(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.linearRampToValueAtTime(1180, now + 0.35);
    osc.frequency.linearRampToValueAtTime(640, now + 0.72);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  public playCashPickup(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playWastedBoom(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.8, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    sub.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbSend);
    sub.start(now);
    sub.stop(now + 1.5);
  }

  public playCameraShutter(fatal = false): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    // Mechanical double-click antique shutter
    [0, 0.045].forEach((offset, idx) => {
      const t = now + offset;
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer!;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 3200 : 2100, t);
      bp.Q.setValueAtTime(3.2, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.65, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

      burst.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      burst.start(t, 0.1, 0.05);
    });

    // Flash bulb capacitor discharge + Fatal Frame exorcism shockwave
    const flash = ctx.createOscillator();
    flash.type = fatal ? 'sawtooth' : 'sine';
    flash.frequency.setValueAtTime(fatal ? 1680 : 1200, now);
    flash.frequency.exponentialRampToValueAtTime(fatal ? 190 : 420, now + (fatal ? 0.65 : 0.25));
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(fatal ? 0.36 : 0.14, now);
    fg.gain.exponentialRampToValueAtTime(0.001, now + (fatal ? 0.7 : 0.28));
    flash.connect(fg);
    fg.connect(this.masterGain);
    fg.connect(this.reverbSend);
    flash.start(now);
    flash.stop(now + 0.75);

    if (fatal) {
      // Sub-bass exorcism boom
      const boom = ctx.createOscillator();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(125, now);
      boom.frequency.exponentialRampToValueAtTime(32, now + 0.45);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.75, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      boom.connect(bg);
      bg.connect(this.masterGain);
      boom.start(now);
      boom.stop(now + 0.52);
    }
  }

  public playFatalLockChime(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain || !this.reverbSend) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(2220, now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

export const horrorAudio = new HorrorAudioEngine();
