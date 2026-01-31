"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { detectScamMessage, DetectScamMessageOutput } from "@/ai/flows/detect-scam-messages";

import { Header } from "@/components/dashboard/Header";
import { MetricsCards } from "@/components/dashboard/MetricsCards";
import { ScamAnalysis } from "@/components/dashboard/ScamAnalysis";

const scamMessages = [
    "Congratulations! You've won a $1000 gift card. Click here to claim: http://bit.ly/not-a-real-link",
    "Your account has been compromised. Please verify your details at http://fake-bank-auth.com/login to secure your account.",
    "I'm a foreign prince and I need your help to transfer $25,000,000. I'll give you a 20% commission. Can you please share your bank details?",
    "Your package is held at customs. A payment of $9.99 is required to release it. Pay here: http://parcel-scam-pay.net/track",
    "Hey, it's an old friend. I lost my phone and wallet. Can you urgently send money to me? I'll pay you back as soon as I'm home.",
];

export default function DashboardPage() {
    const [incomingMessage, setIncomingMessage] = useState("");
    const [isDetecting, setIsDetecting] = useState(false);
    const [detectionResult, setDetectionResult] = useState<DetectScamMessageOutput | null>(null);
    const [scamsDetected, setScamsDetected] = useState(0);
    const { toast } = useToast();

    useEffect(() => {
        handleFetchNewMessage();
    }, []);

    const handleFetchNewMessage = () => {
        setIncomingMessage(scamMessages[Math.floor(Math.random() * scamMessages.length)]);
        setDetectionResult(null);
    };

    const handleDetectScam = async () => {
        if (!incomingMessage) {
            toast({ variant: "destructive", title: "Error", description: "Message cannot be empty." });
            return;
        }
        setIsDetecting(true);
        setDetectionResult(null);
        try {
            const result = await detectScamMessage({ message: incomingMessage });
            setDetectionResult(result);
            if (result.isScam) {
                setScamsDetected(prev => prev + 1);
            }
        } catch (error) {
            console.error("Error detecting scam:", error);
            toast({ variant: "destructive", title: "Detection Failed", description: "Could not analyze the message." });
        } finally {
            setIsDetecting(false);
        }
    };

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <Header />
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                <MetricsCards scamsDetected={scamsDetected} />
                <div className="flex justify-center">
                    <div className="w-full max-w-3xl">
                        <ScamAnalysis
                            incomingMessage={incomingMessage}
                            setIncomingMessage={setIncomingMessage}
                            handleFetchNewMessage={handleFetchNewMessage}
                            handleDetectScam={handleDetectScam}
                            isDetecting={isDetecting}
                            detectionResult={detectionResult}
                        />
                    </div>
                </div>
            </main>
        </div>
    );
}
