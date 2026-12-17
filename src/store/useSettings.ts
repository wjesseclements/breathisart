import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  type BreathPattern,
  clampPatternName,
  describePhases,
  findPatternById,
  validatePhases,
} from '../engine/patterns';

export type ThemePreference = 'dark' | 'light' | 'system';
export type MotionPreference = 'system' | 'reduced';

export type Texture = 'Shore' | 'Air' | 'Grove';
interface SettingsState {
  dim: boolean;
  setDim: (value: boolean) => void;
  texture: Texture;
  breathTone: number;
  holdResonance: boolean;
  setTexture: (value: Texture) => void;
  setBreathTone: (value: number) => void;
  setHoldResonance: (value: boolean) => void;
  selectedPatternId: string;
  showCountdown: boolean;
  customPatterns: BreathPattern[];
  /** Phase tones, off by default (PRD §5). */
  audioCues: boolean;
  /** Shared by soundscape and breath tone. 0 = silent. */
  volume: number;
  haptics: boolean;
  /** Timed session length in minutes; null = open-ended (default). */
  sessionLengthMin: number | null;
  /**
   * Settling beat before the first inhale. A pattern may override it — the
   * physiological sigh sets 0, because it is the panic-button pattern.
   */
  leadInSeconds: number;
  theme: ThemePreference;
  /** 'reduced' forces reduced motion regardless of the OS setting. */
  motionPreference: MotionPreference;
  /** First-visit "Follow the orb" line — shown once, never again. */
  onboardingDismissed: boolean;
  /**
   * Polite `aria-live` phase announcements. On by default because they are the
   * only pacing cue a non-visual user has, but switchable: ~15 announcements a
   * minute with no off switch is worse than useless once the queue lags.
   */
  spokenCues: boolean;
  selectPattern: (id: string) => void;
  dismissOnboarding: () => void;
  setShowCountdown: (show: boolean) => void;
  saveCustomPattern: (pattern: BreathPattern) => void;
  deleteCustomPattern: (id: string) => void;
  setAudioCues: (on: boolean) => void;
  setVolume: (volume: number) => void;
  setHaptics: (on: boolean) => void;
  setSessionLength: (minutes: number | null) => void;
  setLeadIn: (seconds: number) => void;
  setTheme: (theme: ThemePreference) => void;
  setMotionPreference: (preference: MotionPreference) => void;
  setSpokenCues: (on: boolean) => void;
}

function validPattern(value: unknown): value is BreathPattern {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<BreathPattern>;
  return (
    typeof p.id === 'string' &&
    !!p.id &&
    !findPatternById(p.id) &&
    p.id !== '__shared__' &&
    typeof p.name === 'string' &&
    !!p.name.trim() &&
    Array.isArray(p.phases) &&
    p.phases.every(
      (phase) =>
        phase &&
        ['inhale', 'hold', 'exhale'].includes(phase.kind) &&
        (phase.label === undefined || typeof phase.label === 'string'),
    ) &&
    validatePhases(p.phases).length === 0
  );
}
function restore(raw: unknown, defaults: SettingsState): SettingsState {
  if (!raw || typeof raw !== 'object') return defaults;
  const data = raw as Partial<SettingsState>;
  const result = { ...defaults };
  for (const key of [
    'showCountdown',
    'dim',
    'holdResonance',
    'audioCues',
    'haptics',
    'onboardingDismissed',
    'spokenCues',
  ] as const) {
    const value = data[key];
    if (typeof value === 'boolean') result[key] = value;
  }
  if (data.texture === 'Shore' || data.texture === 'Air' || data.texture === 'Grove')
    result.texture = data.texture;
  if (typeof data.breathTone === 'number' && data.breathTone >= 0 && data.breathTone <= 1)
    result.breathTone = data.breathTone;
  const { volume, leadInSeconds, sessionLengthMin, theme, motionPreference } = data;
  if (typeof volume === 'number' && volume >= 0 && volume <= 1) result.volume = volume;
  if (typeof leadInSeconds === 'number' && leadInSeconds >= 0 && leadInSeconds <= 10)
    result.leadInSeconds = leadInSeconds;
  if (
    typeof sessionLengthMin === 'number' &&
    Number.isInteger(sessionLengthMin) &&
    sessionLengthMin >= 1 &&
    sessionLengthMin <= 180
  )
    result.sessionLengthMin = sessionLengthMin;
  if (theme === 'dark' || theme === 'light' || theme === 'system') result.theme = theme;
  if (motionPreference === 'system' || motionPreference === 'reduced')
    result.motionPreference = motionPreference;
  const seen = new Set<string>();
  result.customPatterns = [];
  if (Array.isArray(data.customPatterns))
    for (const p of data.customPatterns) {
      if (!validPattern(p) || seen.has(p.id)) continue;
      seen.add(p.id);
      result.customPatterns.push({
        id: p.id,
        name: clampPatternName(p.name),
        phases: p.phases,
        builtIn: false,
        tagline: describePhases(p.phases),
      });
    }
  const id = data.selectedPatternId;
  if (typeof id === 'string' && (findPatternById(id) || seen.has(id)))
    result.selectedPatternId = id;
  return result;
}
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      selectedPatternId: 'box',
      showCountdown: true,
      customPatterns: [],
      audioCues: false,
      volume: 0.6,
      dim: false,
      setDim: (dim) => set({ dim }),
      texture: 'Shore',
      breathTone: 0.45,
      holdResonance: true,
      setTexture: (texture) => set({ texture }),
      setBreathTone: (breathTone) => set({ breathTone }),
      setHoldResonance: (holdResonance) => set({ holdResonance }),
      haptics: false,
      sessionLengthMin: null,
      leadInSeconds: 3,
      theme: 'dark',
      motionPreference: 'system',
      onboardingDismissed: false,
      spokenCues: true,
      selectPattern: (id) => set({ selectedPatternId: id }),
      dismissOnboarding: () => set({ onboardingDismissed: true }),
      setShowCountdown: (show) => set({ showCountdown: show }),
      saveCustomPattern: (pattern) =>
        set((s) => ({
          customPatterns: s.customPatterns.some((p) => p.id === pattern.id)
            ? s.customPatterns.map((p) => (p.id === pattern.id ? pattern : p))
            : [...s.customPatterns, pattern],
        })),
      deleteCustomPattern: (id) =>
        set((s) => ({
          customPatterns: s.customPatterns.filter((p) => p.id !== id),
          // Deleting the selected pattern falls back to the default.
          selectedPatternId: s.selectedPatternId === id ? 'box' : s.selectedPatternId,
        })),
      setAudioCues: (on) => set({ audioCues: on }),
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
      setHaptics: (on) => set({ haptics: on }),
      setSessionLength: (minutes) => set({ sessionLengthMin: minutes }),
      setLeadIn: (seconds) => set({ leadInSeconds: Math.max(0, Math.min(10, seconds)) }),
      setTheme: (theme) => set({ theme }),
      setMotionPreference: (preference) => set({ motionPreference: preference }),
      setSpokenCues: (on) => set({ spokenCues: on }),
    }),
    // Still the old name, on purpose. The app was Stillpoint until October 2026,
    // and this key is where every visitor's settings and custom patterns live:
    // renaming it would quietly erase them all. It is never shown to anyone.
    {
      name: 'stillpoint:settings',
      version: 1,
      // Version zero used the same fields without validation.
      migrate: (raw, version) => {
        if (version !== 0) throw Error('Unknown settings version');
        return raw as SettingsState;
      },
      merge: restore,
    },
  ),
);
