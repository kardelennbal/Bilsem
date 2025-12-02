
import React, { useState, useEffect } from 'react';
import { playTTS, stopTTS } from '../services/geminiService';
import { playSFX } from '../services/audioUtils';

interface ShadowGameProps {
  onBack: () => void;
  audioContext: AudioContext;
}

const ITEMS = ['🦋', '🚗', '🐘', '🍦', '🚀', '🐱', '🦖', '🚲', '🌻', '🍎', '🧸', '🎈'];

export const ShadowGame: React.FC<ShadowGameProps> = ({ onBack, audioContext }) => {
  const [target, setTarget] = useState<string>('');
  const [options, setOptions] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [feedback, setFeedback] = useState<'none' | 'success' | 'fail'>('none');

  // Intro TTS
  useEffect(() => {
    setTimeout(() => {
        playTTS("Hoşgeldin! Ortadaki resmin gölgesini aşağıdan bulabilir misin?", audioContext);
    }, 500);

    return () => {
      stopTTS();
    };
  }, []);

  useEffect(() => { startRound(); }, [level]);

  const startRound = () => {
    setFeedback('none');
    const targetItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    setTarget(targetItem);
    const distractors = ITEMS.filter(i => i !== targetItem).sort(() => 0.5 - Math.random()).slice(0, 2);
    setOptions([targetItem, ...distractors].sort(() => 0.5 - Math.random()));
    if (level > 1) {
        // Only play short prompt on subsequent levels
        playSFX(audioContext, 'pop');
    }
  };

  const handleOptionClick = (item: string) => {
    if (feedback !== 'none') return;
    if (item === target) {
      setFeedback('success');
      playSFX(audioContext, 'success');
      setScore(s => s + 1);
      playTTS("Harika! Doğru gölge!", audioContext);
      setTimeout(() => setLevel(l => l + 1), 1500);
    } else {
      setFeedback('fail');
      playSFX(audioContext, 'fail');
      playTTS("Hayır, bu değil. Tekrar dene!", audioContext);
      setTimeout(() => setFeedback('none'), 1000);
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen p-4 font-sans bg-[#F3E5F5]">
      <div className="w-full max-w-4xl flex justify-between items-center mb-8">
        <button onClick={onBack} className="bg-white text-purple-400 w-14 h-14 rounded-full font-bold shadow-jelly btn-press flex items-center justify-center border-2 border-purple-100">⬅️</button>
        <div className="bg-sugar-purple px-8 py-2 rounded-full shadow-jelly border-4 border-white text-white font-black text-2xl">
           GÖLGE AVI
        </div>
        <div className="bg-white px-6 py-2 rounded-full font-bold text-purple-600 shadow-sm border-2 border-purple-100">🏆 {score}</div>
      </div>

      <div className="flex-1 w-full max-w-2xl flex flex-col items-center space-y-12">
        <div className="relative animate-float">
            <div className="absolute inset-0 bg-yellow-200 blur-3xl opacity-50 rounded-full"></div>
            <div className="w-64 h-64 bg-white rounded-full flex items-center justify-center shadow-card border-[12px] border-white relative z-10">
                 <span className="text-9xl drop-shadow-2xl">{target}</span>
            </div>
        </div>

        <div className="grid grid-cols-3 gap-6 w-full">
          {options.map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleOptionClick(item)}
              disabled={feedback !== 'none'}
              className={`
                aspect-square rounded-[2rem] flex items-center justify-center transition-all duration-300 border-8 btn-press shadow-jelly
                ${feedback === 'success' && item === target ? 'bg-green-400 border-green-200' : 
                  feedback === 'fail' && item !== target ? 'bg-red-200 border-red-100 opacity-50' : 
                  'bg-white border-white hover:bg-purple-50'}
              `}
            >
              <span className={`text-8xl transition-all duration-500 ${feedback === 'success' && item === target ? '' : 'filter brightness-0 opacity-80'}`}>
                {item}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};