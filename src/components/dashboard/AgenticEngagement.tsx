import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bot, Loader2, User } from "lucide-react";

type Message = {
    role: 'user' | 'model';
    content: string;
};

type AgenticEngagementProps = {
    conversation: Message[];
    handleEngageScammer: () => void;
    isEngaging: boolean;
};

export function AgenticEngagement({
    conversation,
    handleEngageScammer,
    isEngaging
}: AgenticEngagementProps) {
    const lastMessageIsModel = conversation.length > 0 && conversation[conversation.length - 1].role === 'model';
    
    return (
        <Card className="flex flex-col">
            <CardHeader>
                <CardTitle>Agentic Engagement</CardTitle>
                <CardDescription>Engage with the scammer to extract intelligence.</CardDescription>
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
                <Button onClick={handleEngageScammer} disabled={isEngaging || conversation.length === 0} className="w-full">
                    {isEngaging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
                    {lastMessageIsModel ? "Continue as Scammer (Mock)" : "Generate Agent Response"}
                </Button>
            </CardContent>
        </Card>
    );
}
