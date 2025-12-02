import React, { useState, useEffect, useRef } from 'react';
import { createLiveSession } from '../services/geminiService';
import { createPcmBlob } from '../services/audioUtils';

export const Assistant: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const inputContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startSession = async () => {
    try {
      setIsActive(true);
      const { session } = await createLiveSession(
        (buffer) => {
            setIsTalking(true);
            setTimeout(() => setIsTalking(false), buffer.duration * 1000);
        },
        () => setIsActive(false)
      );
      sessionRef.current = session;

      // Setup Input
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      inputContextRef.current = audioContext;
      
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmBlob = createPcmBlob(inputData);
        session.sendRealtimeInput({ media: pcmBlob });
      };

      source.connect(processor);
      processor.connect(audioContext.destination);

    } catch (err) {
      console.error("Failed to start assistant", err);
      setIsActive(false);
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
      // Cleanup locally
    }
    
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
    }
    if (inputContextRef.current) {
        inputContextRef.current.close();
    }
    if (processorRef.current) {
        processorRef.current.disconnect();
    }
    setIsActive(false);
  };

  const toggleSession = () => {
    if (isActive) {
      stopSession();
    } else {
      startSession();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => stopSession();
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <button
        onClick={toggleSession}
        className={`w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:scale-105 ${
          isActive 
            ? 'bg-red-400 animate-pulse ring-4 ring-red-200' 
            : 'bg-sugar-blue hover:bg-blue-300 ring-4 ring-white'
        }`}
      >
        <span className="text-3xl">
          {isActive ? (isTalking ? '🗣️' : '👂') : '🎤'}
        </span>
      </button>
      {isActive && (
        <div className="absolute bottom-20 right-0 bg-white p-3 rounded-xl shadow-lg w-48 text-center text-sm text-gray-600 mb-2">
          {isTalking ? "Dinliyorum..." : "Konuş benimle!"}
        </div>
      )}
    </div>
  );
};
