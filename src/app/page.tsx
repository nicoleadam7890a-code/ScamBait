"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { detectScamMessage, DetectScamMessageOutput } from "@/ai/flows/detect-scam-messages";
import { engageScammer, EngageScammerOutput } from "@/ai/flows/engage-scammers-with-persona";

import { Header } from "@/components/dashboard/Header";
import { MetricsCards } from "@/components/dashboard/MetricsCards";
import { ScamAnalysis } from "@/components/dashboard/ScamAnalysis";
import { EngagementPanel } from "@/components/dashboard/EngagementPanel";

const scamMessages = [
    "Congratulations! You've won a $1000 gift card. Click here to claim: http://bit.ly/not-a-real-link",
    "Your account has been compromised. Please verify your details at http://fake-bank-auth.com/login to secure your account.",
    "I'm a foreign prince and I need your help to transfer $25,000,000. I'll give you a 20% commission. Can you please share your bank details?",
    "Your package is held at customs. A payment of $9.99 is required to release it. Pay here: http://parcel-scam-pay.net/track",
    "Hey, it's an old friend. I lost my phone and wallet. Can you urgently send money to me? I'll pay you back as soon as I'm home.",
];

export type ConversationTurn = {
    role: "AI" | "Scammer";
    message: string;
};

export default function DashboardPage() {
    const [incomingMessage, setIncomingMessage] = useState("");
    const [isDetecting, setIsDetecting] = useState(false);
    const [isEngaging, setIsEngaging] = useState(false);
    const [detectionResult, setDetectionResult] = useState<DetectScamMessageOutput | null>(null);
    const [conversation, setConversation] = useState<ConversationTurn[]>([]);
    const [extractedInfo, setExtractedInfo] = useState<EngageScammerOutput['extractedInformation'] | null>(null);
    const [scamsDetected, setScamsDetected] = useState(0);
    const [infoExtractedCount, setInfoExtractedCount] = useState(0);
    const { toast } = useToast();

    useEffect(() => {
        handleFetchNewMessage();
    }, []);

    const handleFetchNewMessage = () => {
        setIncomingMessage(scamMessages[Math.floor(Math.random() * scamMessages.length)]);
        setDetectionResult(null);
        setConversation([]);
        setExtractedInfo(null);
    };

    const handleDetectScam = async () => {
        if (!incomingMessage) {
            toast({ variant: "destructive", title: "Error", description: "Message cannot be empty." });
            return;
        }
        setIsDetecting(true);
        setDetectionResult(null);
        setConversation([]);
        setExtractedInfo(null);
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

    const handleEngageScammer = async () => {
        if (!detectionResult || !detectionResult.isScam) {
            toast({ variant: "destructive", title: "Cannot Engage", description: "Only engage with messages detected as scams." });
            return;
        }
        setIsEngaging(true);
        setConversation([]);
        setExtractedInfo(null);
        try {
            // Using a mock response for engageScammer to avoid high latency in demo.
            // In a real app, you would call `await engageScammer(...)`.
            const mockEngagement: EngageScammerOutput = {
                conversationHistory: [
                    { role: 'AI', message: 'Hello, I received your message. How can I claim my prize?' },
                    { role: 'Scammer', message: 'It is very simple sir. You just need to pay a small processing fee.' },
                    { role: 'AI', message: 'Okay, how can I pay?' },
                    { role: 'Scammer', message: 'You can send it to my UPI ID: scammer@okscam. Or my bank account: 1234567890, Bank of Scams.' },
                    { role: 'AI', message: 'Is there a website where I can do this?' },
                    { role: 'Scammer', message: 'Yes, please go to http://totally-not-a-scam.com/payment and enter your card details.' },
                ],
                extractedInformation: {
                    bankAccountDetails: '1234567890, Bank of Scams',
                    upiIds: ['scammer@okscam'],
                    phishingLinks: ['http://totally-not-a-scam.com/payment'],
                },
            };
            
            // Simulate API delay
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            setConversation(mockEngagement.conversationHistory);
            setExtractedInfo(mockEngagement.extractedInformation);

            const hasInfo = mockEngagement.extractedInformation.bankAccountDetails || mockEngagement.extractedInformation.upiIds?.length || mockEngagement.extractedInformation.phishingLinks?.length;
            if (hasInfo) {
                setInfoExtractedCount(prev => prev + 1);
            }
        } catch (error) {
            console.error("Error engaging scammer:", error);
            toast({ variant: "destructive", title: "Engagement Failed", description: "The AI agent failed to engage with the scammer." });
        } finally {
            setIsEngaging(false);
        }
    };

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <Header />
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                <MetricsCards scamsDetected={scamsDetected} infoExtractedCount={infoExtractedCount} />
                <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
                    <div className="xl:col-span-1">
                        <ScamAnalysis
                            incomingMessage={incomingMessage}
                            setIncomingMessage={setIncomingMessage}
                            handleFetchNewMessage={handleFetchNewMessage}
                            handleDetectScam={handleDetectScam}
                            isDetecting={isDetecting}
                            detectionResult={detectionResult}
                        />
                    </div>
                    <div className="xl:col-span-2">
                        <EngagementPanel
                            handleEngageScammer={handleEngageScammer}
                            isEngaging={isEngaging}
                            isScam={detectionResult?.isScam}
                            conversation={conversation}
                            extractedInfo={extractedInfo}
                        />
                    </div>
                </div>
            </main>
        </div>
    );
}
