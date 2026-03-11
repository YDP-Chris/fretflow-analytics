# FretFlow Analytics

Real-time guitar practice analytics using Web Audio API. Track your chord accuracy, practice time, and progress with detailed insights and visualizations.

## Features

🎸 **Real-Time Chord Detection**: Recognizes 8 common guitar chords (C, G, D, Em, Am, F, A, E) with confidence scoring

📊 **Practice Analytics**: Track accuracy trends, practice time, chord mastery, and session history

🎯 **Guided Practice**: Follow chord progressions with visual feedback and timing analysis

📱 **Mobile-First**: Responsive design optimized for practice on any device

🔒 **Privacy-Focused**: All data stored locally, no cloud sync or tracking

## Browser Requirements

FretFlow Analytics requires a modern browser with Web Audio API support:

- **Chrome 66+** ✅ (Recommended)
- **Firefox 60+** ✅
- **Safari 14.1+** ✅
- **Edge 79+** ✅

## Quick Start

### Online (Recommended)

Visit the deployed app at: [Your Vercel URL will be here]

### Local Development

1. **Clone or download** this repository
2. **Start a local server**:
   ```bash
   # Using Python 3
   python -m http.server 8000

   # Using Node.js (if you have it)
   npx serve .

   # Using PHP
   php -S localhost:8000
   ```
3. **Open** `http://localhost:8000` in your browser
4. **Grant microphone permission** when prompted
5. **Start practicing!**

## Setup Instructions

### First Use

1. **Microphone Setup**: Position your guitar 1-2 feet from your device's microphone
2. **Grant Permission**: Click "Grant Microphone Access" when prompted
3. **Choose Practice Mode**:
   - **Free Play**: Practice any chords with real-time feedback
   - **Progression Practice**: Follow guided chord progressions
4. **Start Session**: Click the red "START" button to begin

### Optimal Audio Setup

For best chord detection results:

- **Quiet Environment**: Minimize background noise
- **Guitar Position**: Hold guitar near microphone (1-2 feet away)
- **Playing Style**: Strum chords clearly and hold for at least 1 second
- **Tuning**: Ensure your guitar is properly tuned (standard EADGBE)

### Microphone Settings

Adjust in Settings (gear icon):

- **Sensitivity**: Increase if chords aren't detected, decrease if too sensitive
- **Confidence Threshold**: Minimum confidence required to register a chord
- **Audio Feedback**: Enable/disable sound feedback for chord recognition

## Supported Chords

FretFlow currently recognizes these chords:

| Chord | Full Name | Notes |
|-------|-----------|-------|
| **C** | C Major | C-E-G |
| **G** | G Major | G-B-D |
| **D** | D Major | D-F#-A |
| **Em** | E Minor | E-G-B |
| **Am** | A Minor | A-C-E |
| **F** | F Major | F-A-C |
| **A** | A Major | A-C#-E |
| **E** | E Major | E-G#-B |

## Practice Modes

### Free Play Mode
- Play any supported chords
- Real-time detection and feedback
- Track accuracy and practice time
- Build chord recognition skills

### Progression Practice
Choose from popular progressions:

1. **C-G-Am-F** (I-V-vi-IV in C) - Pop progression
2. **G-D-Em-C** (I-V-vi-IV in G) - Guitar-friendly version
3. **Am-F-C-G** (vi-IV-I-V) - Relative minor progression

Each progression provides:
- Visual step-by-step guidance
- Timing accuracy measurement
- Progress tracking
- Completion detection

## Analytics Dashboard

### Accuracy Trends
Line chart showing your chord detection accuracy over time, helping you track improvement.

### Practice Time
Bar chart displaying daily practice minutes to maintain consistency.

### Chord Mastery
Radar chart showing your proficiency with each chord, identifying strengths and areas for improvement.

### Session History
List of recent practice sessions with duration, accuracy, and chord count.

## Data Management

### Local Storage
- All data stored in your browser's localStorage
- No account required or cloud sync
- Data persists across browser sessions
- Automatic cleanup prevents storage overflow (max 1000 sessions)

### Export Data
Click "Export Data" to download your practice history as JSON:
```json
{
  "sessions": [...],
  "settings": {...},
  "statistics": {...},
  "exportedAt": "2026-03-11T..."
}
```

### Clear Data
Use "Clear All Data" to reset all practice history and start fresh.

## Troubleshooting

### Microphone Issues

**Permission Denied**:
- Check browser permissions for microphone access
- Look for microphone icon in address bar
- Try refreshing the page and granting permission again

**No Audio Input**:
- Ensure microphone is working in other applications
- Check system audio settings
- Try a different browser
- Use external microphone if built-in mic has issues

**Chords Not Detected**:
- Increase microphone sensitivity in settings
- Play chords louder and clearer
- Ensure guitar is properly tuned
- Reduce background noise
- Hold chords for at least 1 second

### Performance Issues

**Slow Loading**:
- Ensure stable internet connection for CDN resources
- Close other browser tabs consuming resources
- Try refreshing the page

**Laggy Audio Analysis**:
- Close other applications using microphone
- Reduce browser zoom level
- Clear browser cache and cookies

### Browser Compatibility

**Unsupported Browser Warning**:
- Update to latest browser version
- Try Chrome for best compatibility
- Check if Web Audio API is enabled

## Technical Details

### Audio Analysis
- **Sample Rate**: 44.1kHz
- **FFT Size**: 4096 samples
- **Analysis Window**: 200ms
- **Detection Threshold**: Configurable (default 70%)
- **Chord Hold Time**: Minimum 500ms

### Frequency Matching
Each chord is detected by matching frequency patterns:
- **Fundamental frequencies** (primary guitar strings)
- **Harmonic frequencies** (overtones and resonances)
- **Confidence scoring** based on frequency strength and accuracy

### Performance Optimization
- Efficient FFT analysis using Web Audio API
- Smooth confidence decay for stable detection
- Optimized visualization with requestAnimationFrame
- Local storage with automatic cleanup

## Privacy & Security

FretFlow Analytics is designed with privacy in mind:

- ✅ **No data transmission** - everything stays on your device
- ✅ **No user accounts** - start practicing immediately
- ✅ **No tracking** - no analytics or cookies
- ✅ **Microphone access** - only used for chord detection
- ✅ **Open source** - code available for review

## Contributing

Found a bug or want to suggest a feature?

1. **Issues**: Report bugs or request features
2. **Pull Requests**: Submit improvements
3. **Testing**: Test with different guitars and setups

## License

MIT License - feel free to use, modify, and distribute.

---

**Happy practicing! 🎸**

*Made with ❤️ using Web Audio API, Tailwind CSS, and Chart.js*