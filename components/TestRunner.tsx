import React, { useState, useRef, useEffect } from 'react';
import { Test, GradingResult } from '../types';
import { gradeTest } from '../services/geminiService';
import { mockStore } from '../services/mockStore';
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Loader2, ArrowRight, Play, Pause, Volume2, CheckCircle, Mic, FileText, PenTool, LayoutDashboard, Square } from 'lucide-react';

interface TestRunnerProps {
  test: Test;
  userEmail: string;
  onExit: () => void;
}

type TestStep = 'overview' | 'reading' | 'listening' | 'writing' | 'speaking' | 'submitting' | 'results';

// --- Audio Helper Functions for Live API ---
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function createBlob(data: Float32Array): Blob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      // Clamp values to [-1, 1] before converting
      let s = Math.max(-1, Math.min(1, data[i]));
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
}

function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}
  
async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
  ): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
}

const TestRunner: React.FC<TestRunnerProps> = ({ test, userEmail, onExit }) => {
  const [readingAnswer, setReadingAnswer] = useState('');
  const [writingAnswer, setWritingAnswer] = useState('');
  const [listeningAnswer, setListeningAnswer] = useState('');
  const [step, setStep] = useState<TestStep>('overview');
  const [result, setResult] = useState<GradingResult | null>(null);
  
  // Listening Audio Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);

  // Speaking / Live API State
  const [isSpeakingActive, setIsSpeakingActive] = useState(false);
  const [speakingTranscript, setSpeakingTranscript] = useState<{role: string, text: string}[]>([]);
  const [liveError, setLiveError] = useState('');
  const liveSessionRef = useRef<any>(null); 
  const [speakingStatus, setSpeakingStatus] = useState<'idle' | 'connecting' | 'connected'>('idle');
  // Use a ref to track status inside callbacks to avoid stale closures
  const speakingStatusRef = useRef<'idle' | 'connecting' | 'connected'>('idle');
  const isComponentMounted = useRef(true);

  // Sync ref with state
  useEffect(() => {
    speakingStatusRef.current = speakingStatus;
  }, [speakingStatus]);

  // Helpers for transcript updates
  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');

  const content = test.generatedContent || {
    readingPassage: "Error: Content missing.",
    readingQuestion: "N/A",
    writingPrompt: "N/A",
    listeningScript: "Error",
    listeningQuestion: "N/A",
    speakingPrompt: "N/A"
  };

  // Cleanup on unmount
  useEffect(() => {
    isComponentMounted.current = true;
    return () => {
      isComponentMounted.current = false;
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (liveSessionRef.current) {
        liveSessionRef.current.close();
      }
    };
  }, []);

  // Decode listening audio when component mounts or content changes
  useEffect(() => {
    if (content.listeningAudioBase64) {
        const decodeAudio = async () => {
            try {
                const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
                audioContextRef.current = ctx;

                const binaryString = atob(content.listeningAudioBase64!);
                const len = binaryString.length;
                const bytes = new Uint8Array(len);
                for (let i = 0; i < len; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }

                // Convert PCM (Int16) to Float32 for Web Audio API
                const dataInt16 = new Int16Array(bytes.buffer);
                const float32Data = new Float32Array(dataInt16.length);
                for (let i = 0; i < dataInt16.length; i++) {
                   float32Data[i] = dataInt16[i] / 32768.0;
                }

                const buffer = ctx.createBuffer(1, float32Data.length, 24000);
                buffer.copyToChannel(float32Data, 0);
                if (isComponentMounted.current) {
                    setAudioBuffer(buffer);
                }
            } catch (e) {
                console.error("Audio decode error", e);
            }
        };
        decodeAudio();
    }
  }, [content.listeningAudioBase64]);

  const toggleAudio = () => {
    if (!audioContextRef.current || !audioBuffer) return;

    if (isPlaying) {
        if (sourceNodeRef.current) {
            sourceNodeRef.current.stop();
            sourceNodeRef.current = null;
        }
        setIsPlaying(false);
    } else {
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        source.onended = () => setIsPlaying(false);
        source.start();
        sourceNodeRef.current = source;
        setIsPlaying(true);
    }
  };

  // --- Speaking Module Handlers ---
  const startSpeakingTest = async () => {
    if (!process.env.API_KEY) {
        setLiveError("API Key missing. Cannot start live Speaking test.");
        return;
    }
    setSpeakingStatus('connecting');
    setLiveError('');
    setSpeakingTranscript([]);
    currentInputTranscription.current = '';
    currentOutputTranscription.current = '';

    try {
        // Explicitly check microphone permissions first
        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (micError: any) {
             console.error("Microphone Error:", micError);
             if (micError.name === 'NotAllowedError' || micError.name === 'PermissionDeniedError') {
                 throw new Error("Microphone access denied. Please check your browser permission settings.");
             } else if (micError.name === 'NotFoundError') {
                 throw new Error("No microphone found. Please connect a microphone.");
             } else {
                 throw new Error("Could not access microphone: " + (micError.message || "Unknown error"));
             }
        }

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        let nextStartTime = 0;
        const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 16000});
        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        const outputNode = outputAudioContext.createGain();
        const sources = new Set<AudioBufferSourceNode>();
        
        outputNode.connect(outputAudioContext.destination);

        const sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            callbacks: {
                onopen: () => {
                    // Critical fix: Check the ref, not the state closure, to see if we should proceed
                    if (!isComponentMounted.current || speakingStatusRef.current === 'idle') {
                        // If component unmounted or user stopped while connecting, close immediately
                         try {
                            stream.getTracks().forEach(track => track.stop());
                            inputAudioContext.close();
                            outputAudioContext.close();
                            sessionPromise.then(s => s.close());
                        } catch (e) {
                            console.error("Cleanup error on stale connect", e);
                        }
                        return;
                    }

                    console.log("Live Session Connected");
                    setSpeakingStatus('connected');
                    setIsSpeakingActive(true);

                    const source = inputAudioContext.createMediaStreamSource(stream);
                    const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
                    scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                        const pcmBlob = createBlob(inputData);
                        sessionPromise.then((session) => {
                           session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(inputAudioContext.destination);
                    
                    // Save cleanup for stopping
                    liveSessionRef.current = {
                        close: () => {
                            try {
                                stream.getTracks().forEach(track => track.stop());
                                scriptProcessor.disconnect();
                                source.disconnect();
                                inputAudioContext.close();
                                outputAudioContext.close();
                                sources.forEach(s => { try { s.stop(); } catch(e){} });
                                sessionPromise.then(s => s.close());
                            } catch (e) {
                                console.error("Error during session cleanup", e);
                            }
                        }
                    };
                },
                onmessage: async (message: LiveServerMessage) => {
                    // Handle Transcription (User Input)
                    if (message.serverContent?.inputTranscription) {
                        const text = message.serverContent.inputTranscription.text;
                        currentInputTranscription.current += text;
                    }
                    
                    // Handle Transcription (Model Output)
                    if (message.serverContent?.outputTranscription) {
                        const text = message.serverContent.outputTranscription.text;
                        currentOutputTranscription.current += text;
                    }

                    // Turn Complete - Commit transcripts to state
                    if (message.serverContent?.turnComplete) {
                        const userText = currentInputTranscription.current.trim();
                        const modelText = currentOutputTranscription.current.trim();
                        
                        if (userText) {
                            setSpeakingTranscript(prev => [...prev, { role: 'user', text: userText }]);
                        }
                        if (modelText) {
                            setSpeakingTranscript(prev => [...prev, { role: 'model', text: modelText }]);
                        }
                        
                        currentInputTranscription.current = '';
                        currentOutputTranscription.current = '';
                    }

                    // Handle Audio Output
                    const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (base64Audio) {
                         nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
                         const audioBuffer = await decodeAudioData(
                             decode(base64Audio),
                             outputAudioContext,
                             24000,
                             1
                         );
                         const source = outputAudioContext.createBufferSource();
                         source.buffer = audioBuffer;
                         source.connect(outputNode);
                         source.addEventListener('ended', () => {
                             sources.delete(source);
                         });
                         source.start(nextStartTime);
                         nextStartTime = nextStartTime + audioBuffer.duration;
                         sources.add(source);
                    }
                },
                onclose: () => {
                    console.log("Live Session Closed");
                    if (isComponentMounted.current && isSpeakingActive) { 
                        setSpeakingStatus('idle');
                        setIsSpeakingActive(false);
                    }
                },
                onerror: (e) => {
                    console.error("Live Session Error", e);
                    if (isComponentMounted.current) {
                        setLiveError("Connection error with AI service.");
                        setSpeakingStatus('idle');
                        setIsSpeakingActive(false);
                    }
                }
            },
            config: {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {}, // Enable transcription for user
                outputAudioTranscription: {}, // Enable transcription for model
                systemInstruction: `You are an IELTS Speaking Examiner. 
                Conduct a short 1-minute interview with the candidate about: "${content.speakingPrompt}".
                Ask one question at a time. Be polite but professional. 
                Start by introducing yourself briefly and asking the first question based on the topic.`,
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                },
            }
        });

    } catch (e: any) {
        console.error("Failed to start live session", e);
        setLiveError(e.message || "Failed to start the speaking test.");
        setSpeakingStatus('idle');
    }
  };

  const stopSpeakingTest = () => {
    // If we are connecting but not yet connected, we flag it so onopen handles it
    if (speakingStatus === 'connecting') {
        setSpeakingStatus('idle');
        return;
    }

    if (liveSessionRef.current) {
        liveSessionRef.current.close();
        liveSessionRef.current = null;
    }
    setIsSpeakingActive(false);
    setSpeakingStatus('idle');
  };

  const handleSubmit = async () => {
    setStep('submitting');
    
    // Determine grading logic (Mock or Real AI)
    if (!test.generatedContent) {
        setTimeout(() => {
            const mockResult: GradingResult = {
                testId: test.id,
                studentEmail: userEmail,
                readingScore: 7.0,
                writingScore: 6.5,
                listeningScore: 7.5,
                speakingScore: 7.0,
                overallBand: 7.0,
                feedback: "AI Feedback: This is a sample feedback from the AI grading system based on your performance.",
                readingFeedback: "Good comprehension of the main ideas, but missed some subtle details in the inference question.",
                listeningFeedback: "Excellent ability to track the conversation. Correctly identified the speakers' attitudes.",
                writingFeedback: "Strong argument structure. Vocabulary is varied. Watch out for minor punctuation errors.",
                speakingFeedback: "Clear pronunciation and good fluency. Try to expand your answers with more examples.",
                completedAt: new Date().toISOString()
            };
            mockStore.saveResult(mockResult);
            setResult(mockResult);
            setStep('results');
        }, 2000);
        return;
    }

    // Convert Speaking Transcript to string for grading context
    const transcriptText = speakingTranscript.length > 0 
        ? speakingTranscript.map(t => `${t.role}: ${t.text}`).join('\n') 
        : "No speaking session recorded.";

    const grading = await gradeTest({
        readingAnswer,
        writingAnswer,
        listeningAnswer,
        speakingAnswer: transcriptText,
        readingQuestion: test.generatedContent.readingQuestion,
        writingPrompt: test.generatedContent.writingPrompt,
        listeningQuestion: test.generatedContent.listeningQuestion || "N/A",
        speakingPrompt: test.generatedContent.speakingPrompt
    }, userEmail, test.id);
    
    mockStore.saveResult(grading);
    setResult(grading);
    setStep('results');
  };

  if (step === 'results' && result) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] bg-white p-6 animate-fadeIn">
            <div className="max-w-3xl w-full text-center space-y-8">
                <div className="flex justify-center mb-4">
                    <CheckCircle className="h-16 w-16 text-green-500" />
                </div>
                <h2 className="text-4xl font-black text-gray-900 mb-8 uppercase">Test Completed</h2>
                
                <div className="bg-blue-50 p-6 rounded-lg border border-blue-100 flex items-center justify-center gap-4">
                    <div className="h-2 w-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <p className="text-blue-800 font-medium">
                        An email with these results has been sent to {userEmail}
                    </p>
                </div>

                <div className="bg-gray-50 p-8 rounded-2xl text-left space-y-6 shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-400 text-sm uppercase tracking-wider border-b pb-2">Your Results Summary</h3>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 bg-white rounded border border-gray-100">
                            <span className="block text-gray-500 text-xs uppercase mb-1">Reading</span>
                            <span className="text-2xl font-bold text-gray-900">{result.readingScore}</span>
                        </div>
                        <div className="text-center p-4 bg-white rounded border border-gray-100">
                            <span className="block text-gray-500 text-xs uppercase mb-1">Listening</span>
                            <span className="text-2xl font-bold text-gray-900">{result.listeningScore}</span>
                        </div>
                        <div className="text-center p-4 bg-white rounded border border-gray-100">
                            <span className="block text-gray-500 text-xs uppercase mb-1">Writing</span>
                            <span className="text-2xl font-bold text-gray-900">{result.writingScore}</span>
                        </div>
                        <div className="text-center p-4 bg-white rounded border border-gray-100">
                            <span className="block text-gray-500 text-xs uppercase mb-1">Speaking</span>
                            <span className="text-2xl font-bold text-gray-900">{result.speakingScore}</span>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200 flex justify-between items-center">
                        <span className="block text-gray-900 font-bold">Overall Band Score</span>
                        <span className="text-5xl font-black text-red-600">{result.overallBand}</span>
                    </div>
                    
                    <div className="bg-white p-4 rounded text-sm text-gray-600 italic border border-gray-100">
                        <span className="font-bold text-gray-900 not-italic block mb-2">AI Feedback:</span>
                        {result.feedback}
                    </div>
                </div>

                <button onClick={onExit} className="bg-black text-white px-12 py-4 rounded-full font-bold hover:bg-gray-800 transition-colors uppercase tracking-widest text-sm">
                    Return to Dashboard
                </button>
            </div>
        </div>
    );
  }

  if (step === 'submitting') {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] bg-white">
            <Loader2 className="h-12 w-12 animate-spin text-red-600 mb-6" />
            <h2 className="text-2xl font-bold text-gray-800">Analyzing Performance...</h2>
            <p className="text-gray-400 mt-2">Our AI is grading your responses across all 4 skills.</p>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col pb-20">
      {/* Sticky Test Header */}
      <div className="bg-white border-b px-4 md:px-8 py-4 flex flex-col md:flex-row justify-between items-center sticky top-0 z-10 shadow-sm">
            <div className="flex items-center gap-4">
                <button onClick={() => setStep('overview')} className="p-2 hover:bg-gray-100 rounded-full text-gray-500">
                    <LayoutDashboard size={20} />
                </button>
                <h1 className="font-bold text-lg text-gray-900">{test.name}</h1>
            </div>
            
            <div className="flex gap-4 md:gap-8 text-sm font-medium mt-2 md:mt-0 overflow-x-auto w-full md:w-auto">
                {['overview', 'reading', 'listening', 'writing', 'speaking'].map((s) => (
                    <button 
                        key={s} 
                        onClick={() => setStep(s as TestStep)}
                        className={`capitalize pb-1 px-2 ${step === s ? 'text-red-600 border-b-2 border-red-600' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                        {s}
                    </button>
                ))}
            </div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full p-6 md:p-12">
            
            {/* OVERVIEW MODULE */}
            {step === 'overview' && (
                <div className="bg-white p-8 md:p-12 rounded-lg shadow-sm animate-fadeIn">
                    <h2 className="text-3xl font-black text-gray-900 mb-2">Test Instructions</h2>
                    <p className="text-gray-500 mb-8">This mock test consists of four active modules. You can complete them in any order.</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <button onClick={() => setStep('reading')} className="p-6 border border-gray-200 rounded-xl hover:border-red-500 hover:shadow-md transition-all text-left group">
                            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <FileText size={24} />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg">Reading</h3>
                            <p className="text-sm text-gray-500 mt-2">Read a passage and answer comprehension questions.</p>
                        </button>

                        <button onClick={() => setStep('listening')} className="p-6 border border-gray-200 rounded-xl hover:border-purple-500 hover:shadow-md transition-all text-left group">
                            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <Volume2 size={24} />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg">Listening</h3>
                            <p className="text-sm text-gray-500 mt-2">Listen to an audio clip and answer questions.</p>
                        </button>

                        <button onClick={() => setStep('writing')} className="p-6 border border-gray-200 rounded-xl hover:border-blue-500 hover:shadow-md transition-all text-left group">
                            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <PenTool size={24} />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg">Writing</h3>
                            <p className="text-sm text-gray-500 mt-2">Write an essay based on a prompt (Task 2).</p>
                        </button>

                        <button onClick={() => setStep('speaking')} className="p-6 border border-gray-200 rounded-xl hover:border-emerald-500 hover:shadow-md transition-all text-left group">
                            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <Mic size={24} />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg">Speaking</h3>
                            <p className="text-sm text-gray-500 mt-2">Live interview simulation with AI Examiner.</p>
                        </button>
                    </div>

                    <div className="mt-12 flex justify-end">
                        <button 
                            onClick={() => setStep('reading')}
                            className="bg-black text-white px-8 py-3 rounded-full hover:bg-gray-800 font-bold transition-colors flex items-center gap-2"
                         >
                            Start Test <ArrowRight size={18} />
                         </button>
                    </div>
                </div>
            )}

            {/* READING MODULE */}
            {step === 'reading' && (
                <div className="bg-white p-8 md:p-12 rounded-lg shadow-sm space-y-8 animate-fadeIn">
                    <div className="space-y-4">
                        <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded font-bold uppercase tracking-wide">Part 1: Reading</span>
                        <p className="text-gray-800 leading-8 text-lg font-serif">
                            {content.readingPassage}
                        </p>
                    </div>
                    
                    <div className="pt-8 border-t border-gray-100 space-y-4">
                        <label className="block font-bold text-gray-900 text-lg">{content.readingQuestion}</label>
                        <textarea 
                            value={readingAnswer}
                            onChange={(e) => setReadingAnswer(e.target.value)}
                            className="w-full h-40 p-4 bg-gray-50 border border-gray-200 rounded focus:ring-2 focus:ring-red-500 outline-none resize-none transition-shadow"
                            placeholder="Type your answer here..."
                        />
                    </div>
                    
                    <div className="flex justify-end pt-4">
                         <button 
                            onClick={() => setStep('listening')}
                            className="flex items-center gap-2 bg-black text-white px-8 py-3 rounded-full hover:bg-gray-800 font-bold transition-colors"
                         >
                            Next: Listening <ArrowRight size={18} />
                         </button>
                    </div>
                </div>
            )}

            {/* LISTENING MODULE */}
            {step === 'listening' && (
                <div className="bg-white p-8 md:p-12 rounded-lg shadow-sm space-y-8 animate-fadeIn">
                     <div className="space-y-4">
                        <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded font-bold uppercase tracking-wide">Part 2: Listening</span>
                        <h3 className="text-xl font-bold text-gray-900">Listen to the audio clip and answer the question.</h3>
                        
                        <div className="bg-gray-900 rounded-xl p-6 flex items-center gap-4 shadow-lg mt-4">
                            {content.listeningAudioBase64 ? (
                                <>
                                    <button 
                                        onClick={toggleAudio}
                                        className="h-12 w-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
                                    >
                                        {isPlaying ? <Pause size={20} fill="black" /> : <Play size={20} fill="black" className="ml-1" />}
                                    </button>
                                    <div className="flex-1">
                                        <div className="h-1 bg-gray-700 rounded-full w-full overflow-hidden">
                                            <div className={`h-full bg-red-500 ${isPlaying ? 'animate-progress' : 'w-0'}`} style={{ animationDuration: '30s', width: isPlaying ? '100%' : '0%' }}></div>
                                        </div>
                                        <div className="text-xs text-gray-400 mt-2">Audio provided by Gemini 2.5 TTS</div>
                                    </div>
                                    <Volume2 className="text-gray-400" />
                                </>
                            ) : (
                                <div className="text-white text-sm">Audio content not available. (Read script below instead)</div>
                            )}
                        </div>
                        
                        {!content.listeningAudioBase64 && (
                            <div className="p-4 bg-gray-50 border border-gray-200 rounded text-sm italic text-gray-500">
                                Script: "{content.listeningScript}"
                            </div>
                        )}
                    </div>
                    
                    <div className="pt-8 border-t border-gray-100 space-y-4">
                        <label className="block font-bold text-gray-900 text-lg">{content.listeningQuestion || "Summarize what you heard."}</label>
                        <textarea 
                            value={listeningAnswer}
                            onChange={(e) => setListeningAnswer(e.target.value)}
                            className="w-full h-40 p-4 bg-gray-50 border border-gray-200 rounded focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                            placeholder="Type your answer here..."
                        />
                    </div>
                    
                    <div className="flex justify-end pt-4">
                        <button 
                            onClick={() => setStep('writing')}
                            className="flex items-center gap-2 bg-black text-white px-8 py-3 rounded-full hover:bg-gray-800 font-bold transition-colors"
                         >
                            Next: Writing <ArrowRight size={18} />
                         </button>
                    </div>
                </div>
            )}

            {/* SPEAKING MODULE */}
            {step === 'speaking' && (
                <div className="bg-white p-8 md:p-12 rounded-lg shadow-sm space-y-8 animate-fadeIn">
                     <div className="space-y-4">
                        <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded font-bold uppercase tracking-wide">Part 4: Speaking</span>
                        <h3 className="text-xl font-bold text-gray-900">Live Interview Simulation</h3>
                        <p className="text-gray-500 text-sm">Click 'Start Interview' to connect with the AI Examiner. You will need to allow microphone access.</p>
                        
                        <div className="bg-gray-50 border border-gray-200 p-6 rounded-xl mt-4">
                            <h4 className="font-bold text-gray-700 mb-2">Topic: {content.speakingPrompt}</h4>
                            
                            {/* Live Status Indicator */}
                            <div className="flex items-center gap-3 mb-6">
                                <div className={`h-3 w-3 rounded-full ${
                                    speakingStatus === 'connected' ? 'bg-red-500 animate-pulse' : 
                                    speakingStatus === 'connecting' ? 'bg-yellow-500' : 'bg-gray-300'
                                }`}></div>
                                <span className="text-sm font-medium text-gray-600 uppercase">
                                    {speakingStatus === 'idle' ? 'Ready to Start' : 
                                     speakingStatus === 'connecting' ? 'Connecting...' : 'Live Session Active'}
                                </span>
                            </div>

                            {/* Controls */}
                            <div className="flex justify-center py-8">
                                {speakingStatus === 'idle' ? (
                                    <button 
                                        onClick={startSpeakingTest}
                                        className="bg-emerald-600 text-white h-20 w-20 rounded-full flex items-center justify-center hover:bg-emerald-700 shadow-xl transition-transform hover:scale-105"
                                    >
                                        <Mic size={32} />
                                    </button>
                                ) : (
                                    <button 
                                        onClick={stopSpeakingTest}
                                        className="bg-red-600 text-white h-20 w-20 rounded-full flex items-center justify-center hover:bg-red-700 shadow-xl transition-transform hover:scale-105"
                                    >
                                        <Square size={32} fill="currentColor" />
                                    </button>
                                )}
                            </div>
                            
                            {liveError && (
                                <div className="text-center text-red-500 text-sm bg-red-50 p-2 rounded mb-4">
                                    {liveError}
                                </div>
                            )}

                            {/* Visualization Placeholder */}
                            {isSpeakingActive && (
                                <div className="flex justify-center gap-1 h-8 items-center">
                                    {[1,2,3,4,5].map(i => (
                                        <div key={i} className="w-1 bg-emerald-500 animate-bounce" style={{ height: `${Math.random() * 100}%`, animationDuration: `${0.5 + Math.random()}s` }}></div>
                                    ))}
                                </div>
                            )}
                            
                            <p className="text-center text-xs text-gray-400 mt-4">
                                {isSpeakingActive ? "Listening... Speak clearly into your microphone." : "Press the microphone button to begin."}
                            </p>
                        </div>
                    </div>
                    
                    <div className="flex justify-end pt-4">
                        <button 
                            onClick={handleSubmit}
                            disabled={speakingStatus !== 'idle'}
                            className={`bg-red-600 text-white px-10 py-3 rounded-full font-bold shadow-lg transition-transform hover:scale-105 ${speakingStatus !== 'idle' ? 'opacity-50 cursor-not-allowed' : ''}`}
                         >
                            Submit Test
                         </button>
                    </div>
                </div>
            )}
      </div>
    </div>
  );
};

export default TestRunner;