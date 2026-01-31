import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bot, User, Banknote, Smartphone, Link as LinkIcon, FileJson, Loader2 } from "lucide-react";
import type { EngageScammerOutput } from "@/ai/flows/engage-scammers-with-persona";
import type { ConversationTurn } from "@/app/page";

type EngagementPanelProps = {
    handleEngageScammer: () => void;
    isEngaging: boolean;
    isScam: boolean | undefined;
    conversation: ConversationTurn[];
    extractedInfo: EngageScammerOutput['extractedInformation'] | null;
};

export function EngagementPanel({
    handleEngageScammer,
    isEngaging,
    isScam,
    conversation,
    extractedInfo
}: EngagementPanelProps) {
    const hasExtractedInfo = extractedInfo && (extractedInfo.bankAccountDetails || (extractedInfo.phishingLinks && extractedInfo.phishingLinks.length > 0) || (extractedInfo.upiIds && extractedInfo.upiIds.length > 0));

    return (
        <Card className="flex flex-col h-full">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>Agentic Engagement</CardTitle>
                        <CardDescription>AI-powered interaction and intelligence extraction.</CardDescription>
                    </div>
                    <Button onClick={handleEngageScammer} disabled={isEngaging || !isScam}>
                        {isEngaging && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Engage Scammer
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="flex-grow grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-hidden">
                <div className="flex flex-col gap-4">
                    <h4 className="font-semibold">Live Conversation</h4>
                    <ScrollArea className="h-[300px] w-full rounded-md border p-4 bg-muted/20">
                        {isEngaging && (
                             <div className="flex items-center justify-center h-full">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        )}
                        {conversation.length > 0 ? (
                            <div className="space-y-4">
                                {conversation.map((turn, index) => (
                                    <div key={index} className={`flex items-start gap-3 ${turn.role === 'AI' ? 'justify-start' : 'justify-end'}`}>
                                        {turn.role === 'AI' && <div className="p-2 rounded-full bg-primary/20"><Bot className="h-5 w-5 text-primary" /></div>}
                                        <div className={`rounded-lg p-3 max-w-[80%] ${turn.role === 'AI' ? 'bg-background' : 'bg-primary text-primary-foreground'}`}>
                                            <p className="text-sm">{turn.message}</p>
                                        </div>
                                        {turn.role === 'Scammer' && <div className="p-2 rounded-full bg-destructive/20"><User className="h-5 w-5 text-destructive" /></div>}
                                    </div>
                                ))}
                            </div>
                        ) : !isEngaging && (
                            <div className="flex items-center justify-center h-full text-muted-foreground">
                                <p>Conversation will appear here...</p>
                            </div>
                        )}
                    </ScrollArea>
                </div>
                <div className="flex flex-col gap-4">
                     <h4 className="font-semibold">Extracted Intelligence</h4>
                     <Card className={`flex-grow ${hasExtractedInfo ? 'border-accent' : ''}`}>
                        <CardContent className="p-4 space-y-4">
                            {!extractedInfo && !isEngaging && (
                                <div className="flex items-center justify-center h-full text-muted-foreground">
                                    <p>Extracted data will be shown here.</p>
                                </div>
                            )}
                            {isEngaging && !extractedInfo && (
                                 <div className="flex items-center justify-center h-full">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            )}
                            {extractedInfo && (
                                <>
                                    <div className="flex items-start gap-3">
                                        <Banknote className="h-5 w-5 mt-1 text-accent flex-shrink-0" />
                                        <div>
                                            <p className="font-medium">Bank Account</p>
                                            <p className="text-sm text-muted-foreground font-mono">{extractedInfo.bankAccountDetails || 'N/A'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <Smartphone className="h-5 w-5 mt-1 text-accent flex-shrink-0" />
                                        <div>
                                            <p className="font-medium">UPI IDs</p>
                                            {extractedInfo.upiIds && extractedInfo.upiIds.length > 0 ? (
                                                extractedInfo.upiIds.map((upi, i) => (
                                                    <p key={i} className="text-sm text-muted-foreground font-mono">{upi}</p>
                                                ))
                                            ) : (
                                                <p className="text-sm text-muted-foreground font-mono">N/A</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <LinkIcon className="h-5 w-5 mt-1 text-accent flex-shrink-0" />
                                        <div>
                                            <p className="font-medium">Phishing Links</p>
                                            {extractedInfo.phishingLinks && extractedInfo.phishingLinks.length > 0 ? (
                                                extractedInfo.phishingLinks.map((link, i) => (
                                                    <p key={i} className="text-sm text-muted-foreground font-mono break-all">{link}</p>
                                                ))
                                            ) : (
                                                <p className="text-sm text-muted-foreground font-mono">N/A</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <FileJson className="h-5 w-5 mt-1 text-accent flex-shrink-0" />
                                        <div>
                                            <p className="font-medium">JSON Output</p>
                                            <pre className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md font-mono mt-1 overflow-x-auto">
                                                {JSON.stringify(extractedInfo, null, 2)}
                                            </pre>
                                        </div>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>
    );
}
