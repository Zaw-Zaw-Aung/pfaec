import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui/app-text';
import { LocalizedTextInput as TextInput } from '@/components/ui/localized-text-input';
import { usePreferences } from '@/context/preferences-context';
import { Alert } from '@/services/app-alert';
import {
  loadStoredCategories,
  saveStoredCategories,
  type CategoryItem,
} from '@/constants/categories';

export type IconGroup = {
  name: string;
  icons: string[];
};

export const ICON_GROUPS: IconGroup[] = [
  {
    name: 'Entertainment',
    icons: [
      'gamepad-variant-outline',
      'ghost-outline',
      'slot-machine-outline',
      'disc',
      'microphone-variant',
      'puzzle-outline',
      'flag-checkered',
      'radio',
      'movie-open-outline',
      'cube-outline',
      'headphones',
      'send-outline',
      'brain',
      'chess-knight',
      'bowling',
      'billiards',
      'ticket-outline',
      'guitar-acoustic',
    ],
  },
  {
    name: 'Food',
    icons: [
      'bread-slice-outline',
      'rice',
      'pot-steam-outline',
      'fish',
      'pizza',
      'egg-outline',
      'cheese',
      'chili-mild',
      'leaf',
      'ice-cream',
      'food-apple-outline',
      'cup-water',
      'cookie-outline',
      'glass-cocktail',
      'noodles',
      'silverware-fork-knife',
      'hamburger',
      'coffee-outline',
      'cake-variant-outline',
      'cupcake',
      'fruit-cherries',
      'carrot',
    ],
  },
  {
    name: 'Shopping',
    icons: [
      'cart-outline',
      'shopping-outline',
      'bag-personal-outline',
      'basket-outline',
      'storefront-outline',
      'barcode-scan',
      'tag-outline',
      'sale',
      'hanger',
      'shoe-heel',
      'sunglasses',
      'watch',
    ],
  },
  {
    name: 'Life',
    icons: [
      'home-outline',
      'sofa-outline',
      'bed-outline',
      'shower',
      'lamp-outline',
      'washing-machine',
      'broom',
      'water-outline',
      'lightning-bolt-outline',
      'fire',
      'flower-outline',
      'paw-outline',
    ],
  },
  {
    name: 'Personal',
    icons: [
      'account-outline',
      'account-heart-outline',
      'baby-face-outline',
      'human-male-female',
      'tshirt-crew-outline',
      'content-cut',
      'lipstick',
      'bottle-tonic-plus-outline',
      'ring',
      'toothbrush-paste',
      'mirror',
      'spa-outline',
    ],
  },
  {
    name: 'Education',
    icons: [
      'school-outline',
      'book-open-page-variant-outline',
      'pencil-outline',
      'ruler',
      'calculator-variant-outline',
      'microscope',
      'atom',
      'lead-pencil',
      'notebook-outline',
      'certificate-outline',
      'library',
      'pen',
    ],
  },
  {
    name: 'Festival',
    icons: [
      'gift-outline',
      'party-popper',
      'balloon',
      'cake',
      'firework',
      'pine-tree',
      'candelabra-fire',
      'halloween',
      'star-four-points-outline',
      'camera-party-mode',
      'heart-outline',
      'cards-heart-outline',
    ],
  },
  {
    name: 'Sports',
    icons: [
      'run',
      'soccer',
      'basketball',
      'tennis',
      'badminton',
      'swim',
      'bike',
      'dumbbell',
      'boxing-glove',
      'karate',
      'trophy-outline',
      'medal-outline',
    ],
  },
  {
    name: 'Office',
    icons: [
      'briefcase-outline',
      'monitor',
      'laptop',
      'keyboard-outline',
      'printer-outline',
      'paperclip',
      'folder-outline',
      'email-outline',
      'fax',
      'calendar-check-outline',
      'clock-outline',
      'phone-classic',
    ],
  },
  {
    name: 'Transportation',
    icons: [
      'bus',
      'car-outline',
      'taxi',
      'train',
      'subway-variant',
      'airplane',
      'ferry',
      'motorbike',
      'gas-station-outline',
      'parking',
      'road-variant',
      'car-wash',
    ],
  },
  {
    name: 'Health',
    icons: [
      'heart-pulse',
      'pill',
      'hospital-box-outline',
      'medical-bag',
      'stethoscope',
      'tooth-outline',
      'eye-outline',
      'bandage',
      'thermometer',
      'weight-kilogram',
      'needle',
      'wheelchair',
    ],
  },
  {
    name: 'Travel',
    icons: [
      'airplane-takeoff',
      'map-marker-outline',
      'compass-outline',
      'camera-outline',
      'bag-suitcase-outline',
      'passport',
      'beach',
      'island',
      'tent',
      'ticket-percent-outline',
      'image-filter-hdr',
      'binoculars',
    ],
  },
  {
    name: 'Finance',
    icons: [
      'cash-multiple',
      'credit-card-outline',
      'bank-outline',
      'wallet-outline',
      'piggy-bank-outline',
      'chart-line',
      'safe',
      'bitcoin',
      'currency-usd',
      'gold',
      'receipt',
      'scale-balance',
    ],
  },
  {
    name: 'Others',
    icons: [
      'dots-horizontal-circle-outline',
      'help-circle-outline',
      'alert-circle-outline',
      'wrench-outline',
      'hammer',
      'shield-outline',
      'lock-outline',
      'bell-outline',
      'magnify',
      'cloud-outline',
      'weather-sunny',
      'weather-night',
    ],
  },
];

