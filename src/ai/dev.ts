import { config } from 'dotenv';
config();

import '@/ai/flows/detect-scam-messages.ts';
import '@/ai/flows/engage-scammer.ts';
import '@/ai/flows/extract-intelligence.ts';
