import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform, Dimensions, ScrollView } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, Volume2, RefreshCw } from 'lucide-react-native';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';

type ColorCommand = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'pink' | 'black' | 'white' | null;

interface ColorInfo {
  name: string;
  color: string;
  textColor: string;
}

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

// Web Speech API type declarations
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function IHearYou() {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [currentColor, setCurrentColor] = useState<ColorCommand>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const addLog = (message: string) => {
    console.log(message);
  };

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
        
        // Check for all color names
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

  const startListening = async () => {
    try {
      const hasSpeechAPI = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
      
      if (hasSpeechAPI) {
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
        addLog('Mobile platform without Web Speech API');
        
        setIsListening(true);
        setError(null);
        setRecognizedText('');
        setIsProcessing(true);
        
        addLog('Starting native audio recording');
        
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
          await recording.prepareToRecordAsync({
            android: {
              extension: '.m4a',
              outputFormat: 2,
              audioEncoder: 3,
              sampleRate: 44100,
              numberOfChannels: 2,
              bitRate: 128000,
            },
            ios: {
              extension: '.caf',
              outputFormat: 'caf',
              audioQuality: 127,
              sampleRate: 44100,
              numberOfChannels: 2,
              bitRate: 128000,
            },
            web: {
              mimeType: 'audio/webm',
              bitsPerSecond: 128000,
            },
          });
          await recording.startAsync();
          
          addLog('Recording started, listening for 3 seconds');
          
          setTimeout(async () => {
            try {
              await recording.stopAndUnloadAsync();
              addLog('Recording stopped');
              setIsListening(false);
              setIsProcessing(false);
              
              const uri = recording.getURI();
              addLog(`Recording saved to: ${uri}`);
              
              setRecognizedText('(Demo mode - voice recognition requires web browser)');
              setError('Voice recognition in Expo Go requires Chrome browser on Android. Use the buttons below to change colors.');
              
              setTimeout(() => {
                setError(null);
              }, 5000);
              
            } catch (e) {
              addLog(`Failed to stop recording: ${e}`);
              setIsListening(false);
              setIsProcessing(false);
            }
          }, 3000);
          
        } catch (e) {
          addLog(`Recording failed: ${e}`);
          setIsListening(false);
          setIsProcessing(false);
          setError('Failed to access microphone. Please check permissions.');
        }
        
      } else {
        addLog('Speech recognition not supported on this platform');
        setError('Speech recognition is not supported on this device.');
        setIsProcessing(false);
      }
      
    } catch (e) {
      addLog(`Failed to start voice recognition: ${e}`);
      setError('Failed to start voice recognition. Please try again.');
      setIsProcessing(false);
    }
  };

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
      addLog(`Failed to stop voice recognition: ${e}`);
      setError('Failed to stop voice recognition.');
      setIsProcessing(false);
    }
  };

  const resetScreen = () => {
    addLog('Resetting screen to default state');
    setCurrentColor(null);
    setRecognizedText('');
    setError(null);
    addLog('Screen reset completed');
  };

  const getBackgroundColor = () => {
    return currentColor ? COLORS[currentColor].color : '#FFFFFF';
  };

  const getTextColor = () => {
    return currentColor ? COLORS[currentColor].textColor : '#333333';
  };

  const getSecondaryTextColor = () => {
    return currentColor ? 'rgba(255,255,255,0.8)' : '#666666';
  };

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
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>How to use</Text>
            <Text style={styles.instructionsText}>
              1. Tap the microphone button below
            </Text>
            <Text style={styles.instructionsText}>
              2. Say any color name (red, blue, green, yellow, purple, orange, pink, black, white)
            </Text>
            <Text style={styles.instructionsText}>
              3. Watch and listen to the response
            </Text>
          </View>

          {recognizedText ? (
            <View style={styles.recognizedBox}>
              <Text style={styles.recognizedLabel}>You said:</Text>
              <Text style={styles.recognizedText}>{recognizedText}</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Color buttons for mobile devices without web speech */}
          {(Platform.OS === 'android' || Platform.OS === 'ios') && !isListening && !isProcessing && (
            <View style={styles.fallbackButtonsContainer}>
              <Text style={styles.fallbackTitle}>Quick color selection:</Text>
              <View style={styles.fallbackButtonsGrid}>
                {(['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'black'] as const).map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.fallbackButton,
                      { backgroundColor: COLORS[color].color },
                    ]}
                    onPress={() => handleColorCommand(color)}
                    activeOpacity={0.8}
                  >
                    <Text style={[
                      styles.fallbackButtonText,
                      color === 'yellow' && styles.fallbackButtonTextDark,
                    ]}>
                      {color.charAt(0).toUpperCase() + color.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>Tips</Text>
            <Text style={styles.tipsText}>Allow microphone access when prompted</Text>
            <Text style={styles.tipsText}>Speak clearly and at normal volume</Text>
            <Text style={styles.tipsText}>Say a color name clearly</Text>
            {Platform.OS !== 'web' && (
              <Text style={[styles.tipsText, { marginTop: 8, fontStyle: 'italic', opacity: 0.7 }]}>
                For best results, use Chrome browser on Android
              </Text>
            )}
          </View>

          <View style={styles.micButtonWrapper}>
            <Animated.View
              style={[
                styles.micButtonContainer,
                { transform: [{ scale: pulseAnim }] },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.micButton,
                  isListening && styles.micButtonActive,
                  isProcessing && styles.micButtonProcessing,
                ]}
                onPress={isListening || isProcessing ? stopListening : startListening}
                activeOpacity={0.7}
                disabled={isProcessing}
              >
                {isListening ? (
                  <MicOff size={32} color="#FFFFFF" strokeWidth={2} />
                ) : (
                  <Mic size={32} color="#FFFFFF" strokeWidth={2} />
                )}
              </TouchableOpacity>
            </Animated.View>
            <Text style={[styles.statusText, { color: getSecondaryTextColor() }]}>
              {isProcessing ? 'Processing...' : isListening ? 'Listening... Speak now' : 'Tap microphone to speak'}
            </Text>
          </View>
        </>
      )}

      {currentColor ? (
        <TouchableOpacity
          style={styles.resetButton}
          onPress={resetScreen}
          activeOpacity={0.8}
        >
          <RefreshCw size={20} color="#FFFFFF" strokeWidth={2} />
          <Text style={styles.resetButtonText}>Reset</Text>
        </TouchableOpacity>
      ) : null}
    </>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webContainer}>
        <View style={styles.phoneFrame}>
          <View style={styles.phoneHeader}>
            <View style={styles.phoneCamera} />
            <View style={styles.phoneSpeaker} />
          </View>
          <View style={[styles.phoneScreen, { backgroundColor: getBackgroundColor() }]}>
            <ScrollView 
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.content}>
                {renderAppContent()}
              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, { backgroundColor: getBackgroundColor() }]}
    >
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {renderAppContent()}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    marginBottom: 24,
  },
  instructionsContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    borderRadius: 14,
    padding: 18,
    marginBottom: 16,
    width: '100%',
    maxWidth: 300,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    color: '#333',
  },
  instructionsText: {
    fontSize: 13,
    marginBottom: 6,
    color: '#555',
    lineHeight: 18,
  },
  tipsContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    width: '100%',
    maxWidth: 300,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
    color: '#444',
  },
  tipsText: {
    fontSize: 12,
    marginBottom: 4,
    color: '#666',
  },
  micButtonWrapper: {
    alignItems: 'center',
    marginTop: 10,
  },
  micButtonContainer: {
    marginBottom: 12,
  },
  micButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e74c3c',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  micButtonActive: {
    backgroundColor: '#27ae60',
  },
  micButtonProcessing: {
    backgroundColor: '#f39c12',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  recognizedBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    width: '100%',
    maxWidth: 300,
  },
  recognizedLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  recognizedText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  errorBox: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    width: '100%',
    maxWidth: 300,
  },
  errorText: {
    fontSize: 12,
    color: '#c0392b',
    textAlign: 'center',
    fontWeight: '600',
  },
  colorDisplay: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  colorText: {
    fontSize: 42,
    fontWeight: '900',
    marginTop: 16,
    marginBottom: 8,
  },
  colorSubtext: {
    fontSize: 16,
    fontWeight: '500',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    marginTop: 20,
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  fallbackButtonsContainer: {
    marginVertical: 16,
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
  },
  fallbackTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginBottom: 10,
  },
  fallbackButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  fallbackButtonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  fallbackButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    minWidth: 65,
    alignItems: 'center',
  },
  fallbackButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  fallbackButtonTextDark: {
    color: '#333333',
  },
});
