import { anthropicParser } from './anthropic.js';
import { genericParser } from './generic.js';
import { openaiParser } from './openai.js';
import type { FlightParser } from './types.js';

export function createDefaultParsers(): FlightParser[] {
  return [anthropicParser, openaiParser, genericParser];
}

export { anthropicParser, genericParser, openaiParser };
export type { FlightParser, FlightRecord, ParsedFlightMeta } from './types.js';