const AVAILABLE_COLORS = [
  '#F59E0B', // Amber
  '#10B981', // Green
  '#F43F5E', // Rose
  '#22C55E', // Lime Green
  '#F97316', // Orange
  '#EF4444', // Red
  '#A855F7', // Purple
  '#0EA5E9', // Sky Blue
  '#3B82F6', // Blue
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#14B8A6', // Teal
  '#84CC16', // Lime
  '#64748B', // Slate
];

export default function CategorySettingsScreen() {
  const insets = useSafeAreaInsets();
  const { resolvedTheme, accentFill, triggerFeedback } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');

  const [expenseList, setExpenseList] = useState<CategoryItem[]>([]);
  const [incomeList, setIncomeList] = useState<CategoryItem[]>([]);

  // Add / Edit Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('cart-outline');
  const [formColor, setFormColor] = useState(accentFill);
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('All');

  const loadCategories = useCallback(async () => {
    const data = await loadStoredCategories();
    setExpenseList([...data.expense]);
    setIncomeList([...data.income]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCategories();
    }, [loadCategories]),
  );

  const currentList = activeTab === 'expense' ? expenseList : incomeList;

  async function persistChanges(newExpenses: CategoryItem[], newIncomes: CategoryItem[]) {
    setExpenseList(newExpenses);
    setIncomeList(newIncomes);
    await saveStoredCategories(newExpenses, newIncomes);
  }

  function handleDelete(item: CategoryItem) {
    Alert.alert('Delete Category', `Are you sure you want to delete "${item.label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (activeTab === 'expense') {
            const updated = expenseList.filter((c) => c.id !== item.id);
            await persistChanges(updated, incomeList);
          } else {
            const updated = incomeList.filter((c) => c.id !== item.id);
            await persistChanges(expenseList, updated);
          }
        },
      },
    ]);
  }

  function handleOpenAdd() {
    setEditingItem(null);
    setFormName('');
    setFormIcon(activeTab === 'expense' ? 'cart-outline' : 'cash-multiple');
    setFormColor(accentFill);
    setSelectedGroupFilter('All');
    setModalVisible(true);
  }

  function handleOpenEdit(item: CategoryItem) {
    setEditingItem(item);
    setFormName(item.label);
    setFormIcon(item.icon);
    setFormColor(item.color || accentFill);
    setSelectedGroupFilter('All');
    setModalVisible(true);
  }

  async function handleSaveForm() {
    const trimmed = formName.trim();
    if (!trimmed) {
      Alert.alert('Validation', 'Please enter a category name.');
      return;
    }

    if (editingItem) {
      // Update existing
      if (activeTab === 'expense') {
        const updated = expenseList.map((c) =>
          c.id === editingItem.id ? { ...c, label: trimmed, icon: formIcon, color: formColor } : c,
        );
        await persistChanges(updated, incomeList);
      } else {
        const updated = incomeList.map((c) =>
          c.id === editingItem.id ? { ...c, label: trimmed, icon: formIcon, color: formColor } : c,
        );
        await persistChanges(expenseList, updated);
      }
    } else {
      // Create new
      const newItem: CategoryItem = {
        id: `${trimmed}-${Date.now()}`,
        label: trimmed,
        icon: formIcon,
        color: formColor,
      };
      if (activeTab === 'expense') {
        const settingsIdx = expenseList.findIndex((c) => c.id === 'Settings');
        const updated = [...expenseList];
        if (settingsIdx >= 0) {
          updated.splice(settingsIdx, 0, newItem);
        } else {
          updated.push(newItem);
        }
        await persistChanges(updated, incomeList);
      } else {
        await persistChanges(expenseList, [...incomeList, newItem]);
      }
    }

    triggerFeedback('success');
    setModalVisible(false);
  }

  function moveItem(index: number, direction: 'up' | 'down') {
    const list = [...currentList];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const temp = list[index];
    list[index] = list[targetIndex];
    list[targetIndex] = temp;

    if (activeTab === 'expense') {
      void persistChanges(list, incomeList);
    } else {
      void persistChanges(expenseList, list);
    }
  }

  const displayedIconGroups = useMemo(() => {
    if (selectedGroupFilter === 'All') return ICON_GROUPS;
    return ICON_GROUPS.filter((g) => g.name === selectedGroupFilter);
  }, [selectedGroupFilter]);

  return (
    <View className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header Bar */}
      <View
        style={{ paddingTop: Math.max(insets.top, 10) }}
        className="flex-row items-center justify-between border-b border-zinc-200/60 dark:border-zinc-800/60 bg-[#F2F2F4] dark:bg-[#121212] px-4 pb-3">
        <Pressable
          hitSlop={10}
          onPress={() => {
            triggerFeedback('tap');
            router.back();
          }}
          className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800">
          <Ionicons name="arrow-back" size={24} color={isDark ? '#FFFFFF' : '#18181B'} />
        </Pressable>

        <Text className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">Category settings</Text>

        <Pressable
          hitSlop={10}
          onPress={() => {
            triggerFeedback('tap');
            Alert.alert('Reorder', 'Use the menu handle on the right of any category to shift its order.');
          }}
          className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800">
          <MaterialCommunityIcons name="swap-vertical" size={24} color={isDark ? '#FFFFFF' : '#18181B'} />
        </Pressable>
      </View>

      {/* Segmented Toggle: Expense | Income */}
      <View className="px-4 py-3 bg-[#F2F2F4] dark:bg-[#121212]">
        <View className="flex-row rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-900/90 p-0.5">
          <Pressable
            onPress={() => {
              triggerFeedback('tap');
              setActiveTab('expense');
            }}
            style={activeTab === 'expense' ? { backgroundColor: accentFill } : undefined}
            className="flex-1 items-center justify-center rounded-lg py-2">
            <Text
              className={`text-sm font-semibold ${
                activeTab === 'expense' ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'
              }`}>
              Expense
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerFeedback('tap');
              setActiveTab('income');
            }}
            style={activeTab === 'income' ? { backgroundColor: accentFill } : undefined}
            className="flex-1 items-center justify-center rounded-lg py-2">
            <Text
              className={`text-sm font-semibold ${
                activeTab === 'income' ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'
              }`}>
              Income
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Category List */}
      <FlatList
        data={currentList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 80 }}
        ItemSeparatorComponent={() => <View className="h-px bg-zinc-200/50 dark:bg-zinc-800/40 ml-16" />}
        renderItem={({ item, index }) => (
          <View className="flex-row items-center justify-between px-4 py-3">
            <View
              style={{ backgroundColor: item.color || '#F59E0B' }}
              className="h-10 w-10 items-center justify-center rounded-full shadow-sm">
              <MaterialCommunityIcons
                name={(item.icon as any) || 'tag-outline'}
                size={22}
                color="#FFFFFF"
              />
            </View>

            <Text className="ml-3.5 flex-1 text-base font-medium text-zinc-900 dark:text-white">
              {item.label}
            </Text>

            <View className="flex-row items-center gap-4">
              <Pressable
                hitSlop={8}
                onPress={() => {
                  triggerFeedback('tap');
                  handleDelete(item);
                }}
                className="p-1 active:opacity-60">
                <MaterialCommunityIcons
                  name="trash-can-outline"
                  size={20}
                  color={isDark ? '#A1A1AA' : '#71717A'}
                />
              </Pressable>

              <Pressable
                hitSlop={8}
                onPress={() => {
                  triggerFeedback('tap');
                  handleOpenEdit(item);
                }}
                className="p-1 active:opacity-60">
                <MaterialCommunityIcons
                  name="pencil"
                  size={20}
                  color={isDark ? '#A1A1AA' : '#71717A'}
                />
              </Pressable>

              <Pressable
                hitSlop={8}
                onPress={() => {
                  triggerFeedback('tap');
                  Alert.alert('Reorder', `Shift "${item.label}" order`, [
                    { text: 'Move Up', onPress: () => moveItem(index, 'up') },
                    { text: 'Move Down', onPress: () => moveItem(index, 'down') },
                    { text: 'Cancel', style: 'cancel' },
                  ]);
                }}
                className="p-1 active:opacity-60">
                <MaterialCommunityIcons
                  name="menu"
                  size={22}
                  color={isDark ? '#A1A1AA' : '#71717A'}
                />
              </Pressable>
            </View>
          </View>
        )}
      />

      {/* Big Rounded Bottom Button: + Add category */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="absolute bottom-0 left-0 right-0 bg-transparent px-5">
        <Pressable
          onPress={() => {
            triggerFeedback('tap');
            handleOpenAdd();
          }}
          style={{ backgroundColor: accentFill }}
          className="h-14 w-full flex-row items-center justify-center rounded-2xl shadow-lg shadow-black/50 active:opacity-80">
          <Ionicons name="add" size={24} color="#FFFFFF" />
          <Text className="ml-1 text-base font-bold text-white">Add category</Text>
        </Pressable>
      </View>

      {/* Edit / Add Category Sheet Modal with 14 Categorized Sections matching Images */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}>
        <Pressable
          onPress={() => setModalVisible(false)}
          className="flex-1 justify-end bg-black/65">
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              maxHeight: '92%',
              paddingBottom: Math.max(insets.bottom, 16),
            }}
            className="flex-1 rounded-t-3xl border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] shadow-2xl">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
              <Text className="text-lg font-bold text-zinc-900 dark:text-white">
                {editingItem ? 'Edit category' : 'New category'}
              </Text>
              <Pressable
                hitSlop={10}
                onPress={() => {
                  triggerFeedback('tap');
                  setModalVisible(false);
                }}>
                <Ionicons name="close" size={24} color={isDark ? '#A1A1AA' : '#71717A'} />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1 px-5"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              {/* Category Name Input */}
              <View className="mt-4">
                <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Category Name</Text>
                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="Category Name"
                  placeholderTextColor={isDark ? '#71717A' : '#A1A1AA'}
                  className="mt-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 px-3.5 py-3 text-base text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800"
                />
              </View>

              {/* Choose Badge Color */}
              <View className="mt-4">
                <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2.5">
                  Choose Badge Color
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-2.5">
                    {AVAILABLE_COLORS.map((color) => {
                      const isSelected = formColor === color;
                      return (
                        <Pressable
                          key={color}
                          onPress={() => {
                            triggerFeedback('tap');
                            setFormColor(color);
                          }}
                          style={{ backgroundColor: color }}
                          className={`h-9 w-9 items-center justify-center rounded-full ${
                            isSelected ? 'border-2 border-white' : ''
                          }`}>
                          {isSelected ? (
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>

              {/* Filter Chips for the 14 groups */}
              <View className="mt-5">
                <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                  Icon Categories
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-2">
                    {['All', ...ICON_GROUPS.map((g) => g.name)].map((groupName) => {
                      const isActive = selectedGroupFilter === groupName;
                      return (
                        <Pressable
                          key={groupName}
                          onPress={() => {
                            triggerFeedback('tap');
                            setSelectedGroupFilter(groupName);
                          }}
                          style={isActive ? { backgroundColor: accentFill } : undefined}
                          className={`rounded-full px-3.5 py-1.5 ${
                            isActive
                              ? ''
                              : 'bg-zinc-200/80 dark:bg-zinc-800/80 border border-zinc-300/60 dark:border-zinc-700/60'
                          }`}>
                          <Text
                            className={`text-xs font-semibold ${
                              isActive ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'
                            }`}>
                            {groupName}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>

              {/* Categorized Icon Grids matching Image 2 */}
              <View className="mt-4 pb-10">
                {displayedIconGroups.map((group) => (
                  <View key={group.name} className="mt-4">
                    {/* Section Title matching Image 2 */}
                    <Text className="text-base font-bold text-zinc-900 dark:text-white text-center py-2.5">
                      {group.name}
                    </Text>

                    {/* 6-column Grid of Circular Icons matching Image 2 */}
                    <View className="flex-row flex-wrap justify-start">
                      {group.icons.map((icon) => {
                        const isSelected = formIcon === icon;
                        return (
                          <Pressable
                            key={icon}
                            onPress={() => {
                              triggerFeedback('tap');
                              setFormIcon(icon);
                            }}
                            className="w-1/6 items-center justify-center my-2">
                            <View
                              style={isSelected ? { backgroundColor: accentFill } : undefined}
                              className={`h-12 w-12 items-center justify-center rounded-full ${
                                isSelected
                                  ? ''
                                  : 'bg-zinc-200/80 dark:bg-zinc-800/80 border border-zinc-300/60 dark:border-zinc-700/60'
                              }`}>
                              <MaterialCommunityIcons
                                name={icon as any}
                                size={24}
                                color={isSelected ? '#FFFFFF' : isDark ? '#FFFFFF' : '#18181B'}
                              />
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>

            {/* Bottom Save Button matching Image 1 */}
            <View className="border-t border-zinc-200 dark:border-zinc-800 px-5 pt-3">
              <Pressable
                onPress={() => {
                  triggerFeedback('tap');
                  void handleSaveForm();
                }}
                style={{ backgroundColor: accentFill }}
                className="h-13 w-full flex-row items-center justify-center rounded-2xl py-3.5 active:opacity-80 shadow-lg shadow-black/50">
                <Ionicons name="checkmark" size={22} color="#FFFFFF" />
                <Text className="ml-1.5 text-base font-bold text-black">
                  {editingItem ? 'Save Changes' : 'Create Category'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
