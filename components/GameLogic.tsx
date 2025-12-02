
import React, { useState, useEffect, useRef } from 'react';
import { playTTS, stopTTS } from '../services/geminiService';
import { playSFX } from '../services/audioUtils';
import { Character } from '../types';

interface GameLogicProps {
  onBack: () => void;
  audioContext: AudioContext;
  customCharacter?: Character;
}

const ANIMAL_SYMBOLS = ['🦒', '🐘', '🐻', '🦁', '🐯', '🐸', '🐨', '🐼'];

interface Clue {
  symbols: string[];
  result: string;
}

interface GameState {
  level: number;
  score: number;
  clues: Clue[];
  questionSymbols: string[];
  options: string[];
  correctAnswer: string;
}

export const GameLogic: React.FC<GameLogicProps> = ({ onBack, audioContext, customCharacter }) => {
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  
  const [clues, setClues] = useState<Clue[]>([]);
  const [questionSymbols, setQuestionSymbols] = useState<string[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [correctAnswer, setCorrectAnswer] = useState<string>("");
  const [feedback, setFeedback] = useState<'none' | 'success' | 'fail' | 'saved'>('none');

  const isInitialized = useRef(false);

  // Intro TTS
  useEffect(() => {
    setTimeout(() => {
        playTTS("Şifreyi çözmemize yardım et! Sol taraftaki ipuçlarına bakarak doğru rakamları bul.", audioContext);
    }, 500);

    return () => {
      stopTTS();
    };
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('kido_saved_game_v2');
      if (saved) {
        const state: GameState = JSON.parse(saved);
        setLevel(state.level);
        setScore(state.score);
        setClues(state.clues);
        setQuestionSymbols(state.questionSymbols);
        setOptions(state.options);
        setCorrectAnswer(state.correctAnswer);
        if (state.level > 1) playTTS(`Kaldığın yerden devam ediyorsun! Seviye ${state.level}`, audioContext);
      } else {
        generateLevel(1);
      }
    } catch (e) {
      console.error("Failed to load saved game", e);
      generateLevel(1);
    }
    isInitialized.current = true;
  }, []);

  useEffect(() => {
    if (!isInitialized.current || clues.length === 0) return;
    const state: GameState = { level, score, clues, questionSymbols, options, correctAnswer };
    localStorage.setItem('kido_saved_game_v2', JSON.stringify(state));
  }, [level, score, clues, questionSymbols, options, correctAnswer]);

  const generateLevel = (targetLevel: number) => {
    setFeedback('none');
    
    let selectedSymbols: string[] = [];
    if (customCharacter) {
        const others = [...ANIMAL_SYMBOLS].sort(() => 0.5 - Math.random()).slice(0, 2);
        selectedSymbols = [customCharacter.imageUrl, ...others];
        selectedSymbols.sort(() => 0.5 - Math.random());
    } else {
        const shuffledAnimals = [...ANIMAL_SYMBOLS].sort(() => 0.5 - Math.random());
        selectedSymbols = shuffledAnimals.slice(0, 3);
    }
    
    const symbolValues: { [key: string]: number } = {};
    const usedDigits = new Set<number>();
    
    selectedSymbols.forEach(symbol => {
      let digit;
      do { digit = Math.floor(Math.random() * 9) + 1; } while (usedDigits.has(digit));
      usedDigits.add(digit);
      symbolValues[symbol] = digit;
    });

    const newClues: Clue[] = [];
    for (let i = 0; i < 3; i++) {
        const rowSymbols = [...selectedSymbols].sort(() => 0.5 - Math.random());
        const rowValue = rowSymbols.map(s => symbolValues[s]).join(' ');
        newClues.push({ symbols: rowSymbols, result: rowValue });
    }
    setClues(newClues);

    const qSymbols = [...selectedSymbols].sort(() => 0.5 - Math.random());
    const answer = qSymbols.map(s => symbolValues[s]).join('');
    setQuestionSymbols(qSymbols);
    setCorrectAnswer(answer);

    const opts = new Set<string>();
    opts.add(answer);
    while (opts.size < 3) {
        const wrongAnswer = qSymbols.map(s => symbolValues[selectedSymbols[Math.floor(Math.random() * 3)]]).join('');
        if (wrongAnswer !== answer) opts.add(wrongAnswer);
    }
    setOptions(Array.from(opts).sort(() => 0.5 - Math.random()));
    
    if (targetLevel > 1) playTTS(`Harika! Seviye ${targetLevel}`, audioContext);
  };

  const handleManualSave = () => {
    setFeedback('saved');
    playSFX(audioContext, 'success');
    playTTS("Oyunun kaydedildi!", audioContext);
    const state: GameState = { level, score, clues, questionSymbols, options, correctAnswer };
    localStorage.setItem('kido_saved_game_v2', JSON.stringify(state));
    setTimeout(() => setFeedback(prev => prev === 'saved' ? 'none' : prev), 2000);
  };

  const handleOptionClick = (option: string) => {
    if (feedback !== 'none') return;
    if (option === correctAnswer) {
        setFeedback('success');
        playSFX(audioContext, 'success');
        setScore(s => s + 10);
        playTTS("Doğru cevap! Aferin sana!", audioContext);
        setTimeout(() => {
            const nextLevel = level + 1;
            setLevel(nextLevel);
            generateLevel(nextLevel);
        }, 1500);
    } else {
        setFeedback('fail');
        playSFX(audioContext, 'fail');
        playTTS("Hımm, tekrar dene bakalım!", audioContext);
        setTimeout(() => setFeedback('none'), 1500);
    }
  };

  const resetProgress = () => {
    if (confirm("Başa dönmek istiyor musun?")) {
        localStorage.removeItem('kido_saved_game_v2');
        setLevel(1);
        setScore(0);
        generateLevel(1);
    }
  };

  const renderSymbol = (symbol: string, isSmall: boolean = false) => {
    const isImage = symbol.startsWith('data:') || symbol.startsWith('http');
    if (isImage) {
        return <img src={symbol} alt="char" className={`object-contain drop-shadow-md transition-transform hover:scale-110 ${isSmall ? 'w-10 h-10' : 'w-16 h-16'}`} />;
    }
    return <span className={`drop-shadow-sm transition-transform hover:scale-110 cursor-default select-none ${isSmall ? 'text-4xl' : 'text-6xl'}`}>{symbol}</span>;
  };

  return (
    <div className="flex flex-col items-center min-h-screen p-4 font-sans text-gray-700">
      
      {/* Header */}
      <div className="w-full max-w-6xl flex justify-between items-center mb-6 bg-white/70 backdrop-blur-xl p-3 rounded-full shadow-lg border-4 border-white">
        <button onClick={onBack} className="bg-sugar-red text-white w-14 h-14 rounded-full font-bold shadow-jelly btn-press flex items-center justify-center border-2 border-white hover:bg-red-500">
           <span className="text-2xl">⬅️</span>
        </button>
        
        <div className="flex space-x-3">
             <button onClick={handleManualSave} className={`px-4 py-2 rounded-full font-bold shadow-jelly btn-press border-2 border-white flex items-center space-x-2 transition-colors ${feedback === 'saved' ? 'bg-sugar-green text-white' : 'bg-sugar-pink text-white'}`}>
                 <span>💾</span>
                 <span className="hidden md:inline">{feedback === 'saved' ? 'Kaydedildi!' : 'Kaydet'}</span>
             </button>

             <button onClick={resetProgress} className="bg-sugar-blue text-white px-6 py-2 rounded-full font-bold shadow-jelly btn-press border-2 border-white">
                 ⭐ Lv {level}
             </button>
             <div className="bg-sugar-yellow text-yellow-900 px-6 py-2 rounded-full font-black shadow-inner border-2 border-yellow-400 flex items-center">
                 🏆 {score}
             </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row w-full max-w-6xl gap-6 h-full flex-1 pb-4">
        
        {/* Left Panel: CLUES */}
        <div className="flex-1 bg-sugar-purple rounded-[3rem] p-4 shadow-card relative border-b-8 border-purple-700">
            <div className="bg-purple-100 h-full rounded-[2.5rem] p-6 flex flex-col shadow-inner relative border-4 border-purple-300">
                <div className="text-center mb-4">
                    <span className="bg-white/80 px-6 py-2 rounded-full font-black text-purple-600 tracking-widest text-lg shadow-sm">
                       🔍 İPUÇLARI
                    </span>
                </div>
                
                <div className="flex flex-col space-y-4 justify-center flex-1">
                    {clues.map((clue, idx) => (
                        <div key={idx} className="bg-white rounded-2xl p-3 flex items-center justify-between shadow-jelly border-2 border-purple-100 transform hover:scale-102 transition-all">
                            <div className="flex space-x-2 bg-purple-50 px-3 py-2 rounded-xl border border-purple-200">
                                {clue.symbols.map((s, i) => <div key={i}>{renderSymbol(s, true)}</div>)}
                            </div>
                            <div className="flex items-center space-x-2">
                                <span className="text-purple-300 text-2xl animate-pulse">➡</span>
                                <span className="text-4xl font-black text-purple-500 font-mono tracking-widest bg-purple-100 px-4 py-1 rounded-xl shadow-inner border border-purple-200">
                                    {clue.result}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>

        {/* Right Panel: QUESTION */}
        <div className="flex-1 bg-sugar-orange rounded-[3rem] p-4 shadow-card relative border-b-8 border-orange-600">
             <div className="bg-orange-50 h-full rounded-[2.5rem] p-6 flex flex-col shadow-inner relative border-4 border-orange-200">
                <div className="text-center mb-4">
                    <span className="bg-white/80 px-6 py-2 rounded-full font-black text-orange-600 tracking-widest text-lg shadow-sm">
                       ❓ ŞİFRE NE?
                    </span>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center">
                    {/* Question Symbols */}
                    <div className="bg-white rounded-[2rem] p-6 mb-8 w-full flex justify-center space-x-2 md:space-x-6 shadow-jelly border-4 border-orange-100 relative transform rotate-1 hover:rotate-0 transition-transform">
                        <div className="absolute -top-3 w-32 h-6 bg-yellow-200/50 rounded-full blur-md"></div>
                        {questionSymbols.map((s, i) => (
                             <div key={i} className="w-20 h-20 md:w-24 md:h-24 bg-orange-50 rounded-2xl flex items-center justify-center shadow-inner border-2 border-orange-100 animate-bounce-sm" style={{animationDelay: `${i*100}ms`}}>
                                 {renderSymbol(s, false)}
                             </div>
                        ))}
                    </div>

                    {/* Answer Options */}
                    <div className="grid grid-cols-1 gap-4 w-full">
                        {options.map((opt, idx) => {
                            const isCorrect = opt === correctAnswer;
                            let colorClass = 'bg-white text-gray-700 hover:bg-yellow-50';
                            if (feedback === 'success' && isCorrect) colorClass = 'bg-sugar-green text-white ring-4 ring-green-200';
                            if (feedback === 'fail' && !isCorrect) colorClass = 'bg-gray-200 text-gray-400 opacity-50';
                            
                            return (
                                <button
                                    key={idx}
                                    onClick={() => handleOptionClick(opt)}
                                    disabled={feedback !== 'none' && feedback !== 'saved'}
                                    className={`
                                        py-4 rounded-2xl text-5xl font-black shadow-jelly btn-press border-4 border-transparent transition-all
                                        ${colorClass}
                                    `}
                                >
                                    {opt}
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};