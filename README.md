# IHearYou - Voice Recognition Color App

A cross-platform mobile application that uses voice recognition to change the screen color based on voice commands. Say "blue" or "red" to change the screen color and hear a spoken confirmation.

## Features

- **Voice Recognition**: Uses Web Speech API (on web) to recognize voice commands
- **Color Commands**: Recognizes "blue" and "red" commands
- **Text-to-Speech**: Speaks confirmation messages ("Here is the blue/red screen")
- **Cross-Platform**: Works on web, iOS, and Android
- **Phone Frame**: On web, displays inside a simulated Android phone frame
- **Fallback Buttons**: Manual buttons for devices without voice recognition support
- **Responsive Design**: Adapts to different screen sizes and platforms

## Project Structure

```
ihearyou/
├── app/
│   ├── index.tsx          # Main app component with all logic
│   └── _layout.tsx        # App layout configuration
├── assets/
│   └── images/            # App icons and images
├── hooks/
│   └── useFrameworkReady.ts  # Framework readiness hook
├── package.json           # Dependencies and scripts
├── app.json              # Expo app configuration
├── tsconfig.json         # TypeScript configuration
└── README.md             # This file
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- For mobile: Expo Go app on iOS/Android or emulator

### Installation

 Android```bash
# Clone the repository
cd ihearyou

# Install dependencies
npm install

# Start the development server
npx expo start
```

### Running the App

**Web (Recommended for voice features):**
```
npx expo start
# Press 'w' to open in web browser
# Or navigate to http://localhost:8081 in your browser
```

**iOS Simulator:**
```
npx expo start
# Press 'i' to open in iOS simulator
```

**Android Emulator:**
```
npx expo start
# Press 'a' to open in Android emulator
```

**Physical Device:**
```
npx expo start
# Scan QR code with Expo Go app (iOS) or camera (Android)
```

## Platform-Specific Notes

### Web
- Uses Web Speech API for voice recognition
- Displays inside an Android phone frame (375x812)
- Full voice recognition support in Chrome, Safari, Edge

### iOS
- Requires Safari browser for full voice recognition (Web Speech API)
- In Expo Go, shows fallback buttons for color selection
- Microphone permission required

### Android
- Chrome browser recommended for full voice recognition
- In Expo Go, uses native audio recording with fallback buttons
- Microphone permission required

### Android Emulator
- Does not have built-in speech recognition
- Use Chrome browser on the emulator for voice features
- Fallback buttons available for color selection

## Voice Commands

The app recognizes the following voice commands:

| Command | Action |
|---------|--------|
| "blue" | Changes screen to blue, speaks "Here is the blue screen" |
| "red" | Changes screen to red, speaks "Here is the red screen" |

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| react | 18.2.0 | UI framework |
| react-native | 0.75.3 | Mobile UI framework |
| expo | 51.0.28 | Expo framework |
| expo-av | 14.0.7 | Audio recording/playback |
| expo-speech | 12.0.2 | Text-to-speech |
| lucide-react-native | 0.344.0 | Icons |

## Technical Details

### Voice Recognition Flow

1. User taps microphone button
2. App checks for Web Speech API availability
3. If available, starts listening for voice input
4. When speech is detected, processes the transcript
5. Matches against "blue" or "red" keywords
6. Updates screen color and speaks confirmation

### Code Overview

#### Main Component (`app/index.tsx`)

**State Variables:**
- `isListening`: Whether microphone is active
- `recognizedText`: Last recognized voice command
- `currentColor`: Current screen color ('blue' | 'red' | null)
- `error`: Error message to display
- `isProcessing`: Whether audio is being processed

**Key Functions:**
- `startListening()`: Starts voice recognition or audio recording
- `stopListening()`: Stops voice recognition
- `handleColorCommand(color)`: Changes color and speaks message
- `resetScreen()`: Resets to default white screen

#### Styles

The app uses React Native StyleSheet with:
- Platform-specific styling (web shows phone frame)
- Consistent color scheme (Material Design colors)
- Responsive containers with max-width
- Smooth animations for microphone pulse

## Troubleshooting

### Voice Recognition Not Working

1. **Web**: Ensure using Chrome, Safari, or Edge browser
2. **Permissions**: Check microphone permissions in browser/OS settings
3. **Network**: Web Speech API requires internet connection
4. **Emulator**: Use Chrome browser on emulator or real device

### Microphone Permission Denied

1. Go to device settings
2. Find the app permissions
3. Allow microphone access
4. Restart the app

### App Not Loading

1. Clear Expo cache: `npx expo start -c`
2. Restart development server
3. Check console for errors

## Future Improvements

- Add more color commands (green, yellow, purple, etc.)
- Implement cloud-based speech recognition for better accuracy
- Add voice feedback for unrecognized commands
- Support for multiple languages
- Custom color selection
- History of voice commands

## License

MIT License

## Author

Created for demonstration purposes of React Native and voice recognition integration.
