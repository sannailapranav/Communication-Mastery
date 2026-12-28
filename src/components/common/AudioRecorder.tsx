import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';

interface AudioRecorderProps {
  onTranscriptionComplete: (transcript: string, durationSeconds: number) => void;
  disabled?: boolean;
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
  onTranscriptionComplete,
  disabled = false
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string>('');
  const [isTranscribing, setIsTranscribing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition if supported in browser
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript + ' ';
          }
          setTranscript(currentTranscript.trim());
        };

        recognition.onerror = (event: any) => {
          console.warn('Speech recognition error event:', event.error);
        };

        recognitionRef.current = recognition;
      } catch (err) {
        console.warn('Speech recognition could not be initialized:', err);
      }
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, []);

  const startRecording = async () => {
    setErrorMessage(null);
    setTranscript('');
    setAudioUrl(null);
    audioChunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage('Microphone recording is not supported in this browser. Please type your response below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Start recognition if available
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsTranscribing(true);
        } catch {
          // Already started or busy
        }
      }

      timerIntervalRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone access failed:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage('Microphone access was denied. Please allow microphone permissions in browser settings or use the written response option.');
      } else {
        setErrorMessage('Could not initialize audio recording device. You can type your response instead.');
      }
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }

    if (recognitionRef.current && isTranscribing) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignored
      }
      setIsTranscribing(false);
    }

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  const resetRecording = () => {
    stopRecording();
    setAudioUrl(null);
    setTranscript('');
    setRecordingTime(0);
    setErrorMessage(null);
  };

  const handleConfirmTranscript = () => {
    if (!transcript.trim()) {
      setErrorMessage('No spoken words were transcribed. Please speak clearly or write your response manually.');
      return;
    }
    onTranscriptionComplete(transcript.trim(), recordingTime);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs space-y-4 text-slate-900 dark:text-zinc-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`flex h-3 w-3 rounded-full ${isRecording ? 'bg-rose-500 animate-pulse' : 'bg-slate-300 dark:bg-zinc-700'}`} />
          <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            {isRecording ? 'Recording Spoken Response...' : audioUrl ? 'Recording Complete' : 'Vocal Practice Mode'}
          </span>
        </div>
        <div className="font-mono text-sm font-medium text-slate-600 dark:text-zinc-400">
          {formatTime(recordingTime)}
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div>{errorMessage}</div>
        </div>
      )}

      {/* Control Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {!isRecording && !audioUrl && (
          <button
            type="button"
            id="audio-start-btn"
            disabled={disabled}
            onClick={startRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
          >
            <Mic className="h-4 w-4" />
            <span>Record Voice</span>
          </button>
        )}

        {isRecording && (
          <button
            type="button"
            id="audio-stop-btn"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer shadow-xs"
          >
            <Square className="h-4 w-4 fill-current" />
            <span>Stop Recording</span>
          </button>
        )}

        {audioUrl && !isRecording && (
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <audio src={audioUrl} controls className="h-10 max-w-[240px]" />
            <button
              type="button"
              onClick={resetRecording}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Record Again</span>
            </button>
          </div>
        )}
      </div>

      {/* Live / Generated Transcript Review */}
      {(transcript || isRecording) && (
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-zinc-300">
            <span>Speech Transcript Review:</span>
            <span className="text-slate-500 dark:text-zinc-400 font-normal">You can edit the transcript below before submitting</span>
          </div>
          <textarea
            id="audio-transcript-editor"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={3}
            placeholder={isRecording ? 'Listening and transcribing your words...' : 'Your spoken words will appear here...'}
            className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 text-sm text-slate-900 dark:text-zinc-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />

          {audioUrl && (
            <button
              type="button"
              id="audio-use-transcript-btn"
              onClick={handleConfirmTranscript}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Apply Transcript to Submission</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
