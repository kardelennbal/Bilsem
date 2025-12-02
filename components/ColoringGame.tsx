
import React, { useState, useEffect, useRef } from 'react';
import { playTTS, generateColoringPage, magicColorImage, stopTTS } from '../services/geminiService';
import { playSFX } from '../services/audioUtils';

interface ColoringGameProps {
  onBack: () => void;
  audioContext: AudioContext;
}

const SYMBOLS = ['⭐', '🐸', '🐘', '🦋', '🐞', '🍄', '🍦'];
const COLORS = [
  { name: 'Kırmızı', hex: '#FF4757' },
  { name: 'Yeşil', hex: '#2ED573' },
  { name: 'Mavi', hex: '#1E90FF' },
  { name: 'Sarı', hex: '#FFA502' },
  { name: 'Mor', hex: '#A55EEA' },
  { name: 'Turuncu', hex: '#FF7F50' },
  { name: 'Pembe', hex: '#FF9FF3' },
  { name: 'Siyah', hex: '#2F3542' },
];

const CATEGORIES = [
  { id: 'Tavşan', label: 'Tavşan', emoji: '🐰' },
  { id: 'Kedi', label: 'Kedi', emoji: '🐱' },
  { id: 'Prenses', label: 'Prenses', emoji: '👸' },
  { id: 'Uzaylı', label: 'Uzaylı', emoji: '👽' },
  { id: 'Dinozor', label: 'Dinozor', emoji: '🦖' },
  { id: 'Araba', label: 'Araba', emoji: '🚗' },
];

const SAVED_CATEGORY_ID = 'SAVED_ARTWORKS';

interface GalleryImage {
  id: string;
  url: string;
  category: string;
  isColored: boolean;
}

