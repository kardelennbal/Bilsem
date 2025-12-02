
import React, { useState, useEffect } from 'react';
import { playTTS, stopTTS } from '../services/geminiService';
import { playSFX } from '../services/audioUtils';

interface PatternGameProps { onBack: () => void; audioContext: AudioContext; }
const SYMBOLS = ['🔴', '🟦', '⭐', '🔺', '🍏', '🍌', '🐸', '🐱'];

export const PatternGame: React.FC<PatternGameProps> = ({ onBack, audioContext }) => {
  const [sequence, setSequence] = useState<string[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [answer, setAnswer] = useState<string>('');
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'success' | 'fail'>('none');

  // Intro TTS
  useEffect(() => {
    setTimeout(() => {
        playTTS("Tren kalkıyor! Sıradaki şekil hangisi olmalı? Aşağıdan seç bakalım.", audioContext);
    }, 500);

    return () => {
      stopTTS();
    };
  }, []);

  useEffect(() => { generatePattern(); }, [score]);

  const generatePattern = () => {
    setFeedback('none');
    const items = [...SYMBOLS].sort(() => 0.5 - Math.random()).slice(0, 3);
    const [A, B, C] = items;
    const type = Math.random() > 0.6 ? 'ABC' : (Math.random() > 0.5 ? 'AABB' : 'ABAB');
    
    let seq = [], corr = '';
    if (type === 'ABAB') { seq = [A, B, A, B, A]; corr = B; }
    else if (type === 'AABB') { seq = [A, A, B, B, A]; corr = A; }
    else { seq = [A, B, C, A, B]; corr = C; }

    setSequence(seq);
    setAnswer(corr);
    const opts = [corr, ...SYMBOLS.filter(s => s !== corr).sort(() => 0.5 - Math.random()).slice(0, 2)].sort(() => 0.5 - Math.random());
    setOptions(opts);
    if(score > 0) playSFX(audioContext, 'pop');
  };

  const handleSelect = (opt: string) => {
    if (feedback !== 'none') return;
    if (opt === answer) {
        setFeedback('success'); 
        playSFX(audioContext, 'success');
        setScore(s => s + 1); 
        playTTS("Aferin! Doğru bildin.", audioContext);
    } else {
        setFeedback('fail'); 
        playSFX(audioContext, 'fail');
        playTTS("Hata. Tekrar dene!", audioContext); 
        setTimeout(() => setFeedback('none'), 1000);
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen p-4 bg-[#E3F2FD] font-sans">
      <div className="w-full max-w-5xl flex justify-between items-center mb-12">
        <button onClick={onBack} className="bg-white text-blue-400 w-14 h-14 rounded-full font-bold shadow-jelly btn-press flex items-center justify-center border-2 border-blue-100">⬅️</button>
        <div className="bg-sugar-blue px-8 py-2 rounded-full shadow-jelly border-4 border-white text-white font-black text-2xl">ÖRÜNTÜ TRENİ 🚂</div>
        <div className="bg-white px-6 py-2 rounded-full font-bold text-blue-600 shadow-sm border-2 border-blue-100">🏆 {score}</div>
      </div>

      <div className="w-full max-w-6xl overflow-x-auto hide-scrollbar py-8 flex justify-center">
         <div className="flex items-end space-x-1 p-4">
             {/* Locomotive Head */}
            <div className="w-32 h-40 bg-sugar-red rounded-l-[3rem] rounded-tr-lg relative shadow-card border-b-8 border-red-700 flex items-center justify-center">
                 <div className="absolute -top-10 left-4 w-8 h-16 bg-black rounded-t-lg"></div>
                 <span className="text-6xl animate-bounce-sm">🚂</span>
            </div>
            
            {sequence.map((item, idx) => (
                <div key={idx} className="w-24 h-32 bg-white rounded-xl shadow-card border-b-8 border-gray-300 flex items-center justify-center relative animate-pop" style={{animationDelay: `${idx*100}ms`}}>
                    <span className="text-5xl">{item}</span>
                    <div className="absolute bottom-2 -left-3 w-4 h-2 bg-black opacity-50"></div>
                </div>
            ))}
            
            {/* Question Car */}
            <div className="w-24 h-32 bg-sugar-yellow rounded-xl shadow-card border-b-8 border-yellow-600 flex items-center justify-center animate-pulse">
                <span className="text-5xl font-black text-white">?</span>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-3 gap-8 mt-12">
        {options.map((opt, idx) => (
            <button key={idx} onClick={() => handleSelect(opt)} disabled={feedback !== 'none'} className={`w-32 h-32 rounded-full flex items-center justify-center text-6xl shadow-jelly btn-press border-8 border-white transition ${feedback === 'success' && opt === answer ? 'bg-green-400' : 'bg-sugar-blue text-white'}`}>
                {opt}
            </button>
        ))}
      </div>
    </div>
  );
};