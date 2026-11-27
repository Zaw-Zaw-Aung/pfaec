import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui/app-text';
import { LocalizedTextInput as TextInput } from '@/components/ui/localized-text-input';
import { useAuth } from '@/context/auth-context';
import { usePreferences } from '@/context/preferences-context';
import { Alert } from '@/services/app-alert';
import { financeApi } from '@/services/api';
import type { Gender } from '@/types/finance';
import { getErrorMessage } from '@/utils/errors';
import { getCurrencyInfo } from '@/constants/currencies';

const GENDER_OPTIONS: Gender[] = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

async function createWebAvatar(uri: string) {
  const image = new globalThis.Image();
  image.src = uri;
  await image.decode();

  const size = 512;
  const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
  const sourceSize = size / scale;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Photo editing is unavailable in this browser.');

  context.drawImage(
    image,
    (image.naturalWidth - sourceSize) / 2,
    (image.naturalHeight - sourceSize) / 2,
    sourceSize,
    sourceSize,
    0,
    0,
    size,
    size,
  );
  return canvas.toDataURL('image/jpeg', 0.78);
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut, setUser } = useAuth();
  const { currency, accent, accentFill, colorPalette, triggerFeedback } = usePreferences();
  const [editorOpen, setEditorOpen] = useState(false);
  const [nickname, setNickname] = useState(user?.name ?? '');
  const [gender, setGender] = useState<Gender | null>(user?.gender ?? null);
  const [draftAvatarUri, setDraftAvatarUri] = useState(user?.avatarUri ?? null);
  const [saving, setSaving] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const initial = (user?.name || user?.email || 'M').trim().charAt(0).toUpperCase();

  function openEditor() {
    setNickname(user?.name ?? '');
    setGender(user?.gender ?? null);
    setDraftAvatarUri(user?.avatarUri ?? null);
    setEditorOpen(true);
  }

  async function choosePhoto(source: 'album' | 'camera') {
    triggerFeedback('tap');
    setPickingPhoto(true);
    try {
      if (Platform.OS !== 'web') {
        const permission =
          source === 'camera'
            ? await ImagePicker.requestCameraPermissionsAsync()
            : await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Permission needed',
            source === 'camera'
              ? 'Allow camera access to take a profile photo.'
              : 'Allow photo access to choose a profile photo.',
          );
          return;
        }
      }

      const options = {
        mediaTypes: ['images' as const],
        allowsEditing: true,
        aspect: [1, 1] as [number, number],
        quality: 0.75,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) throw new Error('The selected photo could not be loaded.');
      if (Platform.OS === 'web') {
        setDraftAvatarUri(await createWebAvatar(asset.uri));
      } else {
        setDraftAvatarUri(asset.uri);
      }
    } catch (error) {
      Alert.alert('Could not select photo', getErrorMessage(error));
    } finally {
      setPickingPhoto(false);
    }
  }

  async function saveProfile() {
    if (!user) return;
    const trimmedNickname = nickname.trim();
    if (!trimmedNickname) {
      Alert.alert('Nickname required', 'Enter a nickname before saving your profile.');
      return;
    }

    setSaving(true);
    try {
      let avatarUri = draftAvatarUri;
      if (avatarUri && avatarUri !== user.avatarUri && Platform.OS !== 'web') {
        const avatarFile = new File(Paths.document, `profile-avatar-${user.id}-${Date.now()}.jpg`);
        await new File(avatarUri).copy(avatarFile);
        avatarUri = avatarFile.uri;
      }

      const updated = await financeApi.updateProfile({ name: trimmedNickname, gender, avatarUri });
      setUser({ ...updated, gender, avatarUri });
      setEditorOpen(false);
      Alert.alert('Profile updated', 'Your profile details have been saved.');
    } catch (error) {
      Alert.alert('Could not update profile', getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  function confirmSignOut() {
    triggerFeedback('tap');
    Alert.alert('Log out?', 'You will need to sign in again to see your data.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  return (
    <View className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]">
      <ScrollView
        contentContainerStyle={{
          paddingTop: Math.max(insets.top, 20),
          paddingBottom: Math.max(insets.bottom, 24) + 80,
        }}
        showsVerticalScrollIndicator={false}>
        <View className="px-5">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-[28px] font-bold tracking-tight text-zinc-900 dark:text-white">Profile</Text>
              <Text className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                Your account and personal preferences.
              </Text>
            </View>
            <Pressable
              onPress={() => {
                triggerFeedback('tap');
                openEditor();
              }}
              accessibilityRole="button"
              accessibilityLabel="Edit profile"
              className="flex-row items-center gap-1.5 rounded-xl bg-white px-3 py-2.5 shadow-sm dark:bg-[#1B1B1D]">
              <Ionicons name="create-outline" size={18} color={accent} />
              <Text style={{ color: accent }} className="text-sm font-bold">Edit</Text>
            </Pressable>
          </View>

          <View style={{ backgroundColor: colorPalette.accentSoft }} className="mt-6 overflow-hidden rounded-[28px] px-5 py-6">
            <View className="flex-row items-center">
              <Avatar uri={user?.avatarUri} initial={initial} accent={accentFill} size={68} />
              <View className="ml-4 flex-1">
                <Text className="text-xl font-bold text-zinc-900">{user?.name || 'My account'}</Text>
                <Text numberOfLines={1} className="mt-1 text-sm text-zinc-600">
                  {user?.email || 'Signed in securely'}
                </Text>
              </View>
            </View>
            <View className="mt-5 flex-row flex-wrap border-t border-black/10 pt-4">
              <ProfileValue label="Account ID" value={user?.id ?? '—'} />
              <ProfileValue label="Gender" value={user?.gender || 'Not set'} />
              <ProfileValue label="Currency" value={`${currency} · ${getCurrencyInfo(currency).symbol}`} />
            </View>
          </View>
        </View>

        <View className="mt-7 px-5">
          <Text className="mb-2 text-xs font-semibold uppercase tracking-[1.4px] text-zinc-500 dark:text-zinc-400">
            Account
          </Text>
          <View className="overflow-hidden rounded-2xl bg-white dark:bg-[#1B1B1D]">
            <ProfileRow
              icon="settings-outline"
              label="Settings"
              detail="Themes, reminders, and more"
              onPress={() => router.push('/(tabs)/settings')}
              accent={accent}
            />
            <ProfileRow
              icon="grid-outline"
              label="Category settings"
              detail="Manage your income and expense categories"
              onPress={() => router.push('/category-settings')}
              accent={accent}
            />
          </View>
        </View>

        <View className="mt-7 px-5">
          <Pressable
            onPress={confirmSignOut}
            className="items-center rounded-2xl border border-rose-200 bg-rose-50 py-4 dark:border-rose-900/70 dark:bg-rose-950/30">
            <Text className="font-bold text-rose-600 dark:text-rose-300">Log out</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={editorOpen} transparent animationType="slide" onRequestClose={() => setEditorOpen(false)}>
        <Pressable onPress={() => setEditorOpen(false)} className="flex-1 justify-end bg-black/65">
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={{ paddingBottom: Math.max(insets.bottom, 18) }}
            className="max-h-[92%] rounded-t-[30px] border-t border-zinc-200 bg-white px-5 pt-3 dark:border-zinc-800 dark:bg-[#1B1B1D]">
            <View className="mb-4 h-1 w-10 self-center rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View className="flex-row items-center justify-between pb-4">
                <Text className="text-xl font-bold text-zinc-900 dark:text-white">Edit profile</Text>
                <Pressable onPress={() => setEditorOpen(false)} accessibilityLabel="Close profile editor">
                  <Ionicons name="close-circle" size={27} color="#A1A1AA" />
                </Pressable>
              </View>

              <View className="items-center">
                <Avatar uri={draftAvatarUri} initial={initial} accent={accentFill} size={88} />
                <Text className="mt-3 text-sm font-semibold text-zinc-800 dark:text-zinc-100">Profile photo</Text>
                <View className="mt-3 w-full flex-row gap-3">
                  <PhotoAction
                    icon="images-outline"
                    label={pickingPhoto ? 'Opening…' : 'Choose from album'}
                    disabled={pickingPhoto}
                    onPress={() => void choosePhoto('album')}
                    accent={accent}
                  />
                  <PhotoAction
                    icon="camera-outline"
                    label="Take a photo"
                    disabled={pickingPhoto}
                    onPress={() => void choosePhoto('camera')}
                    accent={accent}
                  />
                </View>
              </View>

              <FieldLabel>Account ID</FieldLabel>
              <View className="mt-2 rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-3.5 dark:border-zinc-700 dark:bg-zinc-900">
                <Text selectable className="text-sm text-zinc-600 dark:text-zinc-300">{user?.id ?? '—'}</Text>
              </View>
              <Text className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">Your account ID can’t be changed.</Text>

              <FieldLabel className="mt-5">Nickname</FieldLabel>
              <TextInput
                value={nickname}
                onChangeText={setNickname}
                placeholder="Enter your nickname"
                placeholderTextColor="#A1A1AA"
                maxLength={40}
                returnKeyType="done"
                className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 text-base text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />

              <FieldLabel className="mt-5">Gender</FieldLabel>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {GENDER_OPTIONS.map((option) => {
                  const selected = gender === option;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setGender(option)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={selected ? { borderColor: accent, backgroundColor: `${accent}18` } : undefined}
                      className={`rounded-full border px-3.5 py-2.5 ${
                        selected
                          ? ''
                          : 'border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900'
                      }`}>
                      <Text
                        style={selected ? { color: accent } : undefined}
                        className={`text-sm ${selected ? 'font-bold' : 'font-medium text-zinc-600 dark:text-zinc-300'}`}>
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                disabled={saving || pickingPhoto}
                onPress={() => void saveProfile()}
                style={{ backgroundColor: accent }}
                className="mt-7 mb-3 items-center rounded-2xl py-4 disabled:opacity-50">
                <Text className="font-bold text-white">{saving ? 'Saving…' : 'Save changes'}</Text>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function Avatar({ uri, initial, accent, size }: { uri?: string | null; initial: string; accent: string; size: number }) {
  return (
    <View
      style={{ width: size, height: size, backgroundColor: accent }}
      className="overflow-hidden items-center justify-center rounded-full shadow-sm">
      {uri ? (
        <Image source={{ uri }} resizeMode="cover" style={{ width: size, height: size }} />
      ) : (
        <Text style={{ fontSize: Math.round(size * 0.38) }} className="font-bold text-white">{initial}</Text>
      )}
    </View>
  );
}

function ProfileValue({ label, value }: { label: string; value: string }) {
  return (
    <View className="mb-3 w-1/2 pr-2">
      <Text className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">{label}</Text>
      <Text numberOfLines={1} selectable className="mt-1 text-sm font-bold text-zinc-900">{value}</Text>
    </View>
  );
}

function FieldLabel({ children, className = '' }: { children: string; className?: string }) {
  return (
    <Text className={`text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 ${className}`}>
      {children}
    </Text>
  );
}

function PhotoAction({
  icon,
  label,
  disabled,
  onPress,
  accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  disabled: boolean;
  onPress: () => void;
  accent: string;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={{ borderColor: `${accent}55` }}
      className="flex-1 items-center justify-center gap-1.5 rounded-2xl border bg-zinc-50 px-2 py-3.5 active:opacity-70 dark:bg-zinc-900">
      <Ionicons name={icon} size={21} color={accent} />
      <Text style={{ color: accent }} className="text-center text-xs font-semibold">{label}</Text>
    </Pressable>
  );
}

function ProfileRow({
  icon,
  label,
  detail,
  onPress,
  accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  detail: string;
  onPress: () => void;
  accent: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center border-b border-zinc-100 px-4 py-4 last:border-b-0 active:bg-zinc-50 dark:border-zinc-800 dark:active:bg-zinc-900">
      <View style={{ backgroundColor: `${accent}1A` }} className="h-11 w-11 items-center justify-center rounded-xl">
        <Ionicons name={icon} size={22} color={accent} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-base font-semibold text-zinc-900 dark:text-white">{label}</Text>
        <Text className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{detail}</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color="#A1A1AA" />
    </Pressable>
  );
}
