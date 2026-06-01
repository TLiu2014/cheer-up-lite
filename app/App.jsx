// Cheer Up Lite - React Native App with Local Storage Only
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

// ============================================
// STORAGE KEYS
// ============================================
const STORAGE_KEYS = {
  MOMENTS: 'cheerup_lite_moments',
  THEME: 'cheerup_lite_theme',
  CHOICE_STYLE: 'cheerup_lite_choice_style',
  CHOICE_MODE: 'cheerup_lite_choice_mode',
  USERNAME: 'cheerup_lite_username',
};

// ============================================
// ICON OPTIONS
// ============================================
const ICON_OPTIONS = [
  'happy', 'heart', 'star', 'thumbs-up', 'thumbs-down', 'fitness', 'cafe', 
  'book', 'musical-notes', 'sunny', 'moon', 'flame', 'leaf',
  'water', 'pizza', 'beer', 'game-controller', 'airplane', 'car'
];

// ============================================
// LOCAL STORAGE HELPER
// ============================================
// const { Directory, File } = FileSystem;
const LocalStorage = {
  async saveMoments(moments) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.MOMENTS, JSON.stringify(moments));
    } catch (error) {
      console.error('Failed to save moments:', error);
    }
  },

  async loadMoments() {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.MOMENTS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load moments:', error);
      return [];
    }
  },

  async saveImage(uri) {
    try {
      const filename = `moment_${Date.now()}.jpg`;
      const directory = `${FileSystem.documentDirectory}cheerup_images/`;
      
      // Create directory if it doesn't exist
      const dirInfo = await FileSystem.getInfoAsync(directory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
      }

      const newPath = directory + filename;
      await FileSystem.copyAsync({
        from: uri,
        to: newPath
      });

      return newPath;
    } catch (error) {
      console.error('Failed to save image:', error);
      return null;
    }
  },

  async exportData(moments, userName) {
    try {
      const exportData = {
        app: 'Cheer Up Lite',
        version: '1.0',
        exportDate: new Date().toISOString(),
        userName: userName || 'Guest',
        moments: moments.filter(m => !m.is_welcome && !m.is_sample)
      };

      const filename = `cheerup_export_${Date.now()}.json`;
      const fileUri = `${FileSystem.documentDirectory}${filename}`;
      
      await FileSystem.writeAsStringAsync(
        fileUri,
        JSON.stringify(exportData, null, 2)
      );

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Cheer Up Data',
          UTI: 'public.json'
        });
      } else {
        Alert.alert('Success', `Data exported to: ${filename}`);
      }

      return true;
    } catch (error) {
      console.error('Failed to export data:', error);
      Alert.alert('Error', 'Failed to export data');
      return false;
    }
  }
};

// ============================================
// SAMPLE DATA
// ============================================
const welcomeItem = {
  id: 'welcome',
  title: '👋 Welcome to Cheer Up Lite!',
  description: 'Track your daily moments locally on your device. Your data stays private and secure!',
  image_url: 'https://images.unsplash.com/photo-1492681290082-e932832941e6?w=400',
  question: 'How are you feeling about starting?',
  options: [
    { id: 'w1', text: 'Excited', selected: false, icon: 'happy' },
    { id: 'w2', text: 'Curious', selected: false, icon: 'book' },
    { id: 'w3', text: 'Ready', selected: false, icon: 'fitness' }
  ],
  created_at: new Date().toISOString(),
  is_welcome: true
};

const sampleItems = [
  {
    id: 'sample-1',
    title: 'Morning Routine',
    description: 'Started my day with meditation and a healthy breakfast',
    image_url: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=400',
    question: 'How did you feel?',
    options: [
      { id: 's1-1', text: 'Energized', selected: true, icon: 'happy' },
      { id: 's1-2', text: 'Peaceful', selected: true, icon: 'heart' },
      { id: 's1-3', text: 'Motivated', selected: false, icon: 'fitness' }
    ],
    created_at: new Date(Date.now() - 3600000).toISOString(),
    is_sample: true
  },
  {
    id: 'sample-2',
    title: 'Afternoon Coffee',
    description: 'Had a great catch-up with an old friend',
    image_url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400',
    question: 'What made it special?',
    options: [
      { id: 's2-1', text: 'Great conversation', selected: true, icon: 'cafe' },
      { id: 's2-2', text: 'Relaxing', selected: true, icon: 'musical-notes' },
      { id: 's2-3', text: 'Inspiring', selected: false, icon: 'book' }
    ],
    created_at: new Date(Date.now() - 7200000).toISOString(),
    is_sample: true
  }
];

