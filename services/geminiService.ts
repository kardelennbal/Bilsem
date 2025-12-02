import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { base64ToUint8Array, decodeAudioData } from "./audioUtils";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Track the currently playing TTS source to prevent overlap
let currentTTSSource: AudioBufferSourceNode | null = null;

export const stopTTS = () => {
  if (currentTTSSource) {
    try {
      currentTTSSource.stop();
      currentTTSSource.disconnect();
    } catch (e) {
      // Ignore errors if already stopped
    }
    currentTTSSource = null;
  }
};

// --- TTS ---
export const playTTS = async (text: string, audioContext: AudioContext) => {
  try {
    // Stop any currently playing audio before fetching/playing new one
    stopTTS();

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: { parts: [{ text }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      const pcmData = base64ToUint8Array(base64Audio);
      const audioBuffer = await decodeAudioData(pcmData, audioContext, 24000, 1);
      
      // Stop again just in case another request started while we were awaiting
      stopTTS();

      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      
      currentTTSSource = source;
      
      source.onended = () => {
        if (currentTTSSource === source) {
          currentTTSSource = null;
        }
      };

      source.start();
    }
  } catch (error) {
    console.error("TTS Error:", error);
  }
};

// --- IMAGE GENERATION (Nano Banana) ---
export const generateCharacterImage = async (prompt: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A cute, 2D vector style illustration for kids: ${prompt}. White background.` }]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    return null;
  }
};

// --- IMAGE EDITING ---
export const editCharacterImage = async (imageBase64: string, prompt: string): Promise<string | null> => {
  try {
    // Strip header if present
    const base64Data = imageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `Edit this image: ${prompt}. Keep the style cute and child-friendly 2D vector art.`
          },
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Data
            }
          }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Edit Error:", error);
    return null;
  }
};

// --- COLORING PAGE GENERATION ---
export const generateColoringPage = async (prompt: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A black and white coloring page outline of ${prompt}. Simple lines, white background, for kids.` }]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Coloring Gen Error:", error);
    return null;
  }
};

// --- MAGIC COLORING (EDITING) ---
export const magicColorImage = async (imageBase64: string): Promise<string | null> => {
  try {
    const base64Data = imageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { text: "Color this image beautifully with vibrant colors for kids." },
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Data
            }
          }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Magic Color Error:", error);
    return null;
  }
};

// --- SCENE GENERATION ---
export const generateSceneImage = async (prompt: string): Promise<string | null> => {
   try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A cartoon scene of a ${prompt} with many distinct items. Bright colors, 2D vector art style.` }]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Scene Gen Error:", error);
    return null;
  }
}

// --- LIVE API (Assistant) ---
export const createLiveSession = async (
  onAudioData: (buffer: AudioBuffer) => void,
  onClose: () => void
) => {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  
  let currentSession: any = null;

  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
      },
      systemInstruction: 'You are a cheerful, funny, and helpful companion for a 5-year-old child. Speak simply, use emojis in your tone, and be encouraging. Your name is Kido.',
    },
    callbacks: {
      onopen: () => {
        console.log("Live session connected");
      },
      onmessage: async (message: LiveServerMessage) => {
        const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
           const pcmData = base64ToUint8Array(base64Audio);
           const audioBuffer = await decodeAudioData(pcmData, audioContext, 24000, 1);
           onAudioData(audioBuffer);
           
           // Playback
           // Note: Live API audio is separate from TTS system (different context/stream usually), 
           // but we aren't using the global source here to allow overlay if needed, 
           // though typically live conversation shouldn't overlap with static TTS.
           const source = audioContext.createBufferSource();
           source.buffer = audioBuffer;
           source.connect(audioContext.destination);
           source.start();
        }
      },
      onclose: () => {
        console.log("Live session closed");
        onClose();
      },
      onerror: (err) => {
        console.error("Live session error", err);
        onClose();
      }
    }
  });
  
  // Wait for connection
  currentSession = await sessionPromise;

  return {
    session: currentSession,
    close: () => {
      // No explicit close on the session object returned by connect yet, 
      // typically we just stop sending and let it time out or if the SDK adds .close()
      // We can trigger close via cleaning up the promise context if needed or just letting it drop.
      // For now, we rely on the caller to stop streaming.
    }
  };
};