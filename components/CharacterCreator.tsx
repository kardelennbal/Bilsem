
import React, { useState, useEffect } from 'react';
import { generateCharacterImage, editCharacterImage, playTTS, stopTTS } from '../services/geminiService';
import { playSFX } from '../services/audioUtils';
import { Character } from '../types';

interface CharacterCreatorProps { onBack: () => void; audioContext: AudioContext; onCharacterCreated: (char: Character) => void; }

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onBack, audioContext, onCharacterCreated }) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Intro TTS
  useEffect(() => {
    setTimeout(() => {
        playTTS("Hayalindeki karakteri bana söyle, senin için çizeyim! Mikrofona basman yeterli.", audioContext);
    }, 500);
    
    return () => {
      stopTTS();
    };
  }, []);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { playTTS("Sesli komut yok.", audioContext); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = 'tr-TR';
    recognition.onstart = () => { setIsListening(true); playTTS("Söyle bakalım...", audioContext); };
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (e: any) => { const text = e.results[0][0].transcript; setPrompt(text); playTTS(`${text}! Çiziyorum...`, audioContext); handleCreate(text); };
    recognition.start();
  };

  const handleCreate = async (text: string = prompt) => {
    if (!text) return;
    setIsLoading(true);
    playSFX(audioContext, 'magic');
    try {
      const image = generatedImage ? await editCharacterImage(generatedImage, text) : await generateCharacterImage(text);
      if (image) { 
          setGeneratedImage(image); 
          playSFX(audioContext, 'success');
          playTTS("İşte!", audioContext); 
      }
    } catch (e) { playTTS("Hata.", audioContext); } finally { setIsLoading(false); }
  };

  const handleSave = () => {
    if (generatedImage && !isSaving) {
        setIsSaving(true);
        playSFX(audioContext, 'success');
        playTTS("Kaydettim!", audioContext);
        
        // Delay navigation to show animation
        setTimeout(() => {
            onCharacterCreated({ id: Date.now().toString(), imageUrl: generatedImage, description: "Custom" });
            onBack();
        }, 1000);
    }
  };

  return (
    <div className="flex flex-col items-center h-full p-4 max-w-4xl mx-auto">
      <div className="w-full flex justify-between items-center mb-6">
        <button onClick={onBack} className="bg-white text-sugar-pink w-14 h-14 rounded-full font-bold shadow-jelly btn-press flex items-center justify-center border-2 border-pink-100">⬅️</button>
        <h2 className="text-3xl font-black text-sugar-pink tracking-wide bg-white px-8 py-2 rounded-full shadow-sm border-2 border-pink-100">KARAKTER ATÖLYESİ</h2>
        <div className="w-14"></div>
      </div>

      <div className="flex-1 w-full flex flex-col items-center justify-center space-y-10">
        <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-pink-300 via-purple-300 to-yellow-300 rounded-full blur-xl opacity-75 animate-spin-slow"></div>
            <div className="w-80 h-80 bg-white rounded-full shadow-card border-[16px] border-white flex items-center justify-center overflow-hidden relative z-10">
            {isLoading ? <div className="animate-spin text-7xl">🎨</div> : generatedImage ? <img src={generatedImage} className="w-full h-full object-contain p-4 animate-pop" /> : <div className="text-center"><span className="text-6xl animate-bounce-sm block">✨</span></div>}
            </div>
        </div>

        <div className="w-full max-w-lg bg-white p-6 rounded-[3rem] shadow-jelly border-4 border-pink-100 flex flex-col items-center space-y-4">
          <button onClick={startListening} className={`w-24 h-24 rounded-full text-5xl shadow-jelly btn-press border-4 border-white transition ${isListening ? 'bg-sugar-red text-white animate-pulse' : 'bg-sugar-blue text-white'}`}>
             {isListening ? '👂' : '🎤'}
          </button>
          
          <div className="w-full flex space-x-2 pt-4">
            <input type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Yaz..." className="flex-1 bg-gray-50 rounded-2xl px-4 text-lg border-2 border-gray-100" />
            <button onClick={() => handleCreate()} disabled={isLoading} className="bg-sugar-green text-white px-6 rounded-2xl font-black shadow-jelly btn-press border-2 border-white">ÇİZ</button>
          </div>
        </div>

        {generatedImage && (
            <button 
                onClick={handleSave} 
                disabled={isSaving}
                className={`
                    px-16 py-4 rounded-full text-2xl font-black shadow-jelly border-4 border-white transition-all duration-500 transform
                    ${isSaving 
                        ? 'bg-green-400 text-white scale-110 rotate-3 shadow-glow ring-4 ring-green-200' 
                        : 'bg-sugar-yellow text-yellow-900 btn-press animate-pop hover:scale-105'
                    }
                `}
            >
                {isSaving ? '✨ KAYDEDİLDİ! ✨' : '💾 KAYDET'}
            </button>
        )}
      </div>
    </div>
  );
};