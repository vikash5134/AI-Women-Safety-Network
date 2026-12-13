import { useEffect, useRef } from 'react';
import { useSosStore } from '../store/sos.store';
import { addToast } from './useToast';

export function useAudioDistress(enabled: boolean) {
  const { startCountdown, phase } = useSosStore();
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const checkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const consecutiveFlagsRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || phase !== 'idle') {
      cleanup();
      return;
    }

    async function initAudio() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const audioContext = new AudioContextClass();
        audioContextRef.current = audioContext;

        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);

        const dataArray = new Float32Array(analyser.fftSize);

        // Periodically check RMS and ZCR (every 1 second)
        checkIntervalRef.current = setInterval(() => {
          if (audioContext.state === 'suspended') {
            audioContext.resume();
          }

          analyser.getFloatTimeDomainData(dataArray);

          // 1. Calculate RMS (volume/intensity)
          let sumSquares = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sumSquares += dataArray[i] * dataArray[i];
          }
          const rms = Math.sqrt(sumSquares / dataArray.length);

          // 2. Calculate ZCR (Zero Crossing Rate - represents screams/screeching high pitch characteristics)
          let crossings = 0;
          for (let i = 1; i < dataArray.length; i++) {
            if (
              (dataArray[i] >= 0 && dataArray[i - 1] < 0) ||
              (dataArray[i] < 0 && dataArray[i - 1] >= 0)
            ) {
              crossings++;
            }
          }
          const zcr = crossings / dataArray.length;

          // Distress thresholds: Loud (RMS > 0.15) and High frequency changes (ZCR > 0.20)
          const isLoud = rms > 0.15;
          const isHighPitch = zcr > 0.20;

          if (isLoud && isHighPitch) {
            consecutiveFlagsRef.current += 1;
            console.warn(`[AUDIO AI] Potential distress detected (RMS: ${rms.toFixed(3)}, ZCR: ${zcr.toFixed(3)}). Consecutive: ${consecutiveFlagsRef.current}`);
            
            if (consecutiveFlagsRef.current >= 2) {
              clearInterval(checkIntervalRef.current!);
              cleanup();
              addToast('🎤 Audio distress sound detected! Initiating emergency countdown.', 'error');
              startCountdown();
            }
          } else {
            consecutiveFlagsRef.current = Math.max(0, consecutiveFlagsRef.current - 1);
          }
        }, 1000);

      } catch (err: any) {
        console.warn('Microphone access denied or unsupported browser for Audio Distress:', err.message);
      }
    }

    initAudio();

    return () => cleanup();
  }, [enabled, phase]);

  function cleanup() {
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current);
      checkIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    consecutiveFlagsRef.current = 0;
  }
}
