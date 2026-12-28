import { anthropicParser } from './anthropic.js';
import { genericParser } from './generic.js';
import { geminiParser } from './gemini.js';
import { openaiParser } from './openai.js';
import type { FlightParser } from './types.js';

export function createDefaultParsers(): FlightParser[] {
  return [anthropicParser, openaiParser, geminiParser, genericParser];
}

export { anthropicParser, genericParser, geminiParser, openaiParser };
export type { FlightParser, FlightRecord, ParsedFlightMeta } from './types.js';
