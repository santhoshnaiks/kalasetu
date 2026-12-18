import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Loader2, Sparkles } from 'lucide-react';
import { LanguageCode } from '../types';
import { apiFetch } from '../lib/api';

export type VoiceLangTag = 'en-IN' | 'kn-IN' | 'hi-IN' | 'ta-IN';

const VOICE_LANGUAGES: {
  code: VoiceLangTag;
  short: string;
  apiLang: 'en' | 'kn' | 'hi' | 'ta';
  label: string;
}[] = [
  { code: 'en-IN', short: 'EN', apiLang: 'en', label: 'English' },
  { code: 'kn-IN', short: 'KN', apiLang: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi-IN', short: 'HI', apiLang: 'hi', label: 'हिन्दी' },
  { code: 'ta-IN', short: 'TA', apiLang: 'ta', label: 'தமிழ்' },
];

function mapAppLangToVoice(lang?: LanguageCode): VoiceLangTag {
  if (lang === 'kn') return 'kn-IN';
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'ta') return 'ta-IN';
  return 'en-IN';
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives?: number;
  onaudiostart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface Props {
  defaultLang?: LanguageCode;
  continuous?: boolean;
  compact?: boolean;
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
}

function getBestAlternative(result: SpeechRecognitionResultLike): string {
  let bestText = result[0]?.transcript || '';
  let bestConf = typeof result[0]?.confidence === 'number' ? result[0].confidence : 0;

  for (let j = 1; j < (result.length || 0); j++) {
    const alt = result[j];
    if (!alt || !alt.transcript?.trim()) continue;
    const conf = typeof alt.confidence === 'number' ? alt.confidence : 0;
    if (conf > bestConf || !bestText.trim()) {
      bestConf = conf;
      bestText = alt.transcript;
    }
  }
  return bestText.trim();
}

function friendlySpeechError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Click the lock/mic icon in your browser address bar and allow Microphone.';
    case 'audio-capture':
      return 'Microphone is busy or not found. Check Windows/browser mic settings.';
    case 'no-speech':
      return 'No speech detected. Please speak clearly into the microphone and try again.';
    case 'network':
      return 'Speech service network error. Ensure internet is connected (or add a Gemini/Groq key in .env).';
    default:
      return 'Could not hear clearly. Please tap Speak and try again.';
  }
}

