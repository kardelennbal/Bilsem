
export function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function createPcmBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = Math.max(-1, Math.min(1, data[i])) * 32767;
  }
  return {
    data: arrayBufferToBase64(int16.buffer),
    mimeType: 'audio/pcm;rate=16000',
  };
}

export type SoundType = 'click' | 'pop' | 'success' | 'fail' | 'correct' | 'magic';

export function playSFX(ctx: AudioContext, type: SoundType) {
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});

  const t = ctx.currentTime;
  
  // Helper for soft envelopes
  const createSoftOsc = (type: OscillatorType, freq: number, start: number, dur: number, vol: number = 0.1) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    // Softer attack and release
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.02); 
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    
    osc.start(start);
    osc.stop(start + dur);
    return { osc, gain };
  };

  switch (type) {
    case 'click':
        // "Bloop" sound - Water drop style
        // Sine wave pitch bending up slightly then down
        const oscClick = ctx.createOscillator();
        const gainClick = ctx.createGain();
        oscClick.type = 'sine';
        oscClick.connect(gainClick);
        gainClick.connect(ctx.destination);
        
        oscClick.frequency.setValueAtTime(300, t);
        oscClick.frequency.linearRampToValueAtTime(450, t + 0.05);
        
        gainClick.gain.setValueAtTime(0, t);
        gainClick.gain.linearRampToValueAtTime(0.15, t + 0.01);
        gainClick.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        
        oscClick.start(t);
        oscClick.stop(t + 0.1);
        break;

    case 'pop':
        // "Pop" sound - Lip pop
        // Rapid pitch drop
        const oscPop = ctx.createOscillator();
        const gainPop = ctx.createGain();
        oscPop.type = 'sine';
        oscPop.connect(gainPop);
        gainPop.connect(ctx.destination);
        
        oscPop.frequency.setValueAtTime(600, t);
        oscPop.frequency.exponentialRampToValueAtTime(100, t + 0.1);
        
        gainPop.gain.setValueAtTime(0, t);
        gainPop.gain.linearRampToValueAtTime(0.1, t + 0.01);
        gainPop.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        
        oscPop.start(t);
        oscPop.stop(t + 0.1);
        break;

    case 'success':
        // "Ta-da!" - Pleasant Major Triad (C E G)
        // Using Sine waves for warmth
        [523.25, 659.25, 783.99].forEach((freq, i) => {
            const startTime = t + i * 0.08;
            createSoftOsc('sine', freq, startTime, 0.6, 0.1);
        });
        // High sparkle at the end
        createSoftOsc('sine', 1046.50, t + 0.24, 0.8, 0.05);
        break;

    case 'correct':
        // Soft ding
        createSoftOsc('sine', 880, t, 0.3, 0.1);
        createSoftOsc('triangle', 1760, t, 0.3, 0.02);
        break;

    case 'fail':
        // "Womp womp" - Soft, comical, not harsh
        // Triangle wave with low pass feel (simulated by low volume triangle)
        const o1 = ctx.createOscillator();
        const g1 = ctx.createGain();
        o1.type = 'triangle';
        o1.connect(g1);
        g1.connect(ctx.destination);
        
        // Note 1: Sliding down
        o1.frequency.setValueAtTime(300, t);
        o1.frequency.linearRampToValueAtTime(200, t + 0.3);
        g1.gain.setValueAtTime(0, t);
        g1.gain.linearRampToValueAtTime(0.1, t + 0.05);
        g1.gain.linearRampToValueAtTime(0, t + 0.3);
        o1.start(t);
        o1.stop(t + 0.3);

        // Note 2: Sliding down further
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.type = 'triangle';
        o2.connect(g2);
        g2.connect(ctx.destination);
        
        o2.frequency.setValueAtTime(190, t + 0.35);
        o2.frequency.linearRampToValueAtTime(100, t + 0.7);
        g2.gain.setValueAtTime(0, t + 0.35);
        g2.gain.linearRampToValueAtTime(0.1, t + 0.4);
        g2.gain.linearRampToValueAtTime(0, t + 0.7);
        o2.start(t + 0.35);
        o2.stop(t + 0.7);
        break;

    case 'magic':
        // Sparkles - Random high pitch sines
        for(let i=0; i<8; i++) {
            const freq = 1500 + Math.random() * 1000;
            const start = t + i * 0.04;
            createSoftOsc('sine', freq, start, 0.15, 0.05);
        }
        break;
  }
}