export const ColoringGame: React.FC<ColoringGameProps> = ({ onBack, audioContext }) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [keyMapping, setKeyMapping] = useState<{symbol: string, color: string}[]>([]);
  const [question, setQuestion] = useState<string[]>([]);
  const [options, setOptions] = useState<string[][]>([]); 
  const [correctOption, setCorrectOption] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<'none' | 'success' | 'fail'>('none');

  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0].id);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [savedArtworks, setSavedArtworks] = useState<GalleryImage[]>(() => {
    try {
        const saved = localStorage.getItem('kido_saved_art');
        return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [activeImage, setActiveImage] = useState<GalleryImage | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedColor, setSelectedColor] = useState(COLORS[0].hex);
  const [tool, setTool] = useState<'brush' | 'eraser'>('brush');
  const [brushSize, setBrushSize] = useState(12);
  const isDrawing = useRef(false);
  const lastPos = useRef<{x: number, y: number} | null>(null);

  // Intro TTS
  useEffect(() => {
    setTimeout(() => {
        if (!isUnlocked) {
            playTTS("Galerinin kilidini açmak için şifreleri çözmelisin! Sembollerin rengini bul.", audioContext);
        }
    }, 500);

    return () => {
      stopTTS();
    };
  }, []);

  useEffect(() => {
    initPuzzle();
  }, []);

  useEffect(() => {
    localStorage.setItem('kido_saved_art', JSON.stringify(savedArtworks));
  }, [savedArtworks]);

  const initPuzzle = () => {
    setIsUnlocked(false);
    const shuffledSymbols = [...SYMBOLS].sort(() => 0.5 - Math.random()).slice(0, 3);
    const shuffledColors = [...COLORS].slice(0, 6).sort(() => 0.5 - Math.random()).slice(0, 3);
    
    const mapping = shuffledSymbols.map((s, i) => ({
      symbol: s,
      color: shuffledColors[i].hex
    }));
    setKeyMapping(mapping);

    const qSequence = [
      shuffledSymbols[Math.floor(Math.random()*3)],
      shuffledSymbols[Math.floor(Math.random()*3)],
      shuffledSymbols[Math.floor(Math.random()*3)]
    ];
    setQuestion(qSequence);

    const correctSeq = qSequence.map(s => mapping.find(m => m.symbol === s)!.color);
    setCorrectOption(correctSeq);

    const opts = [correctSeq];
    while (opts.length < 3) {
      const randomColors = [...COLORS].slice(0, 6);
      const randomSeq = [
        randomColors[Math.floor(Math.random()*6)].hex,
        randomColors[Math.floor(Math.random()*6)].hex,
        randomColors[Math.floor(Math.random()*6)].hex
      ];
      if (!opts.some(o => JSON.stringify(o) === JSON.stringify(randomSeq))) {
        opts.push(randomSeq);
      }
    }
    setOptions(opts.sort(() => 0.5 - Math.random()));
  };

  const handleOptionClick = (optColors: string[]) => {
    if (feedback !== 'none') return;

    if (JSON.stringify(optColors) === JSON.stringify(correctOption)) {
      setFeedback('success');
      playSFX(audioContext, 'success');
      playTTS("Süpersin! Galeri açıldı. Şimdi istediğin resmi boyayabilirsin.", audioContext);
      setTimeout(() => {
        setIsUnlocked(true);
      }, 1500);
    } else {
      setFeedback('fail');
      playSFX(audioContext, 'fail');
      playTTS("Dikkatli bak!", audioContext);
      setTimeout(() => setFeedback('none'), 1000);
    }
  };

  const handleGenerateImage = async (category: string = selectedCategory) => {
    setIsGenerating(true);
    playSFX(audioContext, 'magic');
    playTTS(`${category} çiziyorum, bekle...`, audioContext);
    try {
        const imageUrl = await generateColoringPage(category);
        if (imageUrl) {
            const newImg: GalleryImage = {
                id: Date.now().toString(),
                url: imageUrl,
                category: category,
                isColored: false
            };
            setGalleryImages(prev => [newImg, ...prev]);
            playSFX(audioContext, 'success');
            playTTS("Hazır!", audioContext);
        }
    } catch (e) {
        console.error(e);
    } finally {
        setIsGenerating(false);
    }
  };

  const startVoiceGeneration = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      playTTS("Sesli komut çalışmıyor.", audioContext);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'tr-TR';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
        setIsListening(true);
        playTTS("Dinliyorum...", audioContext);
    };

    recognition.onend = () => {
        setIsListening(false);
    };

    recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        playTTS(`${text} çiziyorum!`, audioContext);
        handleGenerateImage(text);
    };
    
    recognition.onerror = () => {
        setIsListening(false);
    };

    recognition.start();
  };

  const handleMagicPaint = async () => {
    if (!activeImage) return;
    setIsGenerating(true);
    playSFX(audioContext, 'magic');
    playTTS("Sihirli boya fırçası!", audioContext);
    try {
        const coloredUrl = await magicColorImage(activeImage.url);
        if (coloredUrl) {
            const updatedImg = { ...activeImage, url: coloredUrl, isColored: true };
            setActiveImage(updatedImg);
            playSFX(audioContext, 'success');
        }
    } catch (e) {
        console.error(e);
    } finally {
        setIsGenerating(false);
    }
  };

  const handleSaveArtwork = async () => {
      if (!activeImage || !canvasRef.current) return;
      setIsGenerating(true);
      playSFX(audioContext, 'magic');
      playTTS("Resmini kaydediyorum...", audioContext);

      try {
        const canvas = canvasRef.current;
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const ctx = tempCanvas.getContext('2d');
        
        if (ctx) {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = activeImage.url;
            await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; });
            
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
            ctx.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);
            ctx.drawImage(canvas, 0, 0);
            
            const finalUrl = tempCanvas.toDataURL('image/png');
            const newArtwork: GalleryImage = {
                id: Date.now().toString(),
                url: finalUrl,
                category: SAVED_CATEGORY_ID,
                isColored: true
            };
            setSavedArtworks(prev => [newArtwork, ...prev]);
            playSFX(audioContext, 'success');
            playTTS("Kaydettim!", audioContext);
        }
      } catch (err) {
          console.error("Save failed", err);
      } finally {
          setIsGenerating(false);
      }
  };

  // Drawing Logic (Same as before)
  const startDrawing = (e: React.PointerEvent) => {
    isDrawing.current = true;
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    lastPos.current = { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  };
  const draw = (e: React.PointerEvent) => {
    if (!isDrawing.current || !lastPos.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(x, y);
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = brushSize * 2;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = selectedColor;
      ctx.lineWidth = brushSize;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPos.current = { x, y };
  };
  const stopDrawing = () => { isDrawing.current = false; lastPos.current = null; };
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    playSFX(audioContext, 'magic');
    playTTS("Sayfa temizlendi!", audioContext);
  };

  // --- RENDER ---

  // 1. ACTIVE PAINTING MODE
  if (isUnlocked && activeImage) {
      return (
        <div className="flex flex-col items-center min-h-screen p-4 bg-[#FFEFD5]">
             <div className="w-full max-w-5xl flex justify-between items-center mb-4 bg-white/80 backdrop-blur rounded-full p-3 shadow-jelly border-4 border-white">
                <button onClick={() => setActiveImage(null)} className="bg-sugar-blue text-white px-6 py-2 rounded-full shadow-jelly btn-press font-bold border-2 border-white">
                    ⬅️ Galeri
                </button>
                <div className="flex space-x-2">
                   {!activeImage.isColored && activeImage.category !== SAVED_CATEGORY_ID && (
                      <button onClick={handleMagicPaint} disabled={isGenerating} className="bg-sugar-purple text-white px-4 py-2 rounded-full font-bold shadow-jelly btn-press border-2 border-white">
                          ✨ AI Boya
                      </button>
                    )}
                   <button onClick={handleSaveArtwork} disabled={isGenerating} className="bg-sugar-green text-white px-4 py-2 rounded-full font-bold shadow-jelly btn-press border-2 border-white">
                      💾 Kaydet
                   </button>
                   <button onClick={clearCanvas} className="bg-gray-200 text-gray-600 px-4 py-2 rounded-full font-bold shadow-jelly btn-press border-2 border-white">
                      🗑️
                   </button>
                </div>
            </div>

            <div className="flex-1 flex flex-col items-center w-full max-w-5xl">
                <div className="bg-white rounded-[2rem] shadow-card border-8 border-white relative w-full max-w-[50vh] aspect-square overflow-hidden touch-none rotate-1 mb-6">
                    {isGenerating && <div className="flex items-center justify-center w-full h-full bg-gray-50 absolute z-20 opacity-80"><div className="animate-spin text-6xl">🎨</div></div>}
                    <img src={activeImage.url} alt="Coloring" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
                    <canvas
                      ref={canvasRef} width={1024} height={1024}
                      className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
                      onPointerDown={startDrawing} onPointerMove={draw} onPointerUp={stopDrawing} onPointerLeave={stopDrawing}
                    />
                </div>

                <div className="w-full max-w-4xl bg-white rounded-[2.5rem] shadow-jelly p-4 flex flex-col md:flex-row items-center justify-between gap-4 border-4 border-white/50">
                    <div className="flex space-x-3 bg-gray-100 p-2 rounded-2xl">
                        <button onClick={() => setTool('brush')} className={`p-3 rounded-xl text-2xl transition ${tool === 'brush' ? 'bg-white shadow-sm scale-110' : 'opacity-50'}`}>🖌️</button>
                        <button onClick={() => setTool('eraser')} className={`p-3 rounded-xl text-2xl transition ${tool === 'eraser' ? 'bg-white shadow-sm scale-110' : 'opacity-50'}`}>🧼</button>
                    </div>

                    <div className="flex space-x-2 overflow-x-auto p-2">
                        {COLORS.map(c => (
                            <button
                                key={c.hex} onClick={() => { setSelectedColor(c.hex); setTool('brush'); playSFX(audioContext, 'click'); }}
                                className={`w-12 h-12 rounded-full border-4 transition-transform ${selectedColor === c.hex && tool === 'brush' ? 'border-black scale-125 z-10' : 'border-white shadow-sm'}`}
                                style={{ backgroundColor: c.hex }}
                            />
                        ))}
                    </div>

                     <div className="flex items-center space-x-3 bg-gray-100 p-2 rounded-2xl">
                        {[6, 12, 24].map(size => (
                            <button key={size} onClick={() => { setBrushSize(size); playSFX(audioContext, 'click'); }} 
                                className={`rounded-full bg-gray-400 border-2 border-white transition ${brushSize === size ? 'bg-black scale-110' : ''}`} 
                                style={{width: size+15, height: size+15}} 
                            />
                        ))}
                     </div>
                </div>
            </div>
        </div>
      )
  }

  // 2. GALLERY MODE
  if (isUnlocked) {
    const isSavedTab = selectedCategory === SAVED_CATEGORY_ID;
    const currentImages = isSavedTab ? savedArtworks : galleryImages.filter(img => img.category === selectedCategory);

    return (
        <div className="flex flex-col items-center min-h-screen p-4 bg-[#FFEFD5]">
            <div className="w-full max-w-6xl flex justify-between items-center mb-8">
                <button onClick={onBack} className="bg-sugar-red text-white w-14 h-14 rounded-full font-bold shadow-jelly btn-press flex items-center justify-center border-2 border-white">
                    ⬅️
                </button>
                <div className="bg-white px-8 py-3 rounded-full shadow-jelly border-4 border-sugar-yellow transform -rotate-1">
                    <h1 className="text-4xl font-black text-sugar-orange tracking-widest">GALERİ</h1>
                </div>
                <button onClick={initPuzzle} className="bg-white text-gray-400 w-14 h-14 rounded-full font-bold shadow-jelly btn-press flex items-center justify-center border-2 border-gray-100">
                    🔒
                </button>
            </div>

            <div className="w-full max-w-6xl overflow-x-auto pb-4 hide-scrollbar mb-4">
                <div className="flex space-x-3 px-2">
                    <button onClick={startVoiceGeneration} className={`flex items-center space-x-2 px-6 py-3 rounded-full font-bold text-lg whitespace-nowrap shadow-jelly btn-press border-2 border-white ${isListening ? 'bg-sugar-red text-white animate-pulse' : 'bg-sugar-pink text-white'}`}>
                        <span>{isListening ? '👂 Dinliyorum...' : '🎤 Söyle & Çiz'}</span>
                    </button>
                    
                    <button onClick={() => { setSelectedCategory(SAVED_CATEGORY_ID); playSFX(audioContext, 'click'); }} className={`flex items-center space-x-2 px-6 py-3 rounded-full font-bold text-lg whitespace-nowrap shadow-jelly btn-press border-2 border-white ${selectedCategory === SAVED_CATEGORY_ID ? 'bg-sugar-yellow text-white scale-105' : 'bg-white text-gray-500'}`}>
                        <span>🖼️ Sergim</span>
                    </button>
                    
                    {CATEGORIES.map(cat => (
                        <button key={cat.id} onClick={() => { setSelectedCategory(cat.id); playSFX(audioContext, 'click'); }} className={`flex items-center space-x-2 px-6 py-3 rounded-full font-bold text-lg whitespace-nowrap shadow-jelly btn-press border-2 border-white ${selectedCategory === cat.id ? 'bg-sugar-blue text-white scale-105' : 'bg-white text-gray-500'}`}>
                            <span>{cat.emoji} {cat.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="w-full max-w-6xl grid grid-cols-2 md:grid-cols-4 gap-6 pb-20 px-2">
                {!isSavedTab && (
                    <button onClick={() => handleGenerateImage(selectedCategory)} disabled={isGenerating} className="aspect-square bg-white/50 rounded-3xl border-4 border-dashed border-gray-300 flex flex-col items-center justify-center hover:bg-white hover:border-sugar-green transition group">
                        {isGenerating ? <div className="animate-spin text-4xl">⏳</div> : <span className="text-6xl text-gray-300 group-hover:text-sugar-green group-hover:scale-110 transition">＋</span>}
                    </button>
                )}
                
                {currentImages.map((img, idx) => (
                    <button key={img.id} onClick={() => { setActiveImage(img); playSFX(audioContext, 'pop'); }} className="aspect-square bg-white p-2 rounded-2xl shadow-card hover:scale-105 transition transform relative rotate-1 hover:rotate-0 border-b-4 border-gray-200">
                        <div className="w-full h-full rounded-xl overflow-hidden border border-gray-100">
                             <img src={img.url} alt="img" className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 w-4 h-4 rounded-full bg-red-400 shadow-sm border border-white"></div>
                    </button>
                ))}
            </div>
        </div>
    );
  }

  // 3. LOCKED PUZZLE MODE
  return (
    <div className="flex flex-col items-center min-h-screen p-4 font-sans text-gray-700 bg-[#FFF3E0]">
      <div className="w-full max-w-5xl flex justify-between items-center mb-6 bg-white/60 backdrop-blur rounded-full p-4 shadow-sm border-2 border-white">
        <button onClick={onBack} className="bg-sugar-red text-white w-14 h-14 rounded-full font-bold shadow-jelly btn-press border-2 border-white flex items-center justify-center">
           ⬅️
        </button>
        <span className="text-2xl font-black text-orange-400 tracking-widest bg-white px-6 py-2 rounded-full shadow-inner">
             🔐 ŞİFRELİ GİRİŞ
        </span>
      </div>

      <div className="flex flex-col md:flex-row w-full max-w-6xl gap-6 h-full flex-1">
        <div className="flex-1 bg-white rounded-[2.5rem] p-8 shadow-card border-b-8 border-gray-200 relative">
            <h2 className="text-center text-xl font-black text-gray-400 mb-6 tracking-widest">ANAHTAR</h2>
            <div className="grid grid-cols-1 gap-4">
                {keyMapping.map((item, idx) => (
                    <div key={idx} className="bg-gray-50 rounded-2xl p-3 flex items-center justify-between border-2 border-gray-100">
                        <span className="text-5xl">{item.symbol}</span>
                        <span className="text-gray-300">➡</span>
                        <div className="w-12 h-12 rounded-full border-4 border-white shadow-sm" style={{ backgroundColor: item.color }} />
                    </div>
                ))}
            </div>
        </div>

        <div className="flex-1 bg-sugar-yellow rounded-[2.5rem] p-8 shadow-card border-b-8 border-yellow-500 flex flex-col items-center justify-center">
            <div className="bg-white/90 p-6 rounded-3xl shadow-inner mb-8 flex space-x-4 border-4 border-yellow-200">
                 {question.map((s, i) => (
                      <div key={i} className="text-6xl animate-bounce-sm" style={{animationDelay: `${i*100}ms`}}>{s}</div>
                 ))}
            </div>

            <div className="flex flex-col w-full space-y-4">
                {options.map((optColors, idx) => (
                    <button key={idx} onClick={() => handleOptionClick(optColors)} disabled={feedback !== 'none'} className={`p-4 rounded-2xl shadow-jelly btn-press border-4 border-white flex justify-center space-x-4 transition bg-white hover:bg-yellow-50`}>
                        {optColors.map((color, cIdx) => (
                            <div key={cIdx} className="w-10 h-10 rounded-full border-2 border-gray-100" style={{ backgroundColor: color }} />
                        ))}
                    </button>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};