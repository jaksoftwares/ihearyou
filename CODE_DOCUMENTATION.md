# IHearYou App - Code Documentation

This document provides a detailed explanation of the `index.tsx` file, which contains the main application logic.

## Table of Contents

1. [Overview](#overview)
2. [Imports](#imports)
3. [Type Definitions](#type-definitions)
4. [Constants](#constants)
5. [Main Component](#main-component)
   - [State Variables](#state-variables)
   - [Effects](#effects)
   - [Helper Functions](#helper-functions)
   - [Event Handlers](#event-handlers)
   - [Render Functions](#render-functions)
6. [Styles](#styles)

---

## Overview

The IHearYou app is a voice-controlled application that changes the screen color based on spoken color commands. It uses:
- **Web Speech API** for voice recognition on web browsers
- **Expo Speech** for text-to-speech feedback
- **Expo AV** for audio recording on mobile devices
- **React Native** for cross-platform UI

---

## Imports

```typescript
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform, Dimensions, ScrollView } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, Volume2, RefreshCw } from 'lucide-react-native';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
```

### Explanation:

| Import | Purpose |
|--------|---------|
| `View, Text, TouchableOpacity` | Core React Native UI components |
| `StyleSheet` | CSS-like styling for React Native |
| `Animated` | Smooth animations for the microphone button |
| `Platform` | Detecting web vs native platform |
| `ScrollView` | Handling content overflow |
| `useEffect, useState, useRef` | React hooks for state and side effects |
| `Mic, MicOff, Volume2, RefreshCw` | Icon components from lucide-react-native |
| `expo-speech` | Text-to-speech functionality |
| `expo-av` | Audio recording and playback |

---

## Type Definitions

```typescript
type ColorCommand = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'pink' | 'black' | 'white' | null;

interface ColorInfo {
  name: string;
  color: string;
  textColor: string;
}
```

### Explanation:

- **ColorCommand**: Union type representing all supported color commands. Includes `null` for the default/reset state.
- **ColorInfo**: Interface defining color metadata including:
  - `name`: Display name of the color
  - `color`: Background color hex code
  - `textColor`: Text color for contrast

---

## Constants

```typescript
const COLORS: Record<Exclude<ColorCommand, null>, ColorInfo> = {
  red: { name: 'red', color: '#F44336', textColor: '#FFFFFF' },
  blue: { name: 'blue', color: '#2196F3', textColor: '#FFFFFF' },
  green: { name: 'green', color: '#4CAF50', textColor: '#FFFFFF' },
  yellow: { name: 'yellow', color: '#FFEB3B', textColor: '#333333' },
  purple: { name: 'purple', color: '#9C27B0', textColor: '#FFFFFF' },
  orange: { name: 'orange', color: '#FF9800', textColor: '#FFFFFF' },
  pink: { name: 'pink', color: '#E91E63', textColor: '#FFFFFF' },
  black: { name: 'black', color: '#1A1A1A', textColor: '#FFFFFF' },
  white: { name: 'white', color: '#FFFFFF', textColor: '#333333' },
};
```

### Color Palette:

| Color | Hex Code | Text Color | Purpose |
|-------|----------|------------|---------|
| Red | #F44336 | White | Danger/Attention |
| Blue | #2196F3 | White | Primary action |
| Green | #4CAF50 | White | Success |
| Yellow | #FFEB3B | Dark (#333) | Warning (needs contrast) |
| Purple | #9C27B0 | White | Secondary |
| Orange | #FF9800 | White | Caution |
| Pink | #E91E63 | White | Accent |
| Black | #1A1A1A | White | Dark mode |
| White | #FFFFFF | Dark (#333) | Default |

---

## Main Component

### State Variables

```typescript
const [isListening, setIsListening] = useState(false);
const [recognizedText, setRecognizedText] = useState('');
const [currentColor, setCurrentColor] = useState<ColorCommand>(null);
const [error, setError] = useState<string | null>(null);
const [isSupported, setIsSupported] = useState(true);
const [isProcessing, setIsProcessing] = useState(false);
const pulseAnim = useRef(new Animated.Value(1)).current;
```

| State | Type | Purpose |
|-------|------|---------|
| `isListening` | boolean | Whether microphone is actively listening |
| `recognizedText` | string | Last recognized voice command text |
| `currentColor` | ColorCommand | Current screen background color |
| `error` | string \| null | Error message to display |
| `isSupported` | boolean | Whether speech recognition is available |
| `isProcessing` | boolean | Whether audio is being processed |
| `pulseAnim` | Animated.Value | Animation value for microphone pulse effect |

---

### Effects

#### Initialization Effect

```typescript
useEffect(() => {
  addLog('App initialized, setting up voice recognition');
  addLog(`Platform: ${Platform.OS}`);
  
  const hasSpeechAPI = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  addLog(`Speech API available: ${hasSpeechAPI}`);
  
  const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';
  addLog(`Is mobile platform: ${isMobile}`);
  
  setIsSupported(true);
  
  if (hasSpeechAPI) {
    addLog('Using Web Speech API');
    setupWebSpeechRecognition();
  }

  return () => {
    addLog('Cleaning up voice recognition');
  };
}, []);
```

**Purpose:**
- Runs once on component mount
- Checks for Web Speech API availability
- Sets up speech recognition if available
- Returns cleanup function for unmount

#### Animation Effect

```typescript
useEffect(() => {
  if (isListening && !isProcessing) {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    ).start();
  } else {
    pulseAnim.setValue(1);
  }
}, [isListening, isProcessing, pulseAnim]);
```

**Purpose:**
- Creates a pulsing animation for the microphone button
- Only animates when actively listening
- Uses native driver for smooth performance

---

### Helper Functions

#### Logging

```typescript
const addLog = (message: string) => {
  console.log(message);
};
```

**Purpose:** Simple logging wrapper for debugging.

#### Color Functions

```typescript
const getBackgroundColor = () => {
  return currentColor ? COLORS[currentColor].color : '#FFFFFF';
};

const getTextColor = () => {
  return currentColor ? COLORS[currentColor].textColor : '#333333';
};

const getSecondaryTextColor = () => {
  return currentColor ? 'rgba(255,255,255,0.8)' : '#666666';
};
```

**Purpose:** 
- Get dynamic colors based on current state
- Ensure text contrast against background colors
- Handle white screen (default) state

---

### Event Handlers

#### handleColorCommand

```typescript
const handleColorCommand = async (color: ColorCommand) => {
  addLog(`Setting screen color to: ${color}`);
  setCurrentColor(color);
  setRecognizedText('');
  setError(null);
  
  const colorName = color ? COLORS[color].name : 'default';
  const message = `Here is the ${colorName} screen`;
  addLog(`Speaking message: "${message}"`);
  
  try {
    await Speech.speak(message, {
      language: 'en-US',
      pitch: 1.0,
      rate: 0.9,
    });
    addLog('Speech synthesis completed successfully');
  } catch (error) {
    addLog(`Speech synthesis failed: ${error}`);
  }
};
```

**Purpose:**
- Updates the current color state
- Clears previous recognition and errors
- Speaks confirmation message using text-to-speech
- Handles speech errors gracefully

**Parameters:**
- `color`: The color command to apply (null resets to default)

#### startListening

```typescript
const startListening = async () => {
  try {
    const hasSpeechAPI = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    
    if (hasSpeechAPI) {
      // Web Speech API path
      addLog('Starting Web Speech recognition');
      const recognition = (window as any).speechRecognition;
      if (recognition) {
        setIsProcessing(true);
        setError(null);
        setRecognizedText('');
        recognition.start();
        addLog('Voice recognition started');
        
        setTimeout(() => {
          if (recognition && recognition.readyState === 0) {
            addLog('Speech recognition did not start within timeout');
            setError('Speech recognition timeout. Please try speaking louder.');
            setIsProcessing(false);
          }
        }, 5000);
      } else {
        setError('Speech recognition not available.');
      }
    } else if (Platform.OS === 'android' || Platform.OS === 'ios') {
      // Native recording path
      setIsListening(true);
      setError(null);
      setRecognizedText('');
      setIsProcessing(true);
      
      try {
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== 'granted') {
          setError('Microphone permission denied. Please allow microphone access.');
          setIsListening(false);
          setIsProcessing(false);
          return;
        }
        
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
        });
        
        const recording = new Audio.Recording();
        await recording.prepareToRecordAsync({...});
        await recording.startAsync();
        
        setTimeout(async () => {
          try {
            await recording.stopAndUnloadAsync();
            setIsListening(false);
            setIsProcessing(false);
            setRecognizedText('(Demo mode - voice recognition requires web browser)');
            setError('Voice recognition in Expo Go requires Chrome browser on Android.');
          } catch (e) {
            setIsListening(false);
            setIsProcessing(false);
          }
        }, 3000);
        
      } catch (e) {
        setIsListening(false);
        setIsProcessing(false);
        setError('Failed to access microphone. Please check permissions.');
      }
    } else {
      setError('Speech recognition is not supported on this device.');
      setIsProcessing(false);
    }
  } catch (e) {
    setError('Failed to start voice recognition. Please try again.');
    setIsProcessing(false);
  }
};
```

**Purpose:**
- Starts voice recognition based on platform capabilities
- Web: Uses Web Speech API
- Mobile: Attempts native recording (demo mode)
- Handles permissions and errors

#### stopListening

```typescript
const stopListening = async () => {
  try {
    addLog('Stopping voice recognition');
    if (Platform.OS === 'web' && (window as any).speechRecognition) {
      (window as any).speechRecognition.stop();
    }
    setIsListening(false);
    setIsProcessing(false);
    addLog('Voice recognition stopped');
  } catch (e) {
    setError('Failed to stop voice recognition.');
    setIsProcessing(false);
  }
};
```

**Purpose:** Stops active voice recognition.

#### resetScreen

```typescript
const resetScreen = () => {
  addLog('Resetting screen to default state');
  setCurrentColor(null);
  setRecognizedText('');
  setError(null);
  addLog('Screen reset completed');
};
```

**Purpose:** Resets the app to its initial state.

---

### Render Functions

#### setupWebSpeechRecognition

```typescript
const setupWebSpeechRecognition = () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    addLog('Web Speech API not available');
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    addLog('Web Speech recognition started');
    setIsListening(true);
    setError(null);
  };

  recognition.onresult = (event: any) => {
    addLog(`Processing speech results, ${event.results.length} results received`);
    
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = 0; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      } else {
        interimTranscript += transcript;
      }
    }

    const text = (finalTranscript || interimTranscript).toLowerCase().trim();
    setRecognizedText(text);

    if (finalTranscript.trim()) {
      const cleanText = finalTranscript.toLowerCase().trim();
      addLog(`Final clean text: "${cleanText}"`);
      
      const colorNames: string[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'black', 'white'];
      let foundColor: ColorCommand = null;
      
      for (const color of colorNames) {
        if (cleanText.includes(color)) {
          foundColor = color as ColorCommand;
          break;
        }
      }
      
      if (foundColor) {
        addLog(`Processing "${foundColor}" command`);
        handleColorCommand(foundColor);
      } else {
        addLog(`Unrecognized command: "${cleanText}"`);
        setError(`I heard "${cleanText}" but didn't understand. Please say a color name.`);
      }
    }
  };

  recognition.onerror = (event: any) => {
    addLog(`Web Speech error: ${event.error}`);
    setIsListening(false);
    setIsProcessing(false);
    
    switch (event.error) {
      case 'no-speech':
        setError('No speech detected. Please try again and speak clearly.');
        break;
      case 'audio-capture':
        setError('Microphone not accessible. Please check permissions.');
        break;
      case 'not-allowed':
        setError('Microphone permission denied. Please allow microphone access.');
        break;
      case 'network':
        setError('Network error. Please check your internet connection.');
        break;
      default:
        setError(`Speech recognition error: ${event.error}. Please try again.`);
    }
  };

  recognition.onend = () => {
    addLog('Web Speech recognition ended');
    setIsListening(false);
    setIsProcessing(false);
  };

  recognition.onnomatch = () => {
    addLog('No speech matched');
    setError('No speech recognized. Please try again.');
    setIsProcessing(false);
  };

  (window as any).speechRecognition = recognition;
  addLog('Web Speech recognition setup complete');
};
```

**Purpose:** Configures and sets up the Web Speech API for voice recognition.

**Event Handlers:**
- `onstart`: Called when recognition starts
- `onresult`: Called when speech results are received
- `onerror`: Called when an error occurs
- `onend`: Called when recognition ends
- `onnomatch`: Called when no match is found

#### renderAppContent

```typescript
const renderAppContent = () => (
  <>
    <Text style={[styles.title, { color: getTextColor() }]}>IHearYou</Text>
    <Text style={[styles.subtitle, { color: getSecondaryTextColor() }]}>
      Voice Recognition App
    </Text>

    {currentColor ? (
      <View style={styles.colorDisplay}>
        <Volume2 size={48} color={COLORS[currentColor].textColor} strokeWidth={2} />
        <Text style={[styles.colorText, { color: COLORS[currentColor].textColor }]}>
          {COLORS[currentColor].name.charAt(0).toUpperCase() + COLORS[currentColor].name.slice(1)} Screen
        </Text>
        <Text style={[styles.colorSubtext, { color: 'rgba(255,255,255,0.8)' }]}>
          Screen changed successfully
        </Text>
      </View>
    ) : (
      <>
        <View style={styles.instructionsContainer}>...</View>
        {recognizedText ? <View style={styles.recognizedBox}>...</View> : null}
        {error ? <View style={styles.errorBox}>...</View> : null}
        {(Platform.OS === 'android' || Platform.OS === 'ios') && !isListening && !isProcessing && (
          <View style={styles.fallbackButtonsContainer}>...</View>
        )}
        <View style={styles.tipsContainer}>...</View>
        <View style={styles.micButtonWrapper}>...</View>
      </>
    )}

    {currentColor ? (
      <TouchableOpacity style={styles.resetButton} onPress={resetScreen}>
        <RefreshCw size={20} color="#FFFFFF" strokeWidth={2} />
        <Text style={styles.resetButtonText}>Reset</Text>
      </TouchableOpacity>
    ) : null}
  </>
);
```

**Purpose:** Renders the main app content with conditional rendering based on state.

---

## Styles

```typescript
const styles = StyleSheet.create({
  container: { flex: 1 },
  webContainer: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
    padding: 20,
  },
  phoneFrame: {
    width: 375,
    height: 812,
    backgroundColor: '#0f0f1a',
    borderRadius: 50,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 30 },
    shadowOpacity: 0.6,
    shadowRadius: 40,
    elevation: 25,
  },
  phoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 45,
    paddingBottom: 15,
  },
  phoneCamera: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2a2a3a',
    marginRight: 25,
  },
  phoneSpeaker: {
    width: 80,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#2a2a3a',
  },
  phoneScreen: {
    flex: 1,
    borderRadius: 38,
    overflow: 'hidden',
  },
  // ... more styles
});
```

### Key Style Groups:

| Group | Purpose |
|-------|---------|
| Container styles | Layout and background |
| Phone frame (web only) | Android phone simulation |
| Content styles | Main app content area |
| Button styles | Interactive buttons |
| Display styles | Color result display |
| Error/feedback styles | User feedback messages |
| Fallback buttons | Color selection grid |

---

## Platform-Specific Behavior

### Web
- Uses Web Speech API for voice recognition
- Displays inside an Android phone frame
- Full color recognition support

### iOS
- Shows fallback color buttons
- Requires Safari for web speech
- Uses Expo AV for audio recording

### Android
- Shows fallback color buttons
- Requires Chrome for web speech
- Uses Expo AV for audio recording

### Android Emulator
- Does not have native speech recognition
- Fallback buttons required for color selection
- Use Chrome browser on emulator for voice features

---

## Error Handling

The app handles several error cases:

1. **no-speech**: User didn't speak
2. **audio-capture**: Microphone not accessible
3. **not-allowed**: Permission denied
4. **network**: Internet connection required for web speech
5. **timeout**: Recognition didn't start in time

---

## Future Improvements

Potential enhancements:
- Add more color commands
- Implement cloud-based speech recognition
- Support multiple languages
- Add voice feedback customization
- Implement color history
- Add animations between color transitions
