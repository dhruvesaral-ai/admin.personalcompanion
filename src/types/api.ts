export type UserRole = 'USER' | 'ADMIN';
export type Presentation = 'FEMININE' | 'MASCULINE' | 'ANDROGYNOUS' | 'NEUTRAL';
export type LookStyle = 'REALISTIC' | 'ANIME' | 'STYLIZED_3D' | 'ILLUSTRATED' | 'MINIMAL';
export type VerbosityLevel = 'CONCISE' | 'BALANCED' | 'DETAILED';
export type EmojiUsage = 'NONE' | 'MINIMAL' | 'MODERATE' | 'EXPRESSIVE';
export type OtpChannel = 'EMAIL' | 'SMS';

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  name: string | null;
  preferredName: string | null;
  role: UserRole;
  timezone: string | null;
  preferredLanguage: string | null;
  customInstructions: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExampleDialogue {
  user: string;
  assistant: string;
}

export interface CompanionVoice {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  presentation: Presentation;
  tags: string[];
  geminiVoiceName: string;
  languageCode: string | null;
  sampleAudioUrl: string | null;
  systemPrompt: string;
  tone: string;
  warmthLevel: number;
  humorLevel: number;
  directnessLevel: number;
  empathyLevel: number;
  speakingStyle: string | null;
  verbosity: VerbosityLevel;
  emojiUsage: EmojiUsage;
  doRules: string[];
  dontRules: string[];
  greetingMessage: string | null;
  exampleDialogues: ExampleDialogue[] | null;
  chatModelName: string;
  liveModelName: string;
  temperature: number;
  topP: number | null;
  maxOutputTokens: number | null;
  isActive: boolean;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanionLook {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  presentation: Presentation;
  style: LookStyle;
  tags: string[];
  thumbnailUrl: string | null;
  avatarUrl: string | null;
  portraitUrl: string | null;
  animationUrl: string | null;
  accentColor: string | null;
  backgroundColor: string | null;
  defaultVoiceId: string | null;
  defaultVoice?: CompanionVoice | null;
  isActive: boolean;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Companion {
  id: string;
  userId: string;
  name: string | null;
  lookId: string;
  look: CompanionLook;
  voiceId: string;
  voice: CompanionVoice;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HealthStatus {
  status: 'ok' | 'error';
  database: 'connected' | 'disconnected';
}

export interface SendOtpResponse {
  challengeId: string;
  channel: OtpChannel;
  target: string;
  expiresAt: string;
  bypassed: boolean;
  message: string;
}

export interface VerifyOtpResponse {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: User;
  isNewUser: boolean;
}

export interface PlaygroundHistoryItem {
  role: 'user' | 'model';
  content: string;
}

export interface PlaygroundChatResponse {
  reply: string;
  modelName: string;
  liveModelName: string;
  speechConfig: {
    voiceConfig: {
      prebuiltVoiceConfig: {
        voiceName: string;
      };
    };
    languageCode?: string;
  };
  systemInstruction: string;
  latencyMs: number;
  usage: {
    promptTokens: number | null;
    completionTokens: number | null;
    totalTokens: number | null;
  };
  finishReason: string | null;
}

export const GEMINI_LIVE_VOICES = [
  'Aoede',
  'Kore',
  'Puck',
  'Charon',
  'Zephyr',
  'Fenrir',
  'Leda',
  'Orus',
] as const;

export const PRESENTATION_OPTIONS: Presentation[] = [
  'FEMININE',
  'MASCULINE',
  'ANDROGYNOUS',
  'NEUTRAL',
];

export const LOOK_STYLE_OPTIONS: LookStyle[] = [
  'STYLIZED_3D',
  'REALISTIC',
  'ANIME',
  'ILLUSTRATED',
  'MINIMAL',
];

export const VERBOSITY_OPTIONS: VerbosityLevel[] = ['CONCISE', 'BALANCED', 'DETAILED'];
export const EMOJI_OPTIONS: EmojiUsage[] = ['NONE', 'MINIMAL', 'MODERATE', 'EXPRESSIVE'];

export function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((word, index) => (index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(' ');
}
