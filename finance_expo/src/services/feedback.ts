import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

import tapSound from '../../assets/sounds/tap.wav';

export type FeedbackKind = 'tap' | 'success' | 'error';

let player: AudioPlayer | null = null;
let audioConfigured = false;

function getPlayer(): AudioPlayer | null {
  if (Platform.OS === 'web') return null;
  if (!audioConfigured) {
    audioConfigured = true;
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }
  if (!player) {
    try {
      player = createAudioPlayer(tapSound);
    } catch {
      player = null;
    }
  }
  return player;
}

function playSound() {
  const instance = getPlayer();
  if (!instance) return;
  try {
    void instance
      .seekTo(0)
      .then(() => instance.play())
      .catch(() => {});
  } catch {
    // Ignore playback failures (e.g. no audio route available).
  }
}

async function playHaptics(kind: FeedbackKind) {
  try {
    if (kind === 'error') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else if (kind === 'success') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics are unavailable on some devices/platforms.
  }
}

/** Plays the in-app sound effect and a haptic pulse in response to a user action. */
export function triggerFeedback(kind: FeedbackKind = 'tap') {
  playSound();
  void playHaptics(kind);
}
