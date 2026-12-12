"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, FileDown } from "lucide-react";
import type { ExtractIntelligenceOutput } from "@/ai/flows/extract-intelligence";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Separator } from "@/components/ui/separator";

type IntelligenceExtractionProps = {
    intelligence: ExtractIntelligenceOutput | null;
    handleExtractIntelligence: () => void;
    isExtracting: boolean;
};

export function IntelligenceExtraction({
    intelligence,
    handleExtractIntelligence,
    isExtracting,
}: IntelligenceExtractionProps) {

    const handleExportPdf = () => {
        if (!intelligence) return;

        const doc = new jsPDF();

        // Title
        doc.setFontSize(20);
        doc.text("Scam Intelligence Report", 14, 22);

        // Date
        doc.setFontSize(10);
        doc.text(`Report generated on: ${new Date().toLocaleString()}`, 14, 30);
        
        // Summary
        doc.setFontSize(16);
        doc.text("Scammer's Objective Summary:", 14, 45);
        doc.setFontSize(12);
        const summaryLines = doc.splitTextToSize(intelligence.summary, 180);
        doc.text(summaryLines, 14, 52);
        
        const tableStartY = 52 + (summaryLines.length * 5) + 10;

        // Extracted Data Table
        const extractedInfo = intelligence.extractedInfo ?? [];
        if (extractedInfo.length > 0) {
            autoTable(doc, {
                startY: tableStartY,
                head: [['Type', 'Value', 'Confidence']],
                body: extractedInfo.map(info => [
                    info.type,
                    info.value,
                    `${(info.confidence * 100).toFixed(0)}%`
                ]),
                theme: 'striped',
                headStyles: { fillColor: [34, 34, 34] },
            });
        }

        doc.save("scam-intelligence-report.pdf");
    };

    return (
        <Card className="flex flex-col h-full">
            <CardHeader>
                <CardTitle>Intelligence Extraction</CardTitle>
                <CardDescription>Analyze the conversation for actionable intelligence.</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col gap-4">
                <Button onClick={handleExtractIntelligence} disabled={isExtracting} className="w-full">
                    {isExtracting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Extract Intelligence
                </Button>
                {intelligence && (
                    <div className="space-y-4">
                        <Button onClick={handleExportPdf} variant="outline" className="w-full">
                            <FileDown className="mr-2 h-4 w-4" />
                            Export Report as PDF
                        </Button>
                        <Separator />
                        <div>
                            <h4 className="font-semibold">Scammer Objective</h4>
                            <p className="text-sm text-muted-foreground">{intelligence.summary}</p>
                        </div>
                        <div>
                            <h4 className="font-semibold">Extracted Data</h4>
                            {(intelligence.extractedInfo?.length ?? 0) > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Value</TableHead>
                                            <TableHead className="text-right">Confidence</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {intelligence.extractedInfo?.map((info, index) => (
                                            <TableRow key={index}>
                                                <TableCell><Badge variant="secondary">{info.type}</Badge></TableCell>
                                                <TableCell className="font-mono">{info.value}</TableCell>
                                                <TableCell className="text-right font-mono">{(info.confidence * 100).toFixed(0)}%</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <p className="text-sm text-muted-foreground">No specific data points extracted yet.</p>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
