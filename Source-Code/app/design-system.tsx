import { useState } from 'react';
import { View } from 'react-native';
import {
  AccessibleButton,
  AccessibleText,
  Badge,
  Card,
  IconButton,
  ListeningIndicator,
  MicrophoneIndicator,
  ScreenContainer,
  SectionHeader,
  SegmentedControl,
  StatusBanner,
  ToggleRow,
} from '@/src/components';
import type { ListeningState, MicrophoneState } from '@/src/components';
import { useTheme } from '@/src/theme';
import type { ThemePreference } from '@/src/theme';

/**
 * Design-system preview only. No examination workflow is implemented here.
 * Demonstrates light/dark themes, high contrast, typography, accessible
 * controls, status banners, microphone and listening indicators.
 */
export default function DesignSystemScreen() {
  const { theme, themePreference, setThemePreference, highContrast, setHighContrast } =
    useTheme();
  const [micState, setMicState] = useState<MicrophoneState>('idle');
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const listeningState: ListeningState =
    micState === 'listening'
      ? 'listening'
      : micState === 'processing'
        ? 'processing'
        : micState === 'muted' || micState === 'error'
          ? 'stopped'
          : 'idle';

  const themeOptions: readonly { value: ThemePreference; label: string }[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];

  return (
    <ScreenContainer
      header="ExamScribe"
      description="Accessibility-first design system preview. Built for dictation, read-back and independent exam completion."
    >
      <Card tone="accent" accessibilityLabel="ExamScribe accessibility-first design system">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <Badge label="Offline-first" tone="brand" />
          <Badge label="WCAG 2.2 AA" tone="success" />
          <Badge label="Voice + non-voice" tone="neutral" />
        </View>
        <AccessibleText variant="bodyLarge" color="accentSoftText">
          Purple, blue and white with high-contrast and dark modes, large readable type
          and controls that never rely on color alone.
        </AccessibleText>
      </Card>

      <SectionHeader
        title="Display & contrast"
        caption="Switch themes and enable maximum contrast at any time."
      />
      <SegmentedControl
        label="Theme mode"
        options={themeOptions}
        value={themePreference}
        onValueChange={setThemePreference}
      />
      <ToggleRow
        label="High contrast mode"
        description="Maximum text contrast and strong borders for low-vision use."
        value={highContrast}
        onValueChange={setHighContrast}
        iconName="contrast"
      />

      <SectionHeader
        title="Microphone & listening indicators"
        caption="Every state is announced aloud, shown in text and paired with an icon."
      />
      <MicrophoneIndicator state={micState} size="large" />
      <ListeningIndicator state={listeningState} contextLabel="Dictation status" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md }}>
        <AccessibleButton
          label="Preview listening"
          iconName="mic"
          variant="primary"
          onPress={() => setMicState('listening')}
        />
        <AccessibleButton
          label="Preview processing"
          iconName="reload"
          variant="secondary"
          onPress={() => setMicState('processing')}
        />
        <AccessibleButton
          label="Preview muted"
          iconName="mic-off"
          variant="outline"
          onPress={() => setMicState('muted')}
        />
        <AccessibleButton
          label="Reset indicator"
          iconName="refresh"
          variant="ghost"
          onPress={() => {
            setMicState('idle');
            setAnnouncement(null);
          }}
        />
      </View>

      <SectionHeader title="Status messages" caption="Spoken and visual feedback for every tone." />
      <StatusBanner
        tone="info"
        title="Saved on this device"
        message="Your answers remain available without an internet connection."
      />
      <StatusBanner tone="success" title="Read-back ready" message="Press read back to review your answer." />
      <StatusBanner
        tone="warning"
        title="Time running low"
        message="Five minutes remain in this session."
      />
      <StatusBanner
        tone="error"
        title="Microphone unavailable"
        message="Check permissions or switch to non-voice input."
      />

      <SectionHeader title="Accessible controls" caption="Minimum 56 dp height with clear labels and hints." />
      <AccessibleButton
        label="Primary action"
        iconName="checkmark-circle"
        hint="Demo button for the design system."
        onPress={() => setAnnouncement('Primary action activated.')}
      />
      <AccessibleButton
        label="Secondary action"
        iconName="volume-high"
        variant="secondary"
        onPress={() => setAnnouncement('Secondary action activated.')}
      />
      <AccessibleButton
        label="Outlined action"
        iconName="document-text"
        variant="outline"
        onPress={() => setAnnouncement('Outlined action activated.')}
      />
      <AccessibleButton
        label="Destructive action"
        iconName="trash-outline"
        variant="danger"
        onPress={() => setAnnouncement('Destructive action preview activated.')}
      />
      <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
        <IconButton
          iconName="volume-high"
          accessibilityLabel="Preview read back"
          tone="primary"
          onPress={() => setAnnouncement('Read-back preview activated.')}
        />
        <IconButton
          iconName="headset-outline"
          accessibilityLabel="Preview audio settings"
          onPress={() => setAnnouncement('Audio settings preview activated.')}
        />
        <IconButton
          iconName="shield-checkmark"
          accessibilityLabel="Preview privacy status"
          onPress={() => setAnnouncement('Privacy status preview activated.')}
        />
      </View>
      {announcement ? (
        <StatusBanner tone="info" title="Control feedback" message={announcement} />
      ) : null}

      <SectionHeader title="Typography scale" caption="Starts at 18 dp for body text and scales with OS settings." />
      <Card>
        <AccessibleText variant="display">Display 34</AccessibleText>
        <AccessibleText variant="title">Title 28</AccessibleText>
        <AccessibleText variant="heading">Heading 22</AccessibleText>
        <AccessibleText variant="bodyLarge">Large body 20</AccessibleText>
        <AccessibleText variant="body">Body 18 — comfortable reading for exam content.</AccessibleText>
        <AccessibleText variant="label">Label 16</AccessibleText>
        <AccessibleText variant="caption">Caption 14 — secondary hints and metadata.</AccessibleText>
      </Card>
    </ScreenContainer>
  );
}
