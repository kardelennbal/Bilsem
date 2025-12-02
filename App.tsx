import React, { useState } from 'react';
import { MainMenu } from './components/MainMenu';
import { CharacterCreator } from './components/CharacterCreator';
import { GameLogic } from './components/GameLogic';
import { ColoringGame } from './components/ColoringGame';
import { ShadowGame } from './components/ShadowGame';
import { PatternGame } from './components/PatternGame';
import { DifferenceGame } from './components/DifferenceGame';
import { Assistant } from './components/Assistant';
import { AppScreen, Character } from './types';

function App() {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>(AppScreen.MENU);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [myCharacter, setMyCharacter] = useState<Character | undefined>(undefined);

  // Initialize Audio Context on first interaction
  const initAudio = () => {
    if (!audioContext) {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      setAudioContext(ctx);
    } else if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
  };

  const renderScreen = () => {
    if (!audioContext) {
      return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center relative z-10 p-4 text-center" onClick={initAudio}>
          <div className="animate-bounce-sm mb-8 transform hover:scale-110 transition duration-300">
             <span className="text-9xl filter drop-shadow-2xl">🎪</span>
          </div>
          <button className="bg-sugar-pink hover:bg-pink-400 text-white text-4xl md:text-6xl font-black py-8 px-16 rounded-[3rem] shadow-jelly transform hover:scale-105 btn-press transition-all duration-200 border-4 border-white animate-pop">
            BAŞLA! 🚀
          </button>
          <div className="mt-12 bg-white/60 px-8 py-4 rounded-3xl shadow-sm backdrop-blur border-2 border-white/50">
             <p className="text-sugar-purple text-2xl font-bold animate-pulse">🎵 Sesleri aç ve eğlenceye katıl!</p>
          </div>
        </div>
      );
    }

    switch (currentScreen) {
      case AppScreen.MENU:
        return <MainMenu onNavigate={setCurrentScreen} audioContext={audioContext} />;
      case AppScreen.CREATE_CHARACTER:
        return (
          <CharacterCreator 
            onBack={() => setCurrentScreen(AppScreen.MENU)} 
            audioContext={audioContext}
            onCharacterCreated={setMyCharacter} 
          />
        );
      case AppScreen.PLAY_GAME:
        return (
          <GameLogic 
            onBack={() => setCurrentScreen(AppScreen.MENU)} 
            audioContext={audioContext}
            customCharacter={myCharacter}
          />
        );
      case AppScreen.COLORING:
        return <ColoringGame onBack={() => setCurrentScreen(AppScreen.MENU)} audioContext={audioContext} />;
      case AppScreen.SHADOW_GAME:
        return <ShadowGame onBack={() => setCurrentScreen(AppScreen.MENU)} audioContext={audioContext} />;
      case AppScreen.PATTERN_GAME:
        return <PatternGame onBack={() => setCurrentScreen(AppScreen.MENU)} audioContext={audioContext} />;
      case AppScreen.DIFFERENCE_GAME:
        return <DifferenceGame onBack={() => setCurrentScreen(AppScreen.MENU)} audioContext={audioContext} />;
      default:
        return <div>Error</div>;
    }
  };

  return (
    <div 
      className="min-h-screen relative overflow-x-hidden font-sans text-gray-700 selection:bg-sugar-yellow selection:text-white animate-gradient-x" 
      onClick={initAudio}
      style={{
        background: 'linear-gradient(-45deg, #FF9A9E, #FAD0C4, #FBC2EB, #A18CD1, #84FAB0, #8FD3F4)',
        backgroundSize: '400% 400%'
      }}
    >
      
      {/* Dynamic Background Playground - Fixed to prevent scrolling with content */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {/* Polka Dots */}
        <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: 'radial-gradient(#FFF 4px, transparent 4px)',
            backgroundSize: '40px 40px'
        }}></div>

        {/* Floating Emojis */}
        <div className="absolute top-[10%] left-[5%] text-8xl opacity-30 animate-float rotate-12">🎈</div>
        <div className="absolute bottom-[20%] right-[5%] text-9xl opacity-30 animate-float" style={{animationDelay: '2s'}}>🪁</div>
        <div className="absolute top-[40%] right-[15%] text-7xl opacity-20 animate-wiggle">🍬</div>
        <div className="absolute bottom-[10%] left-[15%] text-8xl opacity-30 animate-bounce-sm" style={{animationDelay: '1s'}}>🍭</div>

        {/* Glowing Orbs */}
        <div className="absolute top-[-50px] left-[20%] w-64 h-64 bg-sugar-yellow rounded-full mix-blend-overlay filter blur-3xl opacity-60 animate-blob"></div>
        <div className="absolute bottom-[20%] left-[-50px] w-80 h-80 bg-sugar-pink rounded-full mix-blend-overlay filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute top-[30%] right-[-50px] w-72 h-72 bg-sugar-blue rounded-full mix-blend-overlay filter blur-3xl opacity-60 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10 w-full">
        {renderScreen()}
      </div>
      
      {/* Global Conversational Assistant */}
      {audioContext && <Assistant />}
    </div>
  );
}

export default App;