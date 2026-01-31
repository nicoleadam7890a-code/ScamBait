'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { detectScamMessage, DetectScamMessageOutput } from '@/ai/flows/detect-scam-messages';


export function RealtimeDetection() {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [hasPermission, setHasPermission] = useState(false);
    const [isDetecting, setIsDetecting] = useState(false);
    const [detectionResult, setDetectionResult] = useState<DetectScamMessageOutput | null>(null);
    
    const recognitionRef = useRef<SpeechRecognition | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const finalTranscriptRef = useRef<string>('');
    const userStoppedListening = useRef(false);
    
    const { toast } = useToast();

    // Request microphone permission
    useEffect(() => {
        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(() => setHasPermission(true))
            .catch(() => {
                setHasPermission(false);
                toast({
                    variant: 'destructive',
                    title: 'Microphone Access Denied',
                    description: 'Please enable microphone permissions in your browser settings.',
                });
            });
    }, [toast]);
    
    const playPopSound = () => {
        if (!audioContextRef.current) {
             if (typeof window !== 'undefined') {
                audioContextRef.current = new window.AudioContext();
             } else {
                 return;
             }
        }
        const oscillator = audioContextRef.current.createOscillator();
        const gainNode = audioContextRef.current.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContextRef.current.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioContextRef.current.currentTime);
        gainNode.gain.setValueAtTime(0.5, audioContextRef.current.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContextRef.current.currentTime + 0.2);

        oscillator.start(audioContextRef.current.currentTime);
        oscillator.stop(audioContextRef.current.currentTime + 0.2);
    };

    // Setup speech recognition
    useEffect(() => {
        if (typeof window === 'undefined') return;

        if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            const recognition = recognitionRef.current;
            
            if (recognition) {
                recognition.continuous = true;
                recognition.interimResults = true;

                recognition.onstart = () => {
                    setIsListening(true);
                };

                recognition.onend = () => {
                    setIsListening(false);
                    if (!userStoppedListening.current) {
                        // If it stopped for some other reason (e.g. timeout), restart it.
                        recognitionRef.current?.start();
                    }
                };

                recognition.onerror = (event: any) => {
                    // Don't show an error for common, recoverable issues. The onend handler will restart it.
                    if (event.error === 'no-speech' || event.error === 'aborted' || event.error === 'network') {
                        return;
                    }
                    
                    console.error('Speech recognition error:', event.error);
                    
                    if (event.error === 'not-allowed') {
                        toast({ variant: 'destructive', title: 'Microphone Access Denied', description: 'Please enable microphone permissions in your browser settings.' });
                    } else {
                        toast({ variant: 'destructive', title: 'Recognition Error', description: `An error occurred: ${event.error}` });
                    }
                    
                    userStoppedListening.current = true;
                    setIsListening(false);
                };

                recognition.onresult = async (event) => {
                    let interimTranscript = '';
                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTranscriptRef.current += event.results[i][0].transcript + ' ';
                        } else {
                            interimTranscript += event.results[i][0].transcript;
                        }
                    }
                    
                    setTranscript(finalTranscriptRef.current + interimTranscript);

                    if (event.results[event.results.length - 1].isFinal) {
                        const textToAnalyze = finalTranscriptRef.current.trim();
                        finalTranscriptRef.current = ''; // Reset for next utterance
                        
                        if (textToAnalyze) {
                            setIsDetecting(true);
                            try {
                                const result = await detectScamMessage({ message: textToAnalyze });
                                setDetectionResult(result);
                                if (result.isScam && result.confidence > 0.7) {
                                    playPopSound();
                                }
                            } catch (error) {
                                console.error("Error detecting scam:", error);
                            } finally {
                                setIsDetecting(false);
                            }
                        }
                    }
                };
            }
        }

        return () => {
            userStoppedListening.current = true;
            recognitionRef.current?.stop();
            audioContextRef.current?.close();
        };
    }, [toast]);


    const handleToggleListening = () => {
        const recognition = recognitionRef.current;
        if (!recognition) {
            toast({ variant: 'destructive', title: 'Not Supported', description: 'Speech recognition is not supported in this browser.' });
            return;
        }
        if (isListening) {
            userStoppedListening.current = true;
            recognition.stop();
        } else {
            userStoppedListening.current = false;
            finalTranscriptRef.current = '';
            setTranscript('');
            setDetectionResult(null);
            recognition.start();
        }
    };


    return (
        <Card>
            <CardHeader>
                <CardTitle>Real-time Voice Analysis</CardTitle>
                <CardDescription>Detect scams from your microphone in real-time.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <Button onClick={handleToggleListening} disabled={!hasPermission}>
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
                    <hr/>
                    <div className="space-y-2">
                        <h4 className="font-semibold">Analysis</h4>
                        {isDetecting && <div className="flex items-center text-sm text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</div>}
                        {detectionResult && !isDetecting && (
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
                        )}
                        {!isDetecting && !detectionResult && <p className="text-sm text-muted-foreground">Waiting for speech to analyze...</p>}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
