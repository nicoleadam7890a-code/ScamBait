'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { detectScamMessage, DetectScamMessageOutput } from '@/ai/flows/detect-scam-messages';

declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
        webkitAudioContext: typeof AudioContext;
    }
}

export function RealtimeDetection() {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [hasPermission, setHasPermission] = useState(true);
    const [isDetecting, setIsDetecting] = useState(false);
    const [detectionResult, setDetectionResult] = useState<DetectScamMessageOutput | null>(null);
    const [isRateLimited, setIsRateLimited] = useState(false);

    const recognitionRef = useRef<any>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const finalTranscriptRef = useRef<string>('');
    const lastAnalyzedTextRef = useRef<string>('');
    const userStoppedListening = useRef(true);
    const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const rateLimitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isDetectingRef = useRef(false);
    const isRateLimitedRef = useRef(false);

    const { toast } = useToast();

    isDetectingRef.current = isDetecting;
    isRateLimitedRef.current = isRateLimited;

    // Safely check microphone permission on mount without crashing or locking the mic
    useEffect(() => {
        if (typeof window === 'undefined') return;

        if (!navigator?.mediaDevices?.getUserMedia) {
            setHasPermission(false);
            toast({
                variant: 'destructive',
                title: 'Microphone Unavailable',
                description: window.isSecureContext
                    ? 'Your browser does not support microphone access.'
                    : 'Microphone access requires HTTPS or localhost.',
            });
            return;
        }

        let isMounted = true;
        navigator.mediaDevices.getUserMedia({ audio: true })
            .then((stream) => {
                // Stop tracks immediately so the mic hardware isn't held open before listening starts
                stream.getTracks().forEach((track) => track.stop());
                if (isMounted) {
                    setHasPermission(true);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setHasPermission(false);
                    toast({
                        variant: 'destructive',
                        title: 'Microphone Access Denied',
                        description: 'Please enable microphone permissions in your browser settings.',
                    });
                }
            });

        return () => {
            isMounted = false;
        };
    }, [toast]);

    const ensureAudioContext = useCallback(() => {
        if (typeof window === 'undefined') return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            audioContextRef.current = new AudioCtx();
        }
        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume().catch(() => {});
        }
    }, []);

    const playPopSound = useCallback(() => {
        try {
            ensureAudioContext();
            const ctx = audioContextRef.current;
            if (!ctx || ctx.state === 'closed') return;

            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(440, ctx.currentTime);
            gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + 0.2);
        } catch (err) {
            console.warn('Could not play alert sound:', err);
        }
    }, [ensureAudioContext]);

    const analyzeTranscript = useCallback(async () => {
        if (isRateLimitedRef.current || isDetectingRef.current) {
            return;
        }

        const textToAnalyze = finalTranscriptRef.current.trim();
        if (!textToAnalyze || textToAnalyze === lastAnalyzedTextRef.current) {
            return;
        }

        lastAnalyzedTextRef.current = textToAnalyze;
        setIsDetecting(true);
        try {
            const result = await detectScamMessage({ message: textToAnalyze });
            setDetectionResult(result);
            if (result.isScam && result.confidence > 0.7) {
                playPopSound();
            }
        } catch (error) {
            console.error('Error detecting scam:', error);
            if (error instanceof Error && error.message.includes('429')) {
                toast({
                    variant: 'destructive',
                    title: 'Analysis paused',
                    description: "You've exceeded the request limit. Please wait a moment.",
                });
                setIsRateLimited(true);
                if (rateLimitTimeoutRef.current) {
                    clearTimeout(rateLimitTimeoutRef.current);
                }
                rateLimitTimeoutRef.current = setTimeout(() => setIsRateLimited(false), 60000);
            }
        } finally {
            setIsDetecting(false);
        }
    }, [playPopSound, toast]);

    const analyzeTranscriptRef = useRef(analyzeTranscript);
    analyzeTranscriptRef.current = analyzeTranscript;

    // Setup speech recognition once
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognitionClass) {
            const recognition = new SpeechRecognitionClass();
            recognitionRef.current = recognition;

            recognition.continuous = true;
            recognition.interimResults = true;

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onend = () => {
                setIsListening(false);
                if (!userStoppedListening.current) {
                    restartTimeoutRef.current = setTimeout(() => {
                        if (!userStoppedListening.current) {
                            try {
                                recognitionRef.current?.start();
                            } catch {
                                // Ignore InvalidStateError if already started
                            }
                        }
                    }, 300);
                }
            };

            recognition.onerror = (event: any) => {
                if (event.error === 'no-speech' || event.error === 'aborted') {
                    return;
                }

                console.error('Speech recognition error:', event.error);
                userStoppedListening.current = true;
                setIsListening(false);

                if (event.error === 'not-allowed') {
                    setHasPermission(false);
                    toast({
                        variant: 'destructive',
                        title: 'Microphone Access Denied',
                        description: 'Please enable microphone permissions in your browser settings.',
                    });
                } else if (event.error === 'network') {
                    toast({
                        variant: 'destructive',
                        title: 'Network Error',
                        description: 'Speech recognition encountered a network error.',
                    });
                } else {
                    toast({
                        variant: 'destructive',
                        title: 'Recognition Error',
                        description: `An error occurred: ${event.error}`,
                    });
                }
            };

            recognition.onresult = (event: any) => {
                if (debounceTimeoutRef.current) {
                    clearTimeout(debounceTimeoutRef.current);
                }

                let interimTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscriptRef.current += event.results[i][0].transcript + ' ';
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }

                setTranscript(finalTranscriptRef.current + interimTranscript);
                debounceTimeoutRef.current = setTimeout(() => {
                    analyzeTranscriptRef.current();
                }, 3000);
            };
        }

        return () => {
            userStoppedListening.current = true;
            try {
                recognitionRef.current?.stop();
            } catch {}
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close().catch(() => {});
                audioContextRef.current = null;
            }
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current);
            }
            if (restartTimeoutRef.current) {
                clearTimeout(restartTimeoutRef.current);
            }
            if (rateLimitTimeoutRef.current) {
                clearTimeout(rateLimitTimeoutRef.current);
            }
        };
    }, [toast]);

    const handleToggleListening = async () => {
        const recognition = recognitionRef.current;
        if (!recognition) {
            toast({
                variant: 'destructive',
                title: 'Not Supported',
                description: 'Speech recognition is not supported in this browser.',
            });
            return;
        }

        ensureAudioContext();

        if (isListening) {
            userStoppedListening.current = true;
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current);
            }
            if (restartTimeoutRef.current) {
                clearTimeout(restartTimeoutRef.current);
            }
            try {
                recognition.stop();
            } catch {}
            setIsListening(false);
        } else {
            if (!navigator?.mediaDevices?.getUserMedia) {
                toast({
                    variant: 'destructive',
                    title: 'Microphone Unavailable',
                    description: window.isSecureContext
                        ? 'Your browser does not support microphone access.'
                        : 'Microphone access requires HTTPS or localhost.',
                });
                return;
            }

            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                stream.getTracks().forEach((track) => track.stop());
                setHasPermission(true);
            } catch {
                setHasPermission(false);
                toast({
                    variant: 'destructive',
                    title: 'Microphone Access Denied',
                    description: 'Please enable microphone permissions in your browser settings.',
                });
                return;
            }

            userStoppedListening.current = false;
            finalTranscriptRef.current = '';
            lastAnalyzedTextRef.current = '';
            setTranscript('');
            setDetectionResult(null);
            try {
                recognition.start();
            } catch (err) {
                console.warn('Failed to start speech recognition:', err);
            }
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Real-time Voice Analysis</CardTitle>
                <CardDescription>Detect scams from your microphone in real-time.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <Button onClick={handleToggleListening} disabled={!hasPermission && isListening}>
                    {isListening ? <MicOff className="mr-2" /> : <Mic className="mr-2" />}
                    {isListening ? 'Stop Listening' : 'Start Listening'}
                </Button>

                <div className="space-y-4 rounded-lg border p-4 min-h-[220px]">
                    <div>
                        <h4 className="font-semibold">Live Transcript</h4>
                        <p className="text-sm text-muted-foreground italic min-h-[40px]">
                            {transcript || (isListening ? "Speak into your microphone..." : "Start listening to see the transcript.")}
                        </p>
                    </div>
                    <hr />
                    <div className="space-y-2">
                        <h4 className="font-semibold">Analysis</h4>
                        {(() => {
                            if (isRateLimited) {
                                return (
                                    <div className="flex items-center text-sm text-destructive">
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Rate limit reached. Analysis will resume shortly.
                                    </div>
                                );
                            }
                            if (isDetecting) {
                                return (
                                    <div className="flex items-center text-sm text-muted-foreground">
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...
                                    </div>
                                );
                            }
                            if (detectionResult) {
                                return (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">Status:</span>
                                            {detectionResult.isScam ? (
                                                <Badge variant="destructive">Scam Detected</Badge>
                                            ) : (
                                                <Badge variant="secondary">Looks Safe</Badge>
                                            )}
                                        </div>
                                        {detectionResult.isScam && (
                                            <p className="text-sm text-muted-foreground">{detectionResult.reason}</p>
                                        )}
                                    </div>
                                );
                            }
                            return <p className="text-sm text-muted-foreground">Waiting for speech to analyze...</p>;
                        })()}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
