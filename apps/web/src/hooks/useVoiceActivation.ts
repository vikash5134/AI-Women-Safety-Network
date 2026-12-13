import { useEffect, useRef } from 'react';
import { useSosStore } from '../store/sos.store';
import { addToast } from './useToast';

const TRIGGER_PHRASES = ['help me now', 'emergency', 'please help', 'help help'];

export function useVoiceActivation(enabled: boolean) {
  const { startCountdown, phase } = useSosStore();
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);

  useEffect(() => {
    const SpeechRecognitionClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!enabled || !SpeechRecognitionClass || phase !== 'idle') {
      cleanup();
      return;
    }

    let recognition: any;
    try {
      recognition = new SpeechRecognitionClass();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        isListeningRef.current = true;
        console.log('[SPEECH] Continuous voice trigger listener active.');
      };

      recognition.onresult = (event: any) => {
        const resultsLength = event.results.length;
        for (let i = event.resultIndex; i < resultsLength; i++) {
          const transcript = event.results[i][0].transcript.toLowerCase().trim();
          const confidence = event.results[i][0].confidence;

          // Check if transcript contains any trigger phrases
          const matched = TRIGGER_PHRASES.some((phrase) => transcript.includes(phrase));

          if (matched && confidence >= 0.7) {
            console.warn(`[SPEECH] Trigger phrase match detected: "${transcript}" (confidence: ${confidence.toFixed(2)})`);
            cleanup();
            addToast('🎙️ Voice SOS phrase matched! Initiating emergency countdown.', 'error');
            startCountdown();
            break;
          }
        }
      };

      recognition.onerror = (e: any) => {
        console.error('[SPEECH] Recognition error:', e.error);
        if (e.error === 'not-allowed') {
          cleanup();
        }
      };

      // Keep it listening by restarting on end if still enabled
      recognition.onend = () => {
        isListeningRef.current = false;
        if (enabled && phase === 'idle' && recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch {}
        }
      };

      recognition.start();
    } catch (err: any) {
      console.warn('SpeechRecognition failed to initialize:', err.message);
    }

    return () => cleanup();
  }, [enabled, phase]);

  function cleanup() {
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        rec.onend = null;
        rec.stop();
      } catch {}
    }
    isListeningRef.current = false;
  }
}
