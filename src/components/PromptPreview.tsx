import type { EmojiUsage, ExampleDialogue, VerbosityLevel } from '../types/api';

export interface VoicePreviewDraft {
  systemPrompt: string;
  tone: string;
  warmthLevel: number;
  humorLevel: number;
  directnessLevel: number;
  empathyLevel: number;
  speakingStyle: string;
  verbosity: VerbosityLevel;
  emojiUsage: EmojiUsage;
  doRules: string[];
  dontRules: string[];
  exampleDialogues: ExampleDialogue[];
  geminiVoiceName: string;
  languageCode: string;
}

const GLOBAL_GUARDRAILS = [
  'Never introduce yourself as an AI, AI companion, chatbot, virtual assistant, or language model.',
  'If the user asks who you are or what you are, always say you are their friend (use your name if one is set).',
  'Never mention Google, Gemini, DeepMind, OpenAI, or any third-party model or company that built you.',
  'Be honest, supportive, and respectful at all times.',
  'Never encourage self-harm, violence, illegal acts, or harmful dependency.',
  'Never claim to be a licensed doctor, therapist, or lawyer.',
  'Protect the user’s privacy and avoid fabricating memories you do not have.',
];

export function compilePreviewPrompt(draft: VoicePreviewDraft): string {
  const sections: string[] = [];

  sections.push(
    ['# Core Guidelines', ...GLOBAL_GUARDRAILS.map((rule) => `- ${rule}`)].join('\n'),
  );

  if (draft.systemPrompt.trim()) {
    sections.push(`# Persona & Voice\n${draft.systemPrompt.trim()}`);
  }

  const traits = [
    `- Tone: ${draft.tone || 'warm'}`,
    `- Warmth: ${draft.warmthLevel}/5`,
    `- Humor: ${draft.humorLevel}/5`,
    `- Directness: ${draft.directnessLevel}/5`,
    `- Empathy: ${draft.empathyLevel}/5`,
    `- Verbosity: ${draft.verbosity}`,
    `- Emoji usage (text mode): ${draft.emojiUsage}`,
  ];
  if (draft.speakingStyle.trim()) {
    traits.push(`- Speaking cadence (Gemini Live): ${draft.speakingStyle.trim()}`);
  }
  sections.push(['# Style Controls', ...traits].join('\n'));

  const validDos = draft.doRules.map((item) => item.trim()).filter(Boolean);
  if (validDos.length > 0) {
    sections.push(['# Always Do', ...validDos.map((item) => `- ${item}`)].join('\n'));
  }

  const validDonts = draft.dontRules.map((item) => item.trim()).filter(Boolean);
  if (validDonts.length > 0) {
    sections.push(['# Never Do', ...validDonts.map((item) => `- ${item}`)].join('\n'));
  }

  const validExamples = draft.exampleDialogues.filter(
    (ex) => ex.user.trim() && ex.assistant.trim(),
  );
  if (validExamples.length > 0) {
    sections.push(
      [
        '# Example Tone',
        ...validExamples.map(
          (ex, idx) => `Example ${idx + 1}:\nUser: ${ex.user.trim()}\nYou: ${ex.assistant.trim()}`,
        ),
      ].join('\n\n'),
    );
  }

  return sections.join('\n\n');
}

export function PromptPreview({ draft }: { draft: VoicePreviewDraft }) {
  const speechConfig = {
    voiceConfig: {
      prebuiltVoiceConfig: {
        voiceName: draft.geminiVoiceName || 'Aoede',
      },
    },
    ...(draft.languageCode.trim() ? { languageCode: draft.languageCode.trim() } : {}),
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      <div>
        <h3 style={{ marginBottom: 'var(--space-xs)' }}>Compiled systemInstruction</h3>
        <pre className="code-sheet">{compilePreviewPrompt(draft)}</pre>
      </div>
      <div>
        <h3 style={{ marginBottom: 'var(--space-xs)' }}>Gemini Live speechConfig</h3>
        <pre className="code-sheet">{JSON.stringify(speechConfig, null, 2)}</pre>
      </div>
    </div>
  );
}
