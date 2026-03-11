// Chord frequency patterns for guitar chord recognition
// Each chord is defined by its fundamental frequencies and expected harmonic patterns

const CHORD_PATTERNS = {
    'C': {
        name: 'C Major',
        fundamentals: [130.81, 164.81, 196.00], // C3, E3, G3
        harmonics: [261.63, 329.63, 392.00],    // C4, E4, G4
        tolerance: 15, // Hz tolerance for matching
        minConfidence: 0.6
    },
    'G': {
        name: 'G Major',
        fundamentals: [196.00, 246.94, 293.66], // G3, B3, D4
        harmonics: [392.00, 493.88, 587.33],    // G4, B4, D5
        tolerance: 15,
        minConfidence: 0.6
    },
    'D': {
        name: 'D Major',
        fundamentals: [146.83, 185.00, 220.00, 293.66], // D3, F#3, A3, D4
        harmonics: [293.66, 370.00, 440.00, 587.33],    // D4, F#4, A4, D5
        tolerance: 15,
        minConfidence: 0.6
    },
    'Em': {
        name: 'E Minor',
        fundamentals: [164.81, 196.00, 246.94], // E3, G3, B3
        harmonics: [329.63, 392.00, 493.88],    // E4, G4, B4
        tolerance: 15,
        minConfidence: 0.6
    },
    'Am': {
        name: 'A Minor',
        fundamentals: [220.00, 261.63, 329.63], // A3, C4, E4
        harmonics: [440.00, 523.25, 659.25],    // A4, C5, E5
        tolerance: 15,
        minConfidence: 0.6
    },
    'F': {
        name: 'F Major',
        fundamentals: [174.61, 220.00, 261.63], // F3, A3, C4
        harmonics: [349.23, 440.00, 523.25],    // F4, A4, C5
        tolerance: 18, // F chord can be harder to detect clearly
        minConfidence: 0.55
    },
    'A': {
        name: 'A Major',
        fundamentals: [220.00, 277.18, 329.63], // A3, C#4, E4
        harmonics: [440.00, 554.37, 659.25],    // A4, C#5, E5
        tolerance: 15,
        minConfidence: 0.6
    },
    'E': {
        name: 'E Major',
        fundamentals: [164.81, 207.65, 246.94, 329.63], // E3, G#3, B3, E4
        harmonics: [329.63, 415.30, 493.88, 659.25],    // E4, G#4, B4, E5
        tolerance: 15,
        minConfidence: 0.6
    }
};

// Common chord progressions with metadata
const COMMON_PROGRESSIONS = [
    {
        name: 'I-V-vi-IV (Pop Progression)',
        chords: ['C', 'G', 'Am', 'F'],
        key: 'C Major',
        difficulty: 'Beginner',
        tempo: 120 // BPM suggestion
    },
    {
        name: 'vi-IV-I-V',
        chords: ['Am', 'F', 'C', 'G'],
        key: 'C Major',
        difficulty: 'Beginner',
        tempo: 100
    },
    {
        name: 'I-V-vi-IV in G',
        chords: ['G', 'D', 'Em', 'C'],
        key: 'G Major',
        difficulty: 'Beginner',
        tempo: 110
    }
];

// Frequency ranges for guitar strings (standard tuning)
const GUITAR_STRINGS = {
    6: { note: 'E2', frequency: 82.41, range: [75, 90] },   // Low E
    5: { note: 'A2', frequency: 110.00, range: [100, 120] }, // A
    4: { note: 'D3', frequency: 146.83, range: [135, 160] }, // D
    3: { note: 'G3', frequency: 196.00, range: [180, 210] }, // G
    2: { note: 'B3', frequency: 246.94, range: [230, 265] }, // B
    1: { note: 'E4', frequency: 329.63, range: [310, 350] }  // High E
};

// Frequency analysis configuration
const AUDIO_CONFIG = {
    sampleRate: 44100,
    fftSize: 4096,
    smoothingTimeConstant: 0.8,
    minDecibels: -90,
    maxDecibels: -10,

    // Frequency ranges for analysis
    fundamentalRange: [80, 400],   // Most guitar fundamentals
    harmonicRange: [200, 800],     // Important harmonics

    // Peak detection thresholds
    peakThreshold: 0.15,
    minimumPeakDistance: 20, // Hz between peaks

    // Chord detection timing
    detectionWindowMs: 200,
    confidenceDecayRate: 0.95,
    minDetectionTime: 500 // ms chord must be held
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CHORD_PATTERNS,
        COMMON_PROGRESSIONS,
        GUITAR_STRINGS,
        AUDIO_CONFIG
    };
}