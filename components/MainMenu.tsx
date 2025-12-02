
import React from 'react';
import { AppScreen } from '../types';
import { playSFX } from '../services/audioUtils';

interface MainMenuProps {
  onNavigate: (screen: AppScreen) => void;
  audioContext: AudioContext;
}

interface MenuButtonProps {
  screen: AppScreen;
  text: string;
  emoji: string;
  colorClass: string;
  delay: string;
  onNavigate: (screen: AppScreen) => void;
  audioContext: AudioContext;
}

const MenuButton: React.FC<MenuButtonProps> = ({ 
  screen, 
  text, 
  emoji, 
  colorClass, 
  delay, 
  onNavigate,
  audioContext
}) => {
  const handleClick = () => {
    playSFX(audioContext, 'pop');
    // Removed prompt TTS here to avoid overlap with game intro TTS
    onNavigate(screen);
  };

  return (
    <button
      onClick={handleClick}
      className={`
        group relative w-full aspect-[1/1] rounded-[1.5rem] 
        transition-all duration-300 cubic-bezier(0.34, 1.56, 0.64, 1)
        transform hover:scale-105 hover:-rotate-1 z-0 hover:z-10
        active:scale-95 active:rotate-0
        animate-pop cursor-pointer
      `}
      style={{ animationDelay: delay }}
    >
      {/* 3D Depth Layer */}
      <div className={`absolute inset-0 rounded-[1.5rem] translate-y-1.5 group-hover:translate-y-2 transition-all duration-300 ${colorClass.replace('bg-', 'bg-black/20 ')}`}></div>
      
      {/* Main Card */}
      <div className={`
        absolute inset-0 rounded-[1.5rem] ${colorClass} border-b-4 border-black/10
        flex flex-col items-center justify-center p-2 overflow-hidden border-4 border-white/40 shadow-lg
        group-hover:border-white group-hover:brightness-105
        transition-all duration-300
      `}>
        {/* Decorative Background Icon */}
        <span className="absolute -bottom-2 -right-2 text-6xl opacity-10 rotate-12 group-hover:rotate-[20deg] group-hover:scale-110 transition-transform duration-500 select-none">
          {emoji}
        </span>
        
        {/* Main Icon Circle */}
        <div className="bg-white/30 w-14 h-14 rounded-full flex items-center justify-center mb-1 shadow-inner backdrop-blur-sm group-hover:scale-110 transition-transform duration-300 ring-4 ring-white/30">
           <span className="text-3xl filter drop-shadow-md group-hover:animate-wiggle">{emoji}</span>
        </div>
        
        {/* Text */}
        <span className="text-lg md:text-xl font-black text-white tracking-wide text-stroke-sm drop-shadow-md text-center leading-tight px-1">
           {text}
        </span>
        
        {/* Shine Effect */}
        <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white opacity-20 group-hover:animate-shine" />
      </div>
    </button>
  );
};

export const MainMenu: React.FC<MainMenuProps> = ({ onNavigate, audioContext }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-2 pt-6">
      
      {/* Header */}
      <div className="animate-bounce-sm mb-4 text-center relative z-20">
        <h1 className="text-5xl md:text-7xl font-black text-white text-stroke drop-shadow-xl transform -rotate-3">
          Kido<span className="text-sugar-yellow">Gen</span>AI
        </h1>
        <div className="absolute -top-4 -right-4 text-4xl animate-wiggle">🚀</div>
      </div>
      
      {/* Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 w-full max-w-3xl px-2 pb-12">
        
        <MenuButton 
          screen={AppScreen.PLAY_GAME}
          text="ŞİFRE ÇÖZ"
          emoji="🎮"
          colorClass="bg-sugar-blue"
          delay="0ms"
          onNavigate={onNavigate}
          audioContext={audioContext}
        />

        <MenuButton 
          screen={AppScreen.CREATE_CHARACTER}
          text="KARAKTER"
          emoji="👾"
          colorClass="bg-sugar-pink"
          delay="100ms"
          onNavigate={onNavigate}
          audioContext={audioContext}
        />

        <MenuButton 
          screen={AppScreen.COLORING}
          text="BOYAMA"
          emoji="🎨"
          colorClass="bg-sugar-yellow"
          delay="200ms"
          onNavigate={onNavigate}
          audioContext={audioContext}
        />

        <MenuButton 
          screen={AppScreen.SHADOW_GAME}
          text="GÖLGE"
          emoji="👻"
          colorClass="bg-sugar-purple"
          delay="300ms"
          onNavigate={onNavigate}
          audioContext={audioContext}
        />

        <MenuButton 
          screen={AppScreen.PATTERN_GAME}
          text="ÖRÜNTÜ"
          emoji="🧩"
          colorClass="bg-sugar-orange"
          delay="400ms"
          onNavigate={onNavigate}
          audioContext={audioContext}
        />

        <MenuButton 
          screen={AppScreen.DIFFERENCE_GAME}
          text="FARK BUL"
          emoji="🔍"
          colorClass="bg-sugar-green"
          delay="500ms"
          onNavigate={onNavigate}
          audioContext={audioContext}
        />

      </div>
    </div>
  );
};
