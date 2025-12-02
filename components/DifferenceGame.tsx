
import React, { useState, useEffect } from 'react';
import { playTTS, generateSceneImage, stopTTS } from '../services/geminiService';
import { playSFX } from '../services/audioUtils';

interface DifferenceGameProps { onBack: () => void; audioContext: AudioContext; }
const OBJECTS = ['🎈', '🐞', '🍄', '🌸', '🦋', '🐤', '🐛', '🍎'];
interface GameItem { id: number; emoji: string; x: number; y: number; isDifference: boolean; found: boolean; }

export const DifferenceGame: React.FC<DifferenceGameProps> = ({ onBack, audioContext }) => {
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [items, setItems] = useState<GameItem[]>([]);
  const [foundCount, setFoundCount] = useState(0);
  const [level, setLevel] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Intro TTS
  useEffect(() => {
    setTimeout(() => {
        playTTS("Dedektif modunu aç! İki resim arasındaki farkları bulabilir misin? Farklı olana dokun!", audioContext);
    }, 500);

    return () => {
      stopTTS();
    };
  }, []);

  useEffect(() => { loadLevel(); }, [level]);

  const loadLevel = async () => {
    setIsLoading(true); setFoundCount(0);
    const diffCount = level === 1 ? 3 : (level === 2 ? 5 : 6);
    // Don't play TTS here every time to avoid spamming if level just started
    if (level > 1) playTTS(`Seviye ${level}. ${diffCount} farkı bul!`, audioContext);
    
    try {
        const newBg = await generateSceneImage(['park', 'beach', 'forest', 'farm'][Math.floor(Math.random()*4)]);
        if (newBg) setBgImage(newBg);
        
        const newItems: GameItem[] = [];
        for (let i = 0; i < 5; i++) {
            newItems.push({ id: i, emoji: OBJECTS[Math.floor(Math.random()*OBJECTS.length)], x: 10+Math.random()*80, y: 10+Math.random()*80, isDifference: false, found: false });
        }
        for (let i = 0; i < diffCount; i++) {
            newItems.push({ id: i+100, emoji: OBJECTS[Math.floor(Math.random()*OBJECTS.length)], x: 10+Math.random()*80, y: 10+Math.random()*80, isDifference: true, found: false });
        }
        setItems(newItems);
    } catch(e) { console.error(e); } finally { setIsLoading(false); }
  };

  const handleItemClick = (item: GameItem) => {
    if (!item.isDifference || item.found) return;
    const newItems = items.map(it => it.id === item.id ? { ...it, found: true } : it);
    setItems(newItems);
    playSFX(audioContext, 'correct');
    setFoundCount(c => {
        const next = c + 1;
        if (next >= (level === 1 ? 3 : (level === 2 ? 5 : 6))) { 
            playSFX(audioContext, 'success');
            playTTS("Süpersin! Hepsini buldun!", audioContext); 
            setTimeout(() => setLevel(l=>l+1), 2000); 
        }
        else playTTS("Buldun!", audioContext);
        return next;
    });
  };

  const renderScene = (isRight: boolean) => (
      <div className="relative w-full aspect-video bg-white rounded-3xl overflow-hidden shadow-card border-8 border-white">
         {bgImage ? <img src={bgImage} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-green-100 flex items-center justify-center animate-pulse">🏞️ Yükleniyor...</div>}
         {items.map(item => {
             const show = !item.isDifference || (item.isDifference && !isRight);
             if (!show && !isRight) return null;
             return show && (
                <button key={item.id} onClick={() => !isRight && handleItemClick(item)} disabled={isRight || item.found} 
                    className={`absolute text-4xl transform -translate-x-1/2 -translate-y-1/2 hover:scale-125 transition ${item.found && item.isDifference ? 'opacity-50 ring-4 ring-green-400 rounded-full bg-white/80' : ''}`} 
                    style={{ left: `${item.x}%`, top: `${item.y}%` }}>
                    {item.emoji} {item.found && item.isDifference && '✅'}
                </button>
             );
         })}
      </div>
  );

  return (
    <div className="flex flex-col items-center min-h-screen p-4 bg-[#DCEDC8] font-sans">
      <div className="w-full max-w-6xl flex justify-between items-center mb-6">
        <button onClick={onBack} className="bg-white text-green-600 w-14 h-14 rounded-full font-bold shadow-jelly btn-press flex items-center justify-center border-2 border-green-100">⬅️</button>
        <div className="bg-sugar-green px-8 py-2 rounded-full shadow-jelly border-4 border-white text-white font-black text-2xl">FARK BULMACA</div>
        <div className="bg-white px-6 py-2 rounded-full font-bold text-green-600 shadow-sm border-2 border-green-100">Found: {foundCount}</div>
      </div>

      <div className="flex-1 w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
         <div className="relative transform hover:scale-105 transition duration-500">
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-yellow-300 text-yellow-900 px-4 py-1 rounded-full font-bold shadow-sm z-20 border-2 border-white animate-bounce-sm">Burası Farklı!</div>
            {renderScene(false)} 
         </div>
         <div className="relative opacity-90 transform scale-95">{renderScene(true)}</div>
      </div>
    </div>
  );
};