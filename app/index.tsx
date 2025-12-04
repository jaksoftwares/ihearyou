import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { Mic, MicOff } from 'lucide-react-native';
import * as Speech from 'expo-speech';
import { Alert } from 'react-native';
import { Audio } from 'expo-av';

type ColorCommand = 'blue' | 'red' | null;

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
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const addLog = (message: string) => {
    console.log(message);
  };

  useEffect(() => {
    addLog('🚀 App initialized, setting up voice recognition');
    addLog(`📱 Platform: ${Platform.OS}`);
    addLog(`🔍 Environment: ${typeof window !== 'undefined' ? 'Web-like' : 'Native'}`);
    
    // Check for Web Speech API support (works on both web and mobile browsers)
    const hasSpeechAPI = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    addLog(`🌐 Speech API available: ${hasSpeechAPI}`);
    
    // Check if we're in Expo Go specifically
    const isExpoGo = Platform.OS === 'ios' || Platform.OS === 'android';
    addLog(`📱 Is mobile platform: ${isExpoGo}`);
    
    if (hasSpeechAPI) {
      addLog('✅ Using Web Speech API (works on web and mobile browsers)');
      setupWebSpeechRecognition();
      setIsSupported(true);
    } else if (isExpoGo) {
      addLog('📱 Mobile platform detected without Web Speech API');
      addLog('📱 This is likely Expo Go - needs browser for voice recognition');
      setIsSupported(false); // Will show guidance message
    } else {
      addLog('❌ Speech recognition not supported on this platform');
      setIsSupported(false);
    }

    return () => {
      addLog('🧹 Cleaning up voice recognition');
    };
  }, []);

  const setupWebSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      addLog('❌ Web Speech API not available');
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        setError('📱 Voice recognition works in web browsers. Please open this app in Safari (iOS) or Chrome (Android).');
      } else {
        setError('Speech recognition not available in this browser.');
      }
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      addLog('🎤 Web Speech recognition started');
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = (event: any) => {
      addLog(`📊 Processing speech results, ${event.results.length} results received`);
      
      let finalTranscript = '';
      let interimTranscript = '';

      // Process all results, not just the last one
      for (let i = 0; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        addLog(`📝 Result ${i}: "${transcript}" (final: ${event.results[i].isFinal})`);
        
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      const text = (finalTranscript || interimTranscript).toLowerCase().trim();
      addLog(`📝 Combined text: "${text}"`);
      setRecognizedText(text);

      // Only process on final results
      if (finalTranscript.trim()) {
        const cleanText = finalTranscript.toLowerCase().trim();
        addLog(`🔍 Final clean text: "${cleanText}"`);
        
        if (cleanText.includes('blue')) {
          addLog('🔵 Processing "blue" command');
          handleColorCommand('blue');
        } else if (cleanText.includes('red')) {
          addLog('🔴 Processing "red" command');
          handleColorCommand('red');
        } else {
          addLog(`⚠️ Unrecognized command: "${cleanText}"`);
          setError(`I heard "${cleanText}" but didn't understand. Please say "blue" or "red".`);
        }
      }
    };

    recognition.onerror = (event: any) => {
      addLog(`❌ Web Speech error: ${event.error}`);
      setIsListening(false);
      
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
      addLog('🛑 Web Speech recognition ended');
      setIsListening(false);
    };

    recognition.onnomatch = () => {
      addLog('❓ No speech matched');
      setError('No speech recognized. Please try again.');
    };

    // Store recognition instance for later use
    (window as any).speechRecognition = recognition;
    addLog('✅ Web Speech recognition setup complete');
  };

  useEffect(() => {
    if (isListening) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.3,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isListening, pulseAnim]);

  const handleColorCommand = async (color: ColorCommand) => {
    addLog(`🎨 Setting screen color to: ${color}`);
    setCurrentColor(color);
    const message =
      color === 'blue' ? 'Here is the blue screen' : 'Here is the red screen';
    addLog(`🔊 Speaking message: "${message}"`);
    
    try {
      await Speech.speak(message, {
        language: 'en-US',
        pitch: 1.0,
        rate: 0.9,
      });
      addLog('✅ Speech synthesis completed successfully');
    } catch (error) {
      addLog(`❌ Speech synthesis failed: ${error}`);
    }
  };

  const startListening = async () => {
    try {
      // Check if Web Speech API is available (works on both web and mobile browsers)
      const hasSpeechAPI = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
      
      if (hasSpeechAPI) {
        addLog('🎤 Starting Web Speech recognition...');
        addLog(`📱 Platform: ${Platform.OS}, Browser: ${navigator.userAgent.substring(0, 50)}`);
        addLog(`🎤 Speech API available: ${hasSpeechAPI}`);
        
        const recognition = (window as any).speechRecognition;
        if (recognition) {
          addLog('✅ Recognition instance found, starting...');
          recognition.start();
          addLog('🚀 Voice recognition started');
          
          // Add timeout to detect if it stops unexpectedly
          setTimeout(() => {
            if (recognition && recognition.readyState === 0) {
              addLog('⚠️ Speech recognition did not start within timeout');
              setError('Speech recognition timeout. Please try speaking louder or closer to the microphone.');
            }
          }, 5000);
          
        } else {
          addLog('❌ Web Speech recognition not available');
          setError('Speech recognition not available.');
        }
      } else if (Platform.OS === 'ios' || Platform.OS === 'android') {
        addLog('📱 Mobile platform without Web Speech API - likely Expo Go');
        setIsListening(true);
        setError(null);
        setRecognizedText('');
        
        addLog('📱 This appears to be Expo Go');
        addLog('📱 Voice recognition requires a web browser on mobile devices');
        
        // Show listening animation for a moment, then provide guidance
        setTimeout(() => {
          setIsListening(false);
          setError('📱 To use voice recognition, please open this app in Safari (iOS) or Chrome (Android). Expo Go does not support voice recognition.');
          
          // Auto-clear the message after 6 seconds
          setTimeout(() => {
            setError(null);
          }, 6000);
        }, 2000);
        
      } else {
        addLog('❌ Speech recognition not supported on this platform');
        setError('Speech recognition is not supported on this device or browser.');
      }
      
    } catch (e) {
      addLog(`❌ Failed to start voice recognition: ${e}`);
      setError('Failed to start voice recognition. Please try again.');
    }
  };

  const stopListening = async () => {
    try {
      addLog('🛑 Stopping voice recognition...');
      
      if (Platform.OS === 'web' && (window as any).speechRecognition) {
        (window as any).speechRecognition.stop();
      }
      
      setIsListening(false);
      addLog('✅ Voice recognition stopped');
    } catch (e) {
      addLog(`❌ Failed to stop voice recognition: ${e}`);
      setError('Failed to stop voice recognition.');
    }
  };

  const resetScreen = () => {
    addLog('🔄 Resetting screen to default state');
    setCurrentColor(null);
    setRecognizedText('');
    setError(null);
    addLog('✅ Screen reset completed');
  };

  const getBackgroundColor = () => {
    if (currentColor === 'blue') return '#0066FF';
    if (currentColor === 'red') return '#FF3333';
    return '#FFFFFF';
  };

  const getTextColor = () => {
    return currentColor ? '#FFFFFF' : '#1A1A1A';
  };

  if (!isSupported) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>IHearYou</Text>
          <Text style={styles.subtitle}>Voice Recognition App</Text>
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              Speech recognition is not supported on this device.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, { backgroundColor: getBackgroundColor() }]}
    >
      <View style={styles.content}>
        <Text style={[styles.title, { color: getTextColor() }]}>IHearYou</Text>
        <Text style={[styles.subtitle, { color: getTextColor() }]}>
          Voice Recognition App
        </Text>

        {currentColor && (
          <View style={styles.colorDisplay}>
            <Text style={styles.colorText}>
              {currentColor === 'blue' ? 'Blue Screen' : 'Red Screen'}
            </Text>
            <Text style={styles.colorSubtext}>
              Tap the reset button below to return
            </Text>
          </View>
        )}

        {!currentColor && (
          <>
            <View style={styles.instructionsContainer}>
              <Text style={styles.instructionsTitle}>How to use:</Text>
              <Text style={styles.instructionsText}>
                1. Tap the microphone button below
              </Text>
              <Text style={styles.instructionsText}>
                2. Say "Blue" or "Red"
              </Text>
              <Text style={styles.instructionsText}>
                3. Watch and listen to the response
              </Text>
            </View>

            {recognizedText && (
              <View style={styles.recognizedBox}>
                <Text style={styles.recognizedLabel}>You said:</Text>
                <Text style={styles.recognizedText}>{recognizedText}</Text>
              </View>
            )}

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {(Platform.OS === 'web' || (Platform.OS === 'ios' || Platform.OS === 'android')) && (
              <View style={styles.instructionsContainer}>
                <Text style={styles.instructionsTitle}>🎤 Voice Recognition Tips:</Text>
                <Text style={styles.instructionsText}>
                  • Allow microphone access when prompted
                </Text>
                <Text style={styles.instructionsText}>
                  • Speak clearly and at normal volume
                </Text>
                <Text style={styles.instructionsText}>
                  • Say "blue" or "red" clearly
                </Text>
                <Text style={styles.instructionsText}>
                  • Try in a quiet environment
                </Text>
                {Platform.OS === 'ios' || Platform.OS === 'android' ? (
                  <Text style={[styles.instructionsText, { marginTop: 12, fontStyle: 'italic', opacity: 0.8 }]}>
                    💡 Pro tip: Open in Safari (iOS) or Chrome (Android) for best experience
                  </Text>
                ) : null}
              </View>
            )}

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
                ]}
                onPress={isListening ? stopListening : startListening}
                activeOpacity={0.7}
              >
                {isListening ? (
                  <MicOff size={48} color="#FFFFFF" strokeWidth={2} />
                ) : (
                  <Mic size={48} color="#FFFFFF" strokeWidth={2} />
                )}
              </TouchableOpacity>
            </Animated.View>

            <Text style={styles.statusText}>
              {isListening ? '🎤 Listening... Speak now!' : 'Tap microphone to speak'}
            </Text>
          </>
        )}

        {currentColor && (
          <TouchableOpacity
            style={styles.resetButton}
            onPress={resetScreen}
            activeOpacity={0.8}
          >
            <Text style={styles.resetButtonText}>Reset</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: getTextColor() }]}>
          Say "Blue" or "Red" to see the magic!
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '400',
    opacity: 0.8,
    marginBottom: 48,
  },
  instructionsContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 16,
    padding: 24,
    marginBottom: 32,
    width: '100%',
    maxWidth: 400,
  },
  instructionsTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    color: '#1A1A1A',
  },
  instructionsText: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333333',
    lineHeight: 24,
  },
  micButtonContainer: {
    marginVertical: 32,
  },
  micButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  micButtonActive: {
    backgroundColor: '#4ECDC4',
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginTop: 16,
  },
  recognizedBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 20,
    marginVertical: 16,
    width: '100%',
    maxWidth: 400,
  },
  recognizedLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
    marginBottom: 8,
  },
  recognizedText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  errorBox: {
    backgroundColor: 'rgba(255, 0, 0, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginVertical: 16,
    width: '100%',
    maxWidth: 400,
  },
  errorText: {
    fontSize: 14,
    color: '#CC0000',
    textAlign: 'center',
    fontWeight: '600',
  },
  colorDisplay: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 48,
  },
  colorText: {
    fontSize: 56,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  colorSubtext: {
    fontSize: 18,
    color: '#FFFFFF',
    opacity: 0.9,
    fontWeight: '500',
  },
  resetButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  resetButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  footer: {
    paddingVertical: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.7,
  },
});
