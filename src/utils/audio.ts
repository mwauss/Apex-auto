/**
 * Web Audio API Sound System for trade confirms and losses.
 * Supports lazy AudioContext initialization and autoplay policies.
 */

let audioCtx: AudioContext | null = null;
let isMutedGlobal = false;

// Initialize mute state from localStorage if available
try {
  const saved = localStorage.getItem('titan-audio-muted');
  if (saved !== null) {
    isMutedGlobal = saved === 'true';
  }
} catch (e) {
  // Graceful fallback for sandbox environment constraints
}

/**
 * Gets the current Web Audio API initialization context
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  
  if (!audioCtx) {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    } catch (e) {
      console.warn('Web Audio API is not supported in this browser.', e);
    }
  }
  return audioCtx;
}

/**
 * Ensures the audio context is in a running state (resolves browser autoplay policy blocks)
 */
async function resumeContext(ctx: AudioContext): Promise<boolean> {
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
      return true;
    } catch (e) {
      console.debug('Failed to resume AudioContext (needs user interaction):', e);
      return false;
    }
  }
  return true;
}

/**
 * Check if audio is muted
 */
export function getIsMuted(): boolean {
  return isMutedGlobal;
}

/**
 * Set the muted state and persist it
 */
export function setIsMuted(muted: boolean): void {
  isMutedGlobal = muted;
  try {
    localStorage.setItem('titan-audio-muted', String(muted));
  } catch (e) {
    // Sandbox fallback
  }
}

/**
 * Play a high-pitched, crisp double beep on confirmed gains
 */
export async function playGainSound(): Promise<void> {
  if (isMutedGlobal) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const resumed = await resumeContext(ctx);
  if (!resumed) return;

  try {
    const playBeep = (freq: number, startDelay: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startDelay);
      
      // Zero out gain initially
      gainNode.gain.setValueAtTime(0, ctx.currentTime + startDelay);
      // Fast attack to a pleasant level
      gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + startDelay + 0.01);
      // Fast decay
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startDelay + duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(ctx.currentTime + startDelay);
      osc.stop(ctx.currentTime + startDelay + duration);
    };

    // Sophisticated dual-beep synth accent
    playBeep(880, 0, 0.08);       // Beep 1: High A (880Hz)
    playBeep(1109.73, 0.06, 0.1); // Beep 2: Higher C# (1110Hz), creating an uplifting major-third interval
  } catch (err) {
    console.debug('Error playing gain sound:', err);
  }
}

/**
 * Play a low-frequency, deep hum on a loss / crash
 */
export async function playLossSound(): Promise<void> {
  if (isMutedGlobal) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const resumed = await resumeContext(ctx);
  if (!resumed) return;

  try {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Use triangle wave for a warmer, clearer hum that isn't too piercing
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(130, ctx.currentTime); // Low F3 hum

    // Attack
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.20, ctx.currentTime + 0.02);
    // Exponential ramp down for smooth decay
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  } catch (err) {
    console.debug('Error playing loss sound:', err);
  }
}

/**
 * Play a custom synthesizer sound pattern by name
 */
export async function playCustomSound(soundName: string): Promise<void> {
  if (isMutedGlobal) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const resumed = await resumeContext(ctx);
  if (!resumed) return;

  try {
    if (soundName === 'sonar') {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);
    } else if (soundName === 'laser') {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1500, ctx.currentTime + 0.35);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    } else if (soundName === 'chord') {
      const playTone = (freq: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
      };

      playTone(523.25, 0.6); // C5
      playTone(659.25, 0.6); // E5
      playTone(783.99, 0.6); // G5
    } else if (soundName === 'siren') {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(12, ctx.currentTime); // 12Hz warble
      lfoGain.gain.setValueAtTime(150, ctx.currentTime); // pitch variation

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      lfo.start(ctx.currentTime);
      osc.start(ctx.currentTime);
      lfo.stop(ctx.currentTime + 0.6);
      osc.stop(ctx.currentTime + 0.6);
    } else if (soundName === 'warning') {
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);

        gainNode.gain.setValueAtTime(0, ctx.currentTime + start);
        gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + start + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };

      playTone(380, 0, 0.15);
      playTone(380, 0.18, 0.25);
    }
  } catch (err) {
    console.debug('Error playing custom sound:', err);
  }
}