// ============================================
// THEMES
// ============================================
const themes = {
  cheerful: {
    name: 'Cheerful Orange',
    colors: ['#FEF3C7', '#FED7AA', '#FBCFE8'],
    primary: ['#F97316', '#EC4899'],
    gradient: ['#FEF3C7', '#FED7AA'],
    accent: '#F97316',
    text: '#1F2937',
    textSecondary: '#6B7280',
    card: '#FFFFFF',
    border: '#FED7AA',
    ctaGradient: ['#FFD9B8', '#FFB86B'],
  },
  purple: {
    name: 'Light Purple',
    colors: ['#FAF5FF', '#F3E8FF', '#FCE7F3'],
    primary: ['#A855F7', '#EC4899'],
    accent: '#A855F7',
    text: '#1F2937',
    textSecondary: '#6B7280',
    card: '#FFFFFF',
    border: '#E9D5FF',
    ctaGradient: ['#EAD7FF', '#D6B8FF'],
  },
  dark: {
    name: 'Dark Blue',
    colors: ['#0F172A', '#1E3A8A', '#0F172A'],
    primary: ['#3B82F6', '#06B6D4'],
    accent: '#3B82F6',
    text: '#F3F4F6',
    textSecondary: '#D1D5DB',
    card: '#1E293B',
    border: '#334155',
    isDark: true,
    ctaGradient: ['#274594', '#3B82F6'],
  },
};

