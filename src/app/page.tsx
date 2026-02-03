"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

import { detectScamMessage, DetectScamMessageOutput } from "@/ai/flows/detect-scam-messages";
import { engageScammer } from "@/ai/flows/engage-scammer";
import { extractIntelligence, ExtractIntelligenceOutput } from "@/ai/flows/extract-intelligence";

import { Header } from "@/components/dashboard/Header";
import { MetricsCards } from "@/components/dashboard/MetricsCards";
import { ScamAnalysis } from "@/components/dashboard/ScamAnalysis";
import { AgenticEngagement } from "@/components/dashboard/AgenticEngagement";
import { IntelligenceExtraction } from "@/components/dashboard/IntelligenceExtraction";
import { RealtimeDetection } from "@/components/dashboard/RealtimeDetection";

const scamMessages = [
    "Congratulations! You've won a $1000 gift card. Click here to claim: http://bit.ly/not-a-real-link",
    "Your account has been compromised. Please verify your details at http://fake-bank-auth.com/login to secure your account.",
    "I'm a foreign prince and I need your help to transfer $25,000,000. I'll give you a 20% commission. Can you please share your bank details?",
    "Your package is held at customs. A payment of $9.99 is required to release it. Pay here: http://parcel-scam-pay.net/track",
    "Hey, it's an old friend. I lost my phone and wallet. Can you urgently send money to me? I'll pay you back as soon as I'm home.",
];

type Message = {
    role: 'user' | 'model';
    content: string;
};

export default function DashboardPage() {
    const [incomingMessage, setIncomingMessage] = useState("");
    const [isDetecting, setIsDetecting] = useState(false);
    const [detectionResult, setDetectionResult] = useState<DetectScamMessageOutput | null>(null);
    const [scamsDetected, setScamsDetected] = useState(0);

    const [conversation, setConversation] = useState<Message[]>([]);
    const [isEngaging, setIsEngaging] = useState(false);
    const [userMessage, setUserMessage] = useState("");
    
    const [intelligence, setIntelligence] = useState<ExtractIntelligenceOutput | null>(null);
    const [isExtracting, setIsExtracting] = useState(false);
    const [intelligenceExtractions, setIntelligenceExtractions] = useState(0);

    const { toast } = useToast();

    useEffect(() => {
        handleFetchNewMessage();
    }, []);

    const handleFetchNewMessage = () => {
        const newMessage = scamMessages[Math.floor(Math.random() * scamMessages.length)];
        setIncomingMessage(newMessage);
        setDetectionResult(null);
        setConversation([]);
        setIntelligence(null);
        setUserMessage("");
    };

    const handleDetectScam = async () => {
        if (!incomingMessage) {
            toast({ variant: "destructive", title: "Error", description: "Message cannot be empty." });
            return;
        }
        setIsDetecting(true);
        setDetectionResult(null);
        setConversation([]);
        setIntelligence(null);
        setUserMessage("");
        try {
            const result = await detectScamMessage({ message: incomingMessage });
            setDetectionResult(result);
            if (result.isScam) {
                setScamsDetected(prev => prev + 1);
                setConversation([{ role: 'user', content: incomingMessage }]);
            }
        } catch (error) {
            console.error("Error detecting scam:", error);
            if (error instanceof Error && error.message.includes('429')) {
                 toast({
                    variant: "destructive",
                    title: "Rate Limit Exceeded",
                    description: "You've made too many requests. Please wait a moment before trying again.",
                });
            } else {
                toast({ variant: "destructive", title: "Detection Failed", description: "Could not analyze the message." });
            }
        } finally {
            setIsDetecting(false);
        }
    };
    
    const handleSendMessage = () => {
        if (!userMessage.trim()) return;
        const newUserMessage: Message = { role: 'user', content: userMessage };
        setConversation(prev => [...prev, newUserMessage]);
        setUserMessage("");
    };

    const handleEngageScammer = async () => {
        if (conversation.length === 0 || conversation[conversation.length - 1].role !== 'user') {
            toast({ variant: "destructive", title: "Cannot generate response.", description: "It's the agent's turn to speak or the conversation is empty." });
            return;
        }
        
        setIsEngaging(true);

        try {
            const result = await engageScammer({
                history: conversation.slice(0, -1),
                message: conversation[conversation.length - 1].content
            });
            const agentResponse: Message = { role: 'model', content: result.response };
            setConversation(prev => [...prev, agentResponse]);
        } catch (error) {
            console.error("Error engaging scammer:", error);
            if (error instanceof Error && error.message.includes('429')) {
                 toast({
                    variant: "destructive",
                    title: "Rate Limit Exceeded",
                    description: "You've made too many requests. Please wait a moment before trying again.",
                });
            } else {
                toast({ variant: "destructive", title: "Engagement Failed", description: "Could not generate a response." });
            }
        } finally {
            setIsEngaging(false);
        }
    };

    const handleExtractIntelligence = async () => {
        if (conversation.length < 2) {
            toast({ variant: "destructive", title: "Not enough conversation", description: "Engage with the scammer first." });
            return;
        }
        setIsExtracting(true);
        try {
            const result = await extractIntelligence({ conversation });
            setIntelligence(result);
            if (result.extractedInfo && result.extractedInfo.length > 0) {
                setIntelligenceExtractions(prev => prev + result.extractedInfo.length);
            }
        } catch (error) {
            console.error("Error extracting intelligence:", error);
            if (error instanceof Error && error.message.includes('429')) {
                 toast({
                    variant: "destructive",
                    title: "Rate Limit Exceeded",
                    description: "You've made too many requests. Please wait a moment before trying again.",
                });
            } else {
                toast({ variant: "destructive", title: "Extraction Failed", description: "Could not analyze the conversation." });
            }
        } finally {
            setIsExtracting(false);
        }
    };

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <Header />
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                <MetricsCards scamsDetected={scamsDetected} intelligenceExtractions={intelligenceExtractions} />
                <div className="grid gap-4 md:gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-1 grid auto-rows-max gap-4 md:gap-8">
                        <ScamAnalysis
                            incomingMessage={incomingMessage}
                            setIncomingMessage={setIncomingMessage}
                            handleFetchNewMessage={handleFetchNewMessage}
                            handleDetectScam={handleDetectScam}
                            isDetecting={isDetecting}
                            detectionResult={detectionResult}
                        />
                    </div>
                    <div className="lg:col-span-2 grid auto-rows-max items-start gap-4 md:gap-8">
                         <AgenticEngagement
                            conversation={conversation}
                            handleEngageScammer={handleEngageScammer}
                            isEngaging={isEngaging}
                            userMessage={userMessage}
                            setUserMessage={setUserMessage}
                            handleSendMessage={handleSendMessage}
                         />
                        <IntelligenceExtraction
                            intelligence={intelligence}
                            handleExtractIntelligence={handleExtractIntelligence}
                            isExtracting={isExtracting}
                        />
                        <RealtimeDetection />
                    </div>
                </div>
            </main>
        </div>
    );
}
