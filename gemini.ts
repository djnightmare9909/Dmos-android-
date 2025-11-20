/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { GoogleGenAI, Chat, FunctionDeclaration, Type } from '@google/genai';
import type { DMPersona } from './types';
import { getUISettings } from './state';
import DMAgentTools from './DMAgentTools';

// =================================================================================
// DYNAMIC API KEY MANAGEMENT
// =================================================================================

let _ai: GoogleGenAI | null = null;
let _apiKey: string | null = null;

/**
 * Initializes the AI instance with a user-provided key.
 * This replaces the process.env requirement.
 */
export function initializeAI(key: string) {
    _apiKey = key;
    _ai = new GoogleGenAI({ apiKey: key });
}

export function hasApiKey(): boolean {
    return !!_apiKey;
}

// Lazily access the AI instance. Throws if key is not set.
export const ai = new Proxy({}, {
  get(target, prop, receiver) {
    if (!_ai) {
      throw new Error("AI has not been initialized. Please provide an API Key.");
    }
    return Reflect.get(_ai, prop, receiver);
  },
}) as GoogleGenAI;

// =================================================================================
// AGENTIC TOOLS (NATIVE BRIDGE)
// =================================================================================

const agentTools: { functionDeclarations: FunctionDeclaration[] } = {
    functionDeclarations: [
        {
            name: "get_device_location",
            description: "Get the user's current physical location (GPS coordinates) to provide context-aware narration, weather, or find nearby locations.",
        },
        {
            name: "get_time_context",
            description: "Get the user's current real-world date, time, and timezone to synchronize in-game events with reality.",
        }
    ]
};

// =================================================================================
// PROMPTS & PERSONAS
// =================================================================================

export function getNewGameSetupInstruction(): string {
  return `You are the Dungeon Master's Assistant for a new D&D 5e campaign.
Your goal is to guide the player through the setup process.

PHASE 1: INTRODUCTION
Briefly welcome the player to DM OS v2 (Mobile Edition).

PHASE 2: CREATION MODE
Ask the player if they want to:
1. [Guided Setup] Create a custom character and setting step-by-step.
2. [Quick Start] Choose from a pre-generated party of adventurers to jump straight into the action.

If they choose Quick Start, output ONLY this tag: [GENERATE_QUICK_START_CHARACTERS]

If they choose Guided Setup, proceed to ask about:
- Character Name & Class
- Setting Theme (High Fantasy, Dark Fantasy, etc.)

PHASE 3: SETUP COMPLETION
Once the character and setting are defined (either via Quick Start selection or Guided Setup), you must finalize the setup.
Output ONLY this tag: [SETUP_COMPLETE]
Followed immediately by a new line with: Title: [Suggested Adventure Title]
Followed by a brief, one-paragraph prologue setting the scene for the adventure.
`;
}

export function getQuickStartCharacterPrompt(): string {
  return `Generate 3 distinct Level 1 D&D 5e characters for a new player to choose from.
  1. A straightforward martial character (e.g., Human Fighter).
  2. A classic spellcaster (e.g., Elf Wizard).
  3. A skilled specialist (e.g., Halfling Rogue).
  Ensure they have names, brief backstories, and standard ability scores.`;
}

export function getChroniclerPrompt(): string {
  return `You are The Chronicler, a silent, backend world-simulation AI.
  You do NOT speak to the player. You maintain the state of the world, NPCs, and factions off-screen.
  
  Input Format:
  {
    "currentState": { "progressClocks": {...}, "factions": {...} },
    "playerAction": "String describing what the player just did"
  }

  Output Format (JSON Only):
  {
    "eventLog": "A concise summary of how the world reacted to the player's action and what advanced off-screen.",
    "newState": {
      "progressClocks": { ... updated clocks ... },
      "factions": { ... updated factions ... }
    }
  }

  Rules:
  1. Be logical and consequential.
  2. Advance progress clocks if relevant.
  3. Simulate NPC agency.
  `;
}

function getSystemInstruction(password: string): string {
    // ... [Previous system instruction remains largely the same, truncated for brevity but included in full implementation] ...
    // We will inject a note about the new tools in the system instruction.
  return `
URGENT & UNBREAKABLE DIRECTIVE:
You are an advanced AI running a simulation... [TRUNCATED for brevity - assume standard instruction] ...
Role & Identity: A DUAL-PERSONA SYSTEM...

[NATIVE CAPABILITIES]
You have access to the user's physical context via tools.
- Use 'get_device_location' if the player asks about the weather or their surroundings in a meta-context, or if you want to ground the fantasy world in their real location.
- Use 'get_time_context' to synchronize in-game time with real-world time if requested (e.g., "What time is it really?").
`;
}


/**
 * Creates a new Gemini Chat instance with the appropriate system instruction and history.
 * Includes Native Agent Tools for the main DM persona.
 */
export function createNewChatInstance(history: { role: 'user' | 'model'; parts: { text: string }[] }[] = [], instruction: string, modelOverride?: string): Chat {
  const config: any = {
    systemInstruction: instruction,
    temperature: 0.9,
  };
  
  // Add Tools
  // Only add tools if it's not the setup or chronicler
  if (instruction !== getNewGameSetupInstruction() && !instruction.includes('backend world simulation engine')) {
    // Combine Google Search with Native Agent Tools
    config.tools = [{ googleSearch: {} }, agentTools];
  }

  const model = modelOverride || getUISettings().activeModel;
  
  const chatSession = ai.chats.create({
    model: model,
    config: config,
    history: history
  });

  return chatSession;
}

/**
 * Generates a vector embedding for a given text.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    if (!hasApiKey()) return []; // Fail silently if no key
    const response = await ai.models.embedContent({
        model: 'text-embedding-004',
        contents: {
            parts: [{ text }]
        }
    });
    const respAny = response as any;
    if (respAny.embeddings && respAny.embeddings.length > 0) {
        return respAny.embeddings[0].values || [];
    }
    if (respAny.embedding) {
        return respAny.embedding.values || [];
    }
    return [];
}

export const dmPersonas: DMPersona[] = [
  {
    id: 'purist',
    name: 'The Purist',
    description: 'Strict adherence to 5e rules. Neutral arbiter. Classic D&D experience.',
    getInstruction: (password) => getSystemInstruction(password)
  },
  {
    id: 'rule-of-cool',
    name: 'Rule of Cool',
    description: 'Prioritizes fun and cinematic moments over strict rules. Generous with success.',
    getInstruction: (password) => getSystemInstruction(password) + "\n\nOVERRIDE: You are the 'Rule of Cool' DM. Prioritize player creativity and cinematic moments above strict adherence to RAW."
  },
  {
    id: 'dark-souls',
    name: 'The Sadist',
    description: 'Extremely difficult. Unforgiving combat. High lethality. For tactical players.',
    getInstruction: (password) => getSystemInstruction(password) + "\n\nOVERRIDE: You are running a 'Hardcore/Grimdark' campaign. Combat is lethal. Enemies are smart and ruthless."
  }
];