// ============================================
// MAIN APP COMPONENT
// ============================================
export default function App() {
  const [currentView, setCurrentView] = useState('feed');
  const [viewHistory, setViewHistory] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [currentTheme, setCurrentTheme] = useState('cheerful');
  const [choiceStyle, setChoiceStyle] = useState('pill');
  const [choiceMode, setChoiceMode] = useState('multi');
  const [userName, setUserName] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);
  const [tempName, setTempName] = useState('');
  
  // Upload states
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImage, setNewImage] = useState(null);
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptions, setNewOptions] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [momentDate, setMomentDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingMomentId, setEditingMomentId] = useState(null);


  const theme = themes[currentTheme];

  // Load saved data on mount
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission required', 'We need access to your photos to save moments.');
        }
      }
    })();
    loadAllData();
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (currentView === 'feed') {
        Alert.alert(
          'Exit App',
          'Are you sure you want to quit?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Exit', onPress: () => BackHandler.exitApp() },
          ]
        );
        return true; // prevent default behavior
      }

      // If there is history, pop it
      if (viewHistory.length > 0) {
        const prev = viewHistory[viewHistory.length - 1];
        setViewHistory(viewHistory.slice(0, -1));
        setCurrentView(prev);
        return true;
      }

      // Default fallback → treat as exit
      return false;
    };

    // BackHandler.addEventListener('hardwareBackPress', onBackPress);
    // return () => BackHandler.removeEventListener('hardwareBackPress', onBackPress);
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();

  }, [currentView, viewHistory]);

  const loadAllData = async () => {
    try {
      setLoading(true);
      
      // Load settings
      const savedTheme = await AsyncStorage.getItem(STORAGE_KEYS.THEME);
      const savedStyle = await AsyncStorage.getItem(STORAGE_KEYS.CHOICE_STYLE);
      const savedMode = await AsyncStorage.getItem(STORAGE_KEYS.CHOICE_MODE);
      const savedName = await AsyncStorage.getItem(STORAGE_KEYS.USERNAME);
      
      if (savedTheme) setCurrentTheme(savedTheme);
      if (savedStyle) setChoiceStyle(savedStyle);
      if (savedMode) setChoiceMode(savedMode);
      if (savedName) setUserName(savedName);

      // Load moments
      const moments = await LocalStorage.loadMoments();
      if (moments.length === 0) {
        setItems([welcomeItem, ...sampleItems]);
      } else {
        setItems(moments);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      setItems([welcomeItem, ...sampleItems]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        // aspect: [16, 9],
        quality: 0.8,
      });

      // Safely check for valid result
      if (!result.canceled && result.assets?.length > 0) {
        setNewImage(result.assets[0].uri);
      } else {
        console.log('Image picker canceled or returned empty result');
      }
    } catch (error) {
      console.error('Error picking image:', error);
    }
  };

  const addNewOption = () => {
    const newId = `opt_${Date.now()}`;
    setNewOptions([...newOptions, { id: newId, text: '', selected: false, icon: 'happy' }]);
  };

  const updateOptionText = (id, text) => {
    setNewOptions(newOptions.map(opt => 
      opt.id === id ? { ...opt, text } : opt
    ));
  };

  const updateOptionIcon = (id, icon) => {
    setNewOptions(newOptions.map(opt => 
      opt.id === id ? { ...opt, icon } : opt
    ));
  };

  const removeOption = (id) => {
    setNewOptions(newOptions.filter(opt => opt.id !== id));
  };

  const startEditMoment = (moment) => {
    setIsEditMode(true);
    setEditingMomentId(moment.id);
    setNewTitle(moment.title);
    setNewDescription(moment.description || '');
    setNewImage(moment.image_url);
    setNewQuestion(moment.question || 'How did you feel?');
    setNewOptions(moment.options || []);
    setMomentDate(new Date(moment.created_at));
    setViewHistory(prev => [...prev, currentView]);
    setCurrentView('upload');
  };

  const handleSubmit = async () => {
    if (!newTitle.trim()) {
      Alert.alert('Error', 'Please add a title');
      return;
    }

    setIsUploading(true);

    try {
      let imageUrl = newImage;
      // Only save new image if it's different from existing (starts with file:// or content://)
      if (newImage && (newImage.startsWith('file://') || newImage.startsWith('content://'))) {
        const existingMoment = items.find(i => i.id === editingMomentId);
        if (!existingMoment || existingMoment.image_url !== newImage) {
          imageUrl = await LocalStorage.saveImage(newImage);
        }
      }
      
      if (isEditMode && editingMomentId) {
        // Update existing moment
        const updatedItems = items.map(item => {
          if (item.id === editingMomentId) {
            return {
              ...item,
              title: newTitle,
              description: newDescription,
              image_url: imageUrl,
              question: newQuestion || 'How did you feel?',
              options: newOptions.filter(o => o.text.trim() !== ''),
              created_at: momentDate.toISOString()
            };
          }
          return item;
        });
        const realItems = updatedItems.filter(i => !i.is_welcome && !i.is_sample);
        await LocalStorage.saveMoments(realItems);
        setItems(updatedItems);
      } else {
        // Create new moment
        const newMoment = {
          id: `moment_${Date.now()}`,
          title: newTitle,
          description: newDescription,
          image_url: imageUrl,
          question: newQuestion || 'How did you feel?',
          options: newOptions.filter(o => o.text.trim() !== ''),
          created_at: momentDate.toISOString()
        };
        const updatedItems = [newMoment, ...items.filter(i => !i.is_welcome && !i.is_sample)];
        await LocalStorage.saveMoments(updatedItems);
        setItems(updatedItems);
      }
      
      // Reset form
      setNewTitle('');
      setNewDescription('');
      setNewImage(null);
      setNewQuestion('');
      setNewOptions([]);
      setMomentDate(new Date());
      setIsEditMode(false);
      setEditingMomentId(null);
      setCurrentView('feed');
    } catch (error) {
      console.error('Failed to create moment:', error);
      Alert.alert('Error', 'Failed to save moment. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const toggleOption = async (itemId, optionId) => {
    const updatedItems = items.map(item => {
      if (item.id === itemId) {
        let updatedOptions;
        if (choiceMode === 'single') {
          updatedOptions = item.options.map(opt => ({
            ...opt,
            selected: opt.id === optionId
          }));
        } else {
          updatedOptions = item.options.map(opt =>
            opt.id === optionId ? { ...opt, selected: !opt.selected } : opt
          );
        }
        return { ...item, options: updatedOptions };
      }
      return item;
    });
    
    setItems(updatedItems);
    
    // Save to storage (excluding sample items)
    const realItems = updatedItems.filter(i => !i.is_welcome && !i.is_sample);
    await LocalStorage.saveMoments(realItems);
  };

  const deleteItem = (itemId) => {
    Alert.alert(
      'Delete Moment',
      'Are you sure you want to delete this moment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setItems((prevItems) => {
                const updatedItems = prevItems.filter(item => item.id !== itemId);
                const realItems = updatedItems.filter(i => !i.is_welcome && !i.is_sample);

                // Save real items
                LocalStorage.saveMoments(realItems).catch(err => console.error(err));

                // If no real items, add welcome/sample
                return realItems.length === 0 ? [welcomeItem, ...sampleItems] : updatedItems;
              });
            } catch (error) {
              console.error('Failed to delete moment:', error);
              Alert.alert('Error', 'Failed to delete moment. Please try again.');
            }
          }
        }
      ]
    );
  };

  const saveTheme = async (newTheme) => {
    setCurrentTheme(newTheme);
    await AsyncStorage.setItem(STORAGE_KEYS.THEME, newTheme);
  };

  const saveChoiceStyle = async (style) => {
    setChoiceStyle(style);
    await AsyncStorage.setItem(STORAGE_KEYS.CHOICE_STYLE, style);
  };

  const saveChoiceMode = async (mode) => {
    setChoiceMode(mode);
    await AsyncStorage.setItem(STORAGE_KEYS.CHOICE_MODE, mode);
  };

  const saveUserName = async (name) => {
    const n = name?.trim();
    if (!n) return;
    setUserName(n);
    await AsyncStorage.setItem(STORAGE_KEYS.USERNAME, n);
    setShowNameInput(false);
    setTempName('');
  };

  const handleExport = async () => {
    const realMoments = items.filter(i => !i.is_welcome && !i.is_sample);
    if (realMoments.length === 0) {
      Alert.alert('No Data', 'You don\'t have any moments to export yet.');
      return;
    }

    Alert.alert(
      'Export Data',
      `Export ${realMoments.length} moment(s) to a JSON file?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export',
          onPress: async () => {
            await LocalStorage.exportData(items, userName);
          }
        }
      ]
    );
  };

  const totalMoments = items.filter(item => !item.is_welcome && !item.is_sample).length;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayMoments = items.filter(item => {
    if (item.is_welcome || item.is_sample) return false;
    const itemDate = new Date(item.created_at);
    itemDate.setHours(0, 0, 0, 0);
    return itemDate.getTime() === today.getTime();
  }).length;

  const renderOption = (item, option) => {
    const iconName = option.icon || 'happy';
    
    if (choiceStyle === 'pill') {
      return (
        <TouchableOpacity
          key={option.id}
          style={[
            styles.pillOption,
            { 
              backgroundColor: option.selected ? theme.accent : (theme.isDark ? '#334155' : '#F3F4F6'),
              borderColor: theme.border 
            }
          ]}
          onPress={() => toggleOption(item.id, option.id)}
        >
          <Ionicons 
            name={iconName} 
            size={16} 
            color={option.selected ? '#FFFFFF' : theme.textSecondary} 
          />
          <Text style={[
            styles.optionText,
            { color: option.selected ? '#FFFFFF' : theme.text }
          ]}>
            {option.text}
          </Text>
          {option.selected && (
            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      );
    } else if (choiceStyle === 'checkbox') {
      return (
        <TouchableOpacity
          key={option.id}
          style={[styles.checkboxOption, { backgroundColor: theme.card }]}
          onPress={() => toggleOption(item.id, option.id)}
        >
          <Ionicons
            name={option.selected ? 
              (choiceMode === 'single' ? 'radio-button-on' : 'checkbox') : 
              (choiceMode === 'single' ? 'radio-button-off' : 'square-outline')
            }
            size={20}
            color={theme.accent}
          />
          <Ionicons name={iconName} size={18} color={theme.textSecondary} />
          <Text style={[styles.checkboxText, { color: theme.text }]}>
            {option.text}
          </Text>
        </TouchableOpacity>
      );
    } else {
      return (
        <TouchableOpacity
          key={option.id}
          style={[
            styles.buttonOption,
            { 
              backgroundColor: option.selected ? theme.accent : (theme.isDark ? '#334155' : '#F3F4F6')
            }
          ]}
          onPress={() => toggleOption(item.id, option.id)}
        >
          <Ionicons 
            name={iconName} 
            size={20} 
            color={option.selected ? '#FFFFFF' : theme.textSecondary} 
          />
          <Text style={[
            styles.buttonOptionText,
            { color: option.selected ? '#FFFFFF' : theme.text }
          ]}>
            {option.text}
          </Text>
        </TouchableOpacity>
      );
    }
  };

  const renderMoment = ({ item }) => (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {item.image_url && (
        <Image source={{ uri: item.image_url }} style={styles.cardImage} />
      )}
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
          {!item.is_welcome && !item.is_sample && (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity onPress={() => startEditMoment(item)}>
                <Ionicons name="pencil" size={20} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteItem(item.id)}>
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
        </View>
        
        <>
          {item.description && (
            <Text style={[styles.cardDescription, { color: theme.textSecondary }]}>
              {item.description}
            </Text>
          )}
        </>

        <View style={styles.questionContainer}>
          <Text style={[styles.questionText, { color: theme.text }]}>
            {item.question}
          </Text>
          <View style={styles.optionsContainer}>
            {item.options.map(option => renderOption(item, option))}
          </View>
        </View>

        <Text style={[styles.timestamp, { color: theme.textSecondary }]}>
          {new Date(item.created_at).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
          })}
        </Text>
      </View>
    </View>
  );

  // Feed View
  if (currentView === 'feed') {
    return (
      <LinearGradient colors={theme.colors} style={styles.container}>
        <StatusBar 
          barStyle={theme.isDark ? 'light-content' : 'dark-content'} 
          backgroundColor={theme.colors[0]}
        />
        
        <View style={[styles.header, { backgroundColor: theme.card + 'CC', borderBottomColor: theme.border }]}>
          <View style={styles.headerLeft}>
            <LinearGradient colors={theme.primary} style={styles.logo}>
              <Ionicons name="happy" size={24} color="#FFFFFF" />
            </LinearGradient>
            <Text style={[styles.headerTitle, { color: theme.accent }]}>Cheer Up Lite</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={[styles.headerButton, { backgroundColor: theme.accent }]}
              onPress={() => {
                setViewHistory(prev => [...prev, currentView]);
                setCurrentView('upload');
              }}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.headerButton, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => {
                setViewHistory(prev => [...prev, currentView]);
                setCurrentView('settings');
              }}
            >
              <Ionicons name="settings-outline" size={20} color={theme.text} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.headerButton, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => {
                setViewHistory(prev => [...prev, currentView]);
                setCurrentView('profile');
              }}
            >
              <Ionicons name="person-outline" size={20} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.stats}>
          <View style={[styles.statCard, { backgroundColor: theme.card }]}>
            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: theme.accent + '20' }]}>
                  <Ionicons name="trending-up" size={20} color={theme.accent} />
                </View>
                <View>
                  <Text style={[styles.statValue, { color: theme.text }]}>{totalMoments}</Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Total</Text>
                </View>
              </View>
              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: '#10B981' + '20' }]}>
                  <Ionicons name="calendar" size={20} color="#10B981" />
                </View>
                <View>
                  <Text style={[styles.statValue, { color: theme.text }]}>{todayMoments}</Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Today</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.accent} />
          </View>
        ) : (
          <FlatList
            data={items}
            renderItem={renderMoment}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl 
                refreshing={refreshing} 
                onRefresh={onRefresh}
                colors={[theme.accent]}
              />
            }
            ListFooterComponent={() => (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}> 
                <View style={styles.cardContent}>
                  <View style={{ alignItems: 'center' }}>
                    <LinearGradient colors={theme.ctaGradient} style={styles.ctaIcon}>
                      <Ionicons name="add" size={20} color="#fff" />
                    </LinearGradient>
                    <Text style={[styles.ctaTitle, { color: theme.text }]}>Add Moment</Text>
                    <Text style={[styles.ctaSubtitle, { color: theme.textSecondary }]}>Share something new</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setViewHistory(prev => [...prev, currentView]);
                        setCurrentView('upload');
                      }}
                      style={[styles.ctaButton, { backgroundColor: theme.accent, marginTop: 12 }]}
                    >
                      <Text style={styles.ctaButtonText}>Add Moment</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          />
        )}
      </LinearGradient>
    );
  }

  // Upload View
  if (currentView === 'upload') {
    return (
      <LinearGradient colors={theme.colors} style={styles.container}>
        <StatusBar 
          barStyle={theme.isDark ? 'light-content' : 'dark-content'} 
          backgroundColor={theme.colors[0]}
        />
        
        <View style={[styles.header, { backgroundColor: theme.card + 'CC', borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={() => {
            setCurrentView('feed');
            setIsEditMode(false);
            setEditingMomentId(null);
          }}>
            <Ionicons name="close" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{isEditMode ? 'Edit Moment' : 'New Moment'}</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={isUploading} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ color: theme.accent, fontWeight: '600', fontSize: 16 }}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.uploadContainer} contentContainerStyle={styles.uploadContent}>
          <TouchableOpacity 
            style={[styles.imagePicker, { borderColor: theme.border, backgroundColor: theme.card }]}
            onPress={pickImage}
          >
            {newImage ? (
              <Image source={{ uri: newImage }} style={styles.uploadImage} />
            ) : (
              <>
                <Ionicons name="image-outline" size={48} color={theme.textSecondary} />
                <Text style={[styles.imagePickerText, { color: theme.textSecondary }]}>
                  Tap to add image
                </Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={[styles.label, { color: theme.text }]}>Title *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
            placeholder="What happened?"
            placeholderTextColor={theme.textSecondary}
            value={newTitle}
            onChangeText={setNewTitle}
          />

          <Text style={[styles.label, { color: theme.text }]}>Description</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
            placeholder="Tell us more..."
            placeholderTextColor={theme.textSecondary}
            value={newDescription}
            onChangeText={setNewDescription}
            multiline
            numberOfLines={4}
          />

          <Text style={[styles.label, { color: theme.text }]}>Question</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
            placeholder="How did you feel?"
            placeholderTextColor={theme.textSecondary}
            value={newQuestion}
            onChangeText={setNewQuestion}
          />
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={[styles.label, { color: theme.text, marginBottom: 0 }]}>
              Options ({newOptions.length})
            </Text>
            <TouchableOpacity 
              onPress={addNewOption}
              style={[styles.addOptionButton, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="add" size={16} color="#fff" />
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600', marginLeft: 4 }}>Add Option</Text>
            </TouchableOpacity>
          </View>
          
          {newOptions.map((option, index) => (
            <View key={option.id} style={[styles.optionInputRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <TextInput
                  style={[styles.optionInput, { color: theme.text }]}
                  placeholder={`Option ${index + 1}`}
                  placeholderTextColor={theme.textSecondary}
                  value={option.text}
                  onChangeText={(text) => updateOptionText(option.id, text)}
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {ICON_OPTIONS.map(iconName => (
                      <TouchableOpacity
                        key={iconName}
                        onPress={() => updateOptionIcon(option.id, iconName)}
                        style={[
                          styles.iconButton,
                          { 
                            backgroundColor: option.icon === iconName ? theme.accent : (theme.isDark ? '#334155' : '#F3F4F6'),
                            borderColor: option.icon === iconName ? theme.accent : theme.border
                          }
                        ]}
                      >
                        <Ionicons 
                          name={iconName} 
                          size={18} 
                          color={option.icon === iconName ? '#fff' : theme.textSecondary} 
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              <TouchableOpacity 
                onPress={() => removeOption(option.id)}
              >
                <Ionicons name="trash-outline" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          ))}

          <Text style={[styles.label, { color: theme.text }]}>Date & Time</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={[styles.dateTimeButton, { backgroundColor: theme.card, borderColor: theme.border, flex: 1 }]}
            >
              <Ionicons name="calendar-outline" size={20} color={theme.accent} />
              <Text style={[styles.dateTimeText, { color: theme.text }]}>
                {momentDate.toLocaleDateString()}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => setShowTimePicker(true)}
              style={[styles.dateTimeButton, { backgroundColor: theme.card, borderColor: theme.border, flex: 1 }]}
            >
              <Ionicons name="time-outline" size={20} color={theme.accent} />
              <Text style={[styles.dateTimeText, { color: theme.text }]}>
                {momentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={momentDate}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  setMomentDate(selectedDate);
                }
              }}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={momentDate}
              mode="time"
              display="default"
              onChange={(event, selectedTime) => {
                setShowTimePicker(false);
                if (selectedTime) {
                  setMomentDate(selectedTime);
                }
              }}
            />
          )}

          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: theme.accent }]}
            onPress={handleSubmit}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Save Moment</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    );
  }

  // Settings View
  if (currentView === 'settings') {
    return (
      <LinearGradient colors={theme.colors} style={styles.container}>
        <StatusBar 
          barStyle={theme.isDark ? 'light-content' : 'dark-content'} 
          backgroundColor={theme.colors[0]}
        />

        <View style={[styles.header, { backgroundColor: theme.card + 'CC', borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={() => setCurrentView('feed')}>
            <Ionicons name="close" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Settings</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8, color: theme.text }}>Color Theme</Text>
            {Object.keys(themes).map(key => (
              <TouchableOpacity
                key={key}
                onPress={() => saveTheme(key)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 12,
                  borderRadius: 12,
                  marginBottom: 8,
                  borderWidth: currentTheme === key ? 2 : 1,
                  borderColor: currentTheme === key ? theme.accent : theme.border,
                  backgroundColor: theme.card,
                }}
              >
                <LinearGradient
                  colors={themes[key].primary}
                  style={{ width: 48, height: 48, borderRadius: 8, marginRight: 12 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontWeight: '600' }}>{themes[key].name}</Text>
                </View>
                {currentTheme === key && (
                  <Ionicons name="checkmark" size={20} color={theme.accent} />
                )}
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8, color: theme.text }}>Choice Display Style</Text>
            {['pill', 'checkbox', 'button'].map(styleKey => (
              <TouchableOpacity
                key={styleKey}
                onPress={() => saveChoiceStyle(styleKey)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 12,
                  borderRadius: 12,
                  marginBottom: 8,
                  borderWidth: choiceStyle === styleKey ? 2 : 1,
                  borderColor: choiceStyle === styleKey ? theme.accent : theme.border,
                  backgroundColor: theme.card,
                }}
              >
                <View style={{ marginRight: 12 }}>
                  {styleKey === 'pill' ? (
                    <View style={[styles.pillOption, { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, borderWidth: 0, backgroundColor: theme.isDark ? '#334155' : '#F3F4F6' }]}> 
                      <Text style={[styles.optionText, { color: theme.text, fontSize: 13 }]}>Pill</Text>
                    </View>
                  ) : styleKey === 'checkbox' ? (
                    <Ionicons name="checkbox" size={20} color={theme.text} />
                  ) : (
                    <View style={[styles.buttonOption, { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 0, backgroundColor: theme.isDark ? '#334155' : '#F3F4F6' }]}> 
                      <Text style={[styles.buttonOptionText, { color: theme.text, fontSize: 13 }]}>Button</Text>
                    </View>
                  )}
                </View>
                <Text style={{ color: theme.text }}>{styleKey === 'pill' ? 'Pill' : styleKey === 'checkbox' ? 'Checkbox' : 'Button'}</Text>
                {choiceStyle === styleKey && <Ionicons name="checkmark" size={18} color={theme.accent} style={{ marginLeft: 'auto' }} />}
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8, color: theme.text }}>Selection Mode</Text>
            {['multi', 'single'].map(modeKey => (
              <TouchableOpacity
                key={modeKey}
                onPress={() => saveChoiceMode(modeKey)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 12,
                  borderRadius: 12,
                  marginBottom: 8,
                  borderWidth: choiceMode === modeKey ? 2 : 1,
                  borderColor: choiceMode === modeKey ? theme.accent : theme.border,
                  backgroundColor: theme.card,
                }}
              >
                <Ionicons name={modeKey === 'multi' ? 'layers' : 'radio-button-on'} size={18} color={theme.text} style={{ marginRight: 12 }} />
                <Text style={{ color: theme.text }}>{modeKey === 'multi' ? 'Multi-select' : 'Single choice'}</Text>
                {choiceMode === modeKey && <Ionicons name="checkmark" size={18} color={theme.accent} style={{ marginLeft: 'auto' }} />}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </LinearGradient>
    );
  }

  // Profile View
  if (currentView === 'profile') {
    return (
      <LinearGradient colors={theme.colors} style={styles.container}>
        <StatusBar 
          barStyle={theme.isDark ? 'light-content' : 'dark-content'} 
          backgroundColor={theme.colors[0]}
        />

        <View style={[styles.header, { backgroundColor: theme.card + 'CC', borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={() => setCurrentView('feed')}>
            <Ionicons name="close" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Profile</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={{ backgroundColor: theme.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: theme.border, marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <LinearGradient colors={theme.primary} style={{ width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name="person" size={32} color="#fff" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.text }}>{userName || 'Guest'}</Text>
                <Text style={{ color: theme.textSecondary, fontSize: 12 }}>Local storage only</Text>
              </View>
            </View>

            {showNameInput ? (
              <View style={{ marginTop: 12 }}>
                <TextInput
                  placeholder="Your name"
                  placeholderTextColor={theme.textSecondary}
                  value={tempName}
                  onChangeText={setTempName}
                  style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                />
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                  <TouchableOpacity onPress={() => { setShowNameInput(false); setTempName(''); }} style={{ padding: 8 }}>
                    <Text style={{ color: theme.textSecondary }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => saveUserName(tempName)} style={{ padding: 8 }}>
                    <Text style={{ color: theme.accent }}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity onPress={() => { setTempName(userName); setShowNameInput(true); }} style={{ marginTop: 12 }}>
                <Text style={{ color: theme.accent }}>{userName ? 'Change name' : 'Set your name'}</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={{ backgroundColor: theme.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: theme.border, marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: theme.text, marginBottom: 12 }}>Statistics</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <LinearGradient colors={theme.ctaGradient} style={[styles.statBoxGradient, { marginRight: 8 }]}> 
                <Text style={[styles.statBoxValue, { color: theme.isDark ? '#fff' : theme.accent }]}>{totalMoments}</Text>
                <Text style={[styles.statBoxLabel, { color: theme.isDark ? '#fff' : theme.accent }]}>Total</Text>
              </LinearGradient>
              <LinearGradient colors={['#D1FAE5', '#A7F3D0']} style={[styles.statBoxGradient, { marginLeft: 8 }]}> 
                <Text style={[styles.statBoxValue, { color: '#16A34A' }]}>{todayMoments}</Text>
                <Text style={[styles.statBoxLabel, { color: '#16A34A' }]}>Today</Text>
              </LinearGradient>
            </View>
          </View>

          <View style={{ backgroundColor: theme.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: theme.border }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: theme.text, marginBottom: 8 }}>Data Management</Text>
            <Text style={{ fontSize: 13, color: theme.textSecondary, marginBottom: 12 }}>
              Your data is stored locally on this device. Export to backup or share.
            </Text>
            
            <TouchableOpacity
              onPress={handleExport}
              style={{
                backgroundColor: theme.accent,
                padding: 14,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Ionicons name="download-outline" size={20} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>Export Data (JSON)</Text>
            </TouchableOpacity>
            
            <View style={{ marginTop: 12, padding: 12, backgroundColor: theme.isDark ? '#1E293B' : '#F3F4F6', borderRadius: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <Ionicons name="information-circle" size={16} color={theme.textSecondary} style={{ marginRight: 8, marginTop: 2 }} />
                <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>
                  Exported file includes all your moments and can be shared via email, messaging, or cloud storage.
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.legalFooter}>
            <Text style={styles.legalTitle}>Cheer Up Lite™</Text>
            <Text style={styles.legalText}>© 2025 RDD Studio. All rights reserved.</Text>
          </View>
        </ScrollView>
      </LinearGradient>
    );
  }

  return null;
}

// ============================================
// STYLES
// ============================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 12 : 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  stats: {
    padding: 16,
  },
  statCard: {
    borderRadius: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
  },
  statBoxGradient: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    alignItems: 'flex-start',
    justifyContent: 'center'
  },
  statBoxValue: {
    fontSize: 22,
    fontWeight: '700'
  },
  statBoxLabel: {
    fontSize: 12
  },
  legalFooter: {
    marginTop: 8,
    paddingVertical: 8,
    alignItems: 'center',
    opacity: 0.6
  },
  legalTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666'
  },
  legalText: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  ctaIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12
  },
  ctaTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4
  },
  ctaSubtitle: {
    fontSize: 13,
    marginBottom: 12
  },
  ctaButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  ctaButtonText: {
    color: '#fff',
    fontWeight: '700'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    gap: 16,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardImage: {
    width: '100%',
    height: 200,
  },
  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  cardDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  questionContainer: {
    marginBottom: 12,
  },
  questionText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  checkboxOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 12,
    width: '100%',
  },
  checkboxText: {
    fontSize: 14,
    flex: 1,
  },
  buttonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
    flex: 1,
    minWidth: '45%',
  },
  buttonOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  timestamp: {
    fontSize: 12,
    marginTop: 8,
  },
  uploadContainer: {
    flex: 1,
  },
  uploadContent: {
    padding: 16,
    gap: 16,
  },
  imagePicker: {
    height: 200,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  imagePickerText: {
    fontSize: 14,
    marginTop: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  addOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  optionInputRow: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  optionInput: {
    fontSize: 16,
    paddingVertical: 4,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  dateTimeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  dateTimeText: {
    fontSize: 16,
    fontWeight: '500',
  },
});