export const VoiceInputButton: React.FC<Props> = ({
  defaultLang = 'en',
  continuous = false,
  compact = false,
  onTranscript,
  onInterim,
}) => {
  const [voiceLang, setVoiceLang] = useState<VoiceLangTag>(mapAppLangToVoice(defaultLang));
  const [listening, setListening] = useState(false);
  const [statusHint, setStatusHint] = useState('');
  const [processingAi, setProcessingAi] = useState(false);
  const [cloudAiEnabled, setCloudAiEnabled] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [error, setError] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const lastInterimRef = useRef('');
  const finalEmittedRef = useRef(false);
  const manualStopRef = useRef(false);

  useEffect(() => {
    setVoiceLang(mapAppLangToVoice(defaultLang));
  }, [defaultLang]);

  const releaseMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    apiFetch<{ cloudAiEnabled: boolean }>('/api/ai/status')
      .then((res) => setCloudAiEnabled(Boolean(res.cloudAiEnabled)))
      .catch(() => setCloudAiEnabled(false));

    return () => {
      manualStopRef.current = true;
      try {
        recognitionRef.current?.abort?.();
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      releaseMediaStream();
    };
  }, []);

  const checkSecureContext = (): boolean => {
    if (
      typeof window !== 'undefined' &&
      !window.isSecureContext &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      setError('Voice input requires HTTPS or http://localhost.');
      return false;
    }
    return true;
  };

  const startCloudAiRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        releaseMediaStream();
        const resolvedMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        if (blob.size < 200) {
          setError('No audio recorded. Please speak clearly and try again.');
          return;
        }

        setProcessingAi(true);
        setStatusHint('Converting speech to words...');
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
            reader.readAsDataURL(blob);
          });

          const selectedMeta = VOICE_LANGUAGES.find((l) => l.code === voiceLang) || VOICE_LANGUAGES[0];
          const data = await apiFetch<{ text?: string }>('/api/ai/transcribe', {
            method: 'POST',
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: resolvedMime,
              language: selectedMeta.apiLang,
            }),
          });

          if (data.text && data.text.trim()) {
            onTranscript(data.text.trim());
          } else {
            setError('Could not recognize words clearly. Please try again.');
          }
        } catch (err: unknown) {
          setError(err instanceof Error ? err.message : 'AI voice transcription failed.');
        } finally {
          setProcessingAi(false);
          setStatusHint('');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setListening(true);
      setStatusHint('Listening... Speak now, then tap Stop.');
    } catch {
      releaseMediaStream();
      setError('Microphone permission denied or unavailable.');
      setListening(false);
      setStatusHint('');
    }
  };

  // IMPORTANT: Must start synchronously inside click handler (no async await before recognition.start())
  // so Chrome/Edge/Safari preserve user activation and do not lock the mic device!
  const startBrowserSpeech = () => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setError('Voice recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    // Stop any previous instance cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort?.();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    try {
      const recognition = new RecognitionCtor();
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.continuous = isMobile ? false : continuous;
      recognition.maxAlternatives = 3;

      lastInterimRef.current = '';
      finalEmittedRef.current = false;
      manualStopRef.current = false;

      recognition.onaudiostart = () => {
        setStatusHint('Mic active — speak clearly now...');
      };

      recognition.onspeechstart = () => {
        setStatusHint('Hearing your voice...');
      };

      recognition.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = getBestAlternative(res);
          if (!text) continue;

          if (res.isFinal) {
            finalChunk += text + ' ';
          } else {
            interimChunk += text + ' ';
          }
        }

        const cleanInterim = interimChunk.trim();
        lastInterimRef.current = cleanInterim;
        setInterimText(cleanInterim);
        if (cleanInterim && onInterim) {
          onInterim(cleanInterim);
        }

        if (finalChunk.trim()) {
          finalEmittedRef.current = true;
          lastInterimRef.current = '';
          setInterimText('');
          onTranscript(finalChunk.trim());
        }
      };

      recognition.onerror = (evt) => {
        if (evt.error === 'aborted' && manualStopRef.current) {
          setStatusHint('');
          setListening(false);
          return;
        }
        if (evt.error === 'no-speech' && lastInterimRef.current && !finalEmittedRef.current) {
          onTranscript(lastInterimRef.current);
          lastInterimRef.current = '';
          setInterimText('');
          setStatusHint('');
          setListening(false);
          return;
        }
        setError(friendlySpeechError(evt.error));
        setStatusHint('');
        setInterimText('');
        setListening(false);
      };

      recognition.onend = () => {
        if (!finalEmittedRef.current && lastInterimRef.current.trim()) {
          onTranscript(lastInterimRef.current.trim());
        }
        lastInterimRef.current = '';
        setInterimText('');
        setStatusHint('');
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
      setStatusHint('Starting mic...');
    } catch {
      setError('Could not start microphone. Check browser mic permissions and try again.');
      setStatusHint('');
      setListening(false);
    }
  };

  const stopListening = () => {
    manualStopRef.current = true;
    setStatusHint('');
    if (cloudAiEnabled && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setListening(false);
  };

  const toggleListening = () => {
    setError('');
    if (listening) {
      stopListening();
      return;
    }
    if (!checkSecureContext()) return;

    if (cloudAiEnabled && typeof MediaRecorder !== 'undefined') {
      startCloudAiRecording();
    } else {
      startBrowserSpeech();
    }
  };

  const activeLangLabel = VOICE_LANGUAGES.find((l) => l.code === voiceLang)?.label || 'English';

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <div className="inline-flex items-center gap-1 bg-ivory border border-ivory-300 rounded-full p-0.5 shadow-sm">
        <select
          aria-label="Voice language"
          value={voiceLang}
          disabled={listening || processingAi}
          onChange={(e) => setVoiceLang(e.target.value as VoiceLangTag)}
          className="bg-transparent text-[11px] font-bold text-indigoHeritage pl-2 pr-1 py-1 focus:outline-none cursor-pointer"
        >
          {VOICE_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {compact ? l.short : l.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={processingAi}
          onClick={toggleListening}
          aria-pressed={listening}
          title={
            listening
              ? 'Stop microphone'
              : `Speak in ${activeLangLabel} (${voiceLang})`
          }
          className={`inline-flex items-center gap-1.5 rounded-full text-xs font-semibold transition-all ${
            compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
          } ${
            listening
              ? 'bg-terracotta text-white animate-pulse'
              : 'bg-indigoHeritage text-ivory hover:bg-terracotta disabled:opacity-60'
          }`}
        >
          {processingAi ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : listening ? (
            <MicOff className="w-3.5 h-3.5" />
          ) : (
            <Mic className="w-3.5 h-3.5" />
          )}
          {!compact && (
            <span className="inline-flex items-center gap-1">
              {processingAi ? 'AI...' : listening ? 'Stop' : 'Speak'}
              {!listening && !processingAi && <Sparkles className="w-3 h-3 text-mustard" />}
            </span>
          )}
        </button>
      </div>

      {(interimText || statusHint) && (
        <span className="text-[11px] text-terracotta font-medium max-w-xs truncate">
          {interimText ? `🎙️ “${interimText}”` : `🎙️ ${statusHint}`}
        </span>
      )}
      {error && (
        <span className="text-[11px] text-terracotta font-semibold max-w-xs text-right leading-tight">
          {error}
        </span>
      )}
    </div>
  );
};
