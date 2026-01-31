import { config } from 'dotenv';
config();

import '@/ai/flows/engage-scammers-with-persona.ts';
import '@/ai/flows/extract-sensitive-information.ts';
import '@/ai/flows/detect-scam-messages.ts';