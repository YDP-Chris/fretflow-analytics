// Chord progression templates and practice configurations

const PROGRESSIONS = {
    'C-G-Am-F': {
        name: 'I-V-vi-IV in C (Pop Progression)',
        chords: ['C', 'G', 'Am', 'F'],
        key: 'C Major',
        difficulty: 'Beginner',
        suggestedTempo: 120,
        description: 'The most popular chord progression in contemporary music. Used in thousands of songs.',
        tips: [
            'Keep your fingers close to the frets for clean sound',
            'Practice the G to Am transition - it\'s the trickiest',
            'Try to minimize finger movement between chords'
        ],
        timing: {
            beatsPerChord: 4,
            timeSignature: '4/4',
            expectedDuration: 8000 // 8 seconds at 120 BPM
        }
    },

    'G-D-Em-C': {
        name: 'I-V-vi-IV in G Major',
        chords: ['G', 'D', 'Em', 'C'],
        key: 'G Major',
        difficulty: 'Beginner',
        suggestedTempo: 110,
        description: 'Same progression as C-G-Am-F but in the key of G. Very guitar-friendly.',
        tips: [
            'G and C share a common finger - use this to your advantage',
            'Em is the easiest chord in this progression',
            'Focus on clean D chord - avoid muting the high E string'
        ],
        timing: {
            beatsPerChord: 4,
            timeSignature: '4/4',
            expectedDuration: 8700 // Slightly slower tempo
        }
    },

    'Am-F-C-G': {
        name: 'vi-IV-I-V (Relative Minor)',
        chords: ['Am', 'F', 'C', 'G'],
        key: 'C Major / A Minor',
        difficulty: 'Intermediate',
        suggestedTempo: 100,
        description: 'Starts on the relative minor, creating a more melancholy feel.',
        tips: [
            'F chord is the challenge here - make sure to barre properly',
            'Am to F transition requires a big finger movement',
            'Practice F chord separately until it rings clearly'
        ],
        timing: {
            beatsPerChord: 4,
            timeSignature: '4/4',
            expectedDuration: 9600 // Slower tempo for difficulty
        }
    }
};

// Practice modes configuration
const PRACTICE_MODES = {
    'free-play': {
        name: 'Free Play',
        description: 'Play any chords, get real-time feedback',
        allowedChords: ['C', 'G', 'D', 'Em', 'Am', 'F', 'A', 'E'],
        progressionRequired: false,
        timingAnalysis: false,
        showChordSuggestions: true
    },

    'progression-practice': {
        name: 'Progression Practice',
        description: 'Follow a specific chord progression',
        progressionRequired: true,
        timingAnalysis: true,
        showProgress: true,
        allowRetry: true
    },

    'chord-trainer': {
        name: 'Chord Trainer',
        description: 'Practice individual chord recognition',
        singleChordMode: true,
        repetitionFocus: true,
        accuracyThreshold: 0.8
    }
};

// Timing analysis helpers
const TIMING_ANALYSIS = {
    // Expected chord durations for different tempos (in milliseconds)
    getExpectedDuration: (tempo, beatsPerChord = 4) => {
        return (60000 / tempo) * beatsPerChord;
    },

    // Tolerance ranges for timing accuracy
    tolerances: {
        perfect: 0.05,    // ±5%
        good: 0.15,       // ±15%
        acceptable: 0.25  // ±25%
    },

    // Calculate timing accuracy score
    calculateAccuracy: (expected, actual) => {
        const deviation = Math.abs(expected - actual) / expected;
        if (deviation <= TIMING_ANALYSIS.tolerances.perfect) return 100;
        if (deviation <= TIMING_ANALYSIS.tolerances.good) return 85;
        if (deviation <= TIMING_ANALYSIS.tolerances.acceptable) return 70;
        return Math.max(0, 70 - (deviation * 100));
    }
};

// Practice difficulty progression
const DIFFICULTY_LEVELS = {
    'beginner': {
        chords: ['C', 'G', 'Em', 'Am'],
        progressions: ['C-G-Em-Am'],
        confidenceThreshold: 0.6,
        timingTolerance: 0.3
    },

    'intermediate': {
        chords: ['C', 'G', 'D', 'Em', 'Am', 'F'],
        progressions: ['C-G-Am-F', 'G-D-Em-C'],
        confidenceThreshold: 0.7,
        timingTolerance: 0.2
    },

    'advanced': {
        chords: ['C', 'G', 'D', 'Em', 'Am', 'F', 'A', 'E'],
        progressions: ['C-G-Am-F', 'G-D-Em-C', 'Am-F-C-G'],
        confidenceThreshold: 0.8,
        timingTolerance: 0.15
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PROGRESSIONS,
        PRACTICE_MODES,
        TIMING_ANALYSIS,
        DIFFICULTY_LEVELS
    };
}