"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bot, Loader2, User, Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

type Message = {
    role: 'user' | 'model';
    content: string;
};

type AgenticEngagementProps = {
    conversation: Message[];
    handleEngageScammer: () => void;
    isEngaging: boolean;
    userMessage: string;
    setUserMessage: (message: string) => void;
    handleSendMessage: () => void;
};

export function AgenticEngagement({
    conversation,
    handleEngageScammer,
    isEngaging,
    userMessage,
    setUserMessage,
    handleSendMessage
}: AgenticEngagementProps) {
    const lastMessageIsUser = conversation.length > 0 && conversation[conversation.length - 1].role === 'user';
    
    return (
        <Card className="flex flex-col">
            <CardHeader>
                <CardTitle>Agentic Engagement</CardTitle>
                <CardDescription>Engage with the scammer to extract intelligence. You can type replies as the scammer.</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col gap-4">
                <ScrollArea className="h-72 w-full rounded-md border p-4">
                    <div className="space-y-4">
                        {conversation.length === 0 && <p className="text-sm text-muted-foreground text-center">Conversation will appear here.</p>}
                        {conversation.map((msg, index) => (
                            <div key={index} className={`flex items-start gap-3 ${msg.role === 'model' ? 'justify-end' : 'justify-start'}`}>
                                {msg.role === 'user' && (
                                    <Avatar className="w-8 h-8">
                                        <AvatarFallback><User className="w-4 h-4" /></AvatarFallback>
                                    </Avatar>
                                )}
                                <div className={`max-w-[75%] rounded-lg px-3 py-2 ${msg.role === 'model' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                    <p className="text-sm">{msg.content}</p>
                                </div>
                                {msg.role === 'model' && (
                                    <Avatar className="w-8 h-8">
                                        <AvatarFallback><Bot className="w-4 h-4" /></AvatarFallback>
                                    </Avatar>
                                )}
                            </div>
                        ))}
                    </div>
                </ScrollArea>
                {conversation.length > 0 && (
                    <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                             <Textarea
                                placeholder="Type your response as the scammer..."
                                value={userMessage}
                                onChange={(e) => setUserMessage(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSendMessage();
                                  }
                                }}
                                className="flex-grow"
                                rows={1}
                            />
                            <Button onClick={handleSendMessage} size="icon" disabled={!userMessage.trim()}>
                                <Send className="h-4 w-4" />
                                <span className="sr-only">Send</span>
                            </Button>
                        </div>

                        <Button onClick={handleEngageScammer} disabled={isEngaging || !lastMessageIsUser} className="w-full">
                            {isEngaging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
                            Generate Agent Response
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
