"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import type { DetectScamMessageOutput } from "@/ai/flows/detect-scam-messages";

type ScamAnalysisProps = {
    incomingMessage: string;
    setIncomingMessage: (value: string) => void;
    handleFetchNewMessage: () => void;
    handleDetectScam: () => void;
    isDetecting: boolean;
    detectionResult: DetectScamMessageOutput | null;
};

export function ScamAnalysis({
    incomingMessage,
    setIncomingMessage,
    handleFetchNewMessage,
    handleDetectScam,
    isDetecting,
    detectionResult,
}: ScamAnalysisProps) {
    return (
        <Card className="flex flex-col">
            <CardHeader>
                <CardTitle>Scam Detection</CardTitle>
                <CardDescription>Analyze incoming messages for scam indicators.</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col gap-4">
                <div className="space-y-2">
                    <label htmlFor="message" className="text-sm font-medium">Incoming Message</label>
                    <Textarea
                        id="message"
                        placeholder="Enter message to analyze..."
                        value={incomingMessage}
                        onChange={(e) => setIncomingMessage(e.target.value)}
                        className="h-32"
                    />
                </div>
                <div className="flex gap-2">
                    <Button onClick={handleFetchNewMessage} variant="outline" className="w-full">
                        Fetch New Mock Message
                    </Button>
                    <Button onClick={handleDetectScam} disabled={isDetecting} className="w-full">
                        {isDetecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Analyze Message
                    </Button>
                </div>
                {detectionResult && (
                    <div className="mt-4 space-y-4 rounded-lg border p-4">
                        <h4 className="font-semibold">Analysis Result</h4>
                        <div className="flex items-center gap-2">
                            <span className="font-medium">Status:</span>
                            {detectionResult.isScam ? (
                                <Badge variant="destructive">Scam Detected</Badge>
                            ) : (
                                <Badge variant="secondary">Looks Safe</Badge>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="font-medium">Confidence:</span>
                            <div className="w-full bg-muted rounded-full h-2.5">
                                <div
                                    className="bg-primary h-2.5 rounded-full"
                                    style={{ width: `${detectionResult.confidence * 100}%` }}
                                ></div>
                            </div>
                            <span className="text-sm font-mono">{ (detectionResult.confidence * 100).toFixed(0) }%</span>
                        </div>
                        <div>
                            <p className="font-medium">Reason:</p>
                            <p className="text-sm text-muted-foreground">{detectionResult.reason}</p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
