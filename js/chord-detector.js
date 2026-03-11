// Chord detection engine using frequency analysis
// Matches audio input against known chord patterns and provides confidence scoring

class ChordDetector {
    constructor(audioEngine) {
        this.audioEngine = audioEngine;
        this.isActive = false;

        // Detection parameters
        this.confidenceThreshold = 0.7;
        this.detectionWindow = 200; // ms
        this.minDetectionTime = 500; // ms chord must be held
        this.chordDecayRate = 0.95;

        // Current detection state
        this.currentChord = null;
        this.currentConfidence = 0;
        this.detectionStartTime = null;
        this.chordHistory = [];
        this.confidenceHistory = [];

        // Callbacks
        this.onChordDetected = null;
        this.onChordChanged = null;
        this.onConfidenceUpdate = null;

        // Bind audio engine callback
        this.audioEngine.onFrequencyData = (frequencyData) => {
            if (this.isActive) {
                this.processFrequencyData(frequencyData);
            }
        };
    }

    start() {
        this.isActive = true;
        this.resetDetection();
        console.log('Chord detector started');
    }

    stop() {
        this.isActive = false;
        this.resetDetection();
        console.log('Chord detector stopped');
    }

    resetDetection() {
        this.currentChord = null;
        this.currentConfidence = 0;
        this.detectionStartTime = null;
        this.chordHistory = [];
        this.confidenceHistory = [];
    }

    processFrequencyData(frequencyData) {
        // Analyze dominant frequencies for chord patterns
        const chordAnalysis = this.analyzeChordPattern(frequencyData.dominantFrequencies);

        // Update confidence tracking
        this.updateConfidenceTracking(chordAnalysis);

        // Check for chord detection
        this.checkChordDetection(chordAnalysis);
    }

    analyzeChordPattern(dominantFrequencies) {
        const chordScores = {};

        // Test each known chord pattern
        Object.keys(CHORD_PATTERNS).forEach(chordName => {
            chordScores[chordName] = this.calculateChordScore(chordName, dominantFrequencies);
        });

        // Find the best match
        const sortedChords = Object.entries(chordScores)
            .sort((a, b) => b[1] - a[1])
            .filter(([_, score]) => score > 0);

        return {
            bestMatch: sortedChords.length > 0 ? sortedChords[0][0] : null,
            confidence: sortedChords.length > 0 ? sortedChords[0][1] : 0,
            allScores: chordScores,
            dominantFrequencies: dominantFrequencies
        };
    }

    calculateChordScore(chordName, dominantFrequencies) {
        const pattern = CHORD_PATTERNS[chordName];
        if (!pattern) return 0;

        // Combine fundamental and harmonic frequencies for matching
        const expectedFreqs = [...pattern.fundamentals, ...pattern.harmonics];
        const tolerance = pattern.tolerance || 15;

        let totalScore = 0;
        let matchedFreqs = 0;
        let frequencyWeights = 0;

        // Check how well the detected frequencies match this chord
        expectedFreqs.forEach(expectedFreq => {
            let bestMatch = 0;
            let bestWeight = 0;

            dominantFrequencies.forEach(detected => {
                const freqDiff = Math.abs(detected.frequency - expectedFreq);

                if (freqDiff <= tolerance) {
                    // Calculate match quality (closer = better)
                    const matchQuality = 1 - (freqDiff / tolerance);
                    const weightedMatch = matchQuality * detected.normalizedMagnitude;

                    if (weightedMatch > bestMatch) {
                        bestMatch = weightedMatch;
                        bestWeight = detected.normalizedMagnitude;
                    }
                }
            });

            if (bestMatch > 0) {
                totalScore += bestMatch;
                matchedFreqs++;
                frequencyWeights += bestWeight;
            }
        });

        // Normalize score
        if (matchedFreqs === 0) return 0;

        // Base score on number of matched frequencies and their strength
        const matchRatio = matchedFreqs / expectedFreqs.length;
        const averageStrength = frequencyWeights / matchedFreqs;
        const rawScore = (totalScore / expectedFreqs.length) * matchRatio * averageStrength;

        // Apply chord-specific confidence threshold
        const minConfidence = pattern.minConfidence || 0.6;
        const adjustedScore = rawScore < minConfidence ? 0 : rawScore;

        return Math.min(1.0, adjustedScore);
    }

    updateConfidenceTracking(analysis) {
        const now = Date.now();

        if (analysis.bestMatch && analysis.confidence > this.confidenceThreshold) {
            // Update current detection
            const previousChord = this.currentChord;
            this.currentChord = analysis.bestMatch;
            this.currentConfidence = analysis.confidence;

            // Track detection timing
            if (previousChord !== this.currentChord) {
                this.detectionStartTime = now;
                if (this.onChordChanged) {
                    this.onChordChanged(this.currentChord, this.currentConfidence, previousChord);
                }
            }

            // Update confidence callback
            if (this.onConfidenceUpdate) {
                this.onConfidenceUpdate(this.currentConfidence, this.currentChord);
            }

        } else {
            // Decay current confidence if no strong detection
            this.currentConfidence *= this.chordDecayRate;

            if (this.currentConfidence < this.confidenceThreshold) {
                if (this.currentChord) {
                    const previousChord = this.currentChord;
                    this.currentChord = null;
                    this.detectionStartTime = null;

                    if (this.onChordChanged) {
                        this.onChordChanged(null, 0, previousChord);
                    }
                }
                this.currentConfidence = 0;
            }

            // Update confidence callback
            if (this.onConfidenceUpdate) {
                this.onConfidenceUpdate(this.currentConfidence, this.currentChord);
            }
        }

        // Maintain detection history
        this.chordHistory.push({
            timestamp: now,
            chord: this.currentChord,
            confidence: this.currentConfidence,
            analysis: analysis
        });

        // Keep history manageable
        if (this.chordHistory.length > 100) {
            this.chordHistory.shift();
        }
    }

    checkChordDetection(analysis) {
        const now = Date.now();

        // Check if chord has been held long enough for confirmed detection
        if (this.currentChord &&
            this.detectionStartTime &&
            (now - this.detectionStartTime) >= this.minDetectionTime &&
            this.currentConfidence > this.confidenceThreshold) {

            // Fire chord detected event
            if (this.onChordDetected) {
                this.onChordDetected({
                    chord: this.currentChord,
                    confidence: this.currentConfidence,
                    timestamp: now,
                    detectionDuration: now - this.detectionStartTime,
                    analysis: analysis
                });
            }

            // Reset detection timer to prevent multiple rapid fires
            this.detectionStartTime = now;
        }
    }

    // Public methods for chord detection management
    setConfidenceThreshold(threshold) {
        this.confidenceThreshold = Math.max(0.1, Math.min(1.0, threshold));
    }

    setMinDetectionTime(timeMs) {
        this.minDetectionTime = Math.max(100, timeMs);
    }

    getCurrentDetection() {
        return {
            chord: this.currentChord,
            confidence: this.currentConfidence,
            isStable: this.detectionStartTime &&
                     (Date.now() - this.detectionStartTime) >= this.minDetectionTime,
            detectionDuration: this.detectionStartTime ?
                              Date.now() - this.detectionStartTime : 0
        };
    }

    getRecentHistory(durationMs = 5000) {
        const cutoffTime = Date.now() - durationMs;
        return this.chordHistory.filter(entry => entry.timestamp >= cutoffTime);
    }

    // Analysis methods for different practice modes
    analyzeProgressionMatch(expectedProgression, windowMs = 10000) {
        const recentHistory = this.getRecentHistory(windowMs);
        const detectedChords = this.extractChordSequence(recentHistory);

        return this.compareProgressions(expectedProgression, detectedChords);
    }

    extractChordSequence(history, minDurationMs = 1000) {
        const chordSequence = [];
        let currentChord = null;
        let chordStartTime = null;
        let chordConfidences = [];

        history.forEach(entry => {
            if (entry.chord !== currentChord) {
                // Finalize previous chord if it was held long enough
                if (currentChord && chordStartTime &&
                    (entry.timestamp - chordStartTime) >= minDurationMs) {

                    chordSequence.push({
                        chord: currentChord,
                        startTime: chordStartTime,
                        endTime: entry.timestamp,
                        duration: entry.timestamp - chordStartTime,
                        averageConfidence: chordConfidences.reduce((a, b) => a + b, 0) / chordConfidences.length
                    });
                }

                // Start new chord tracking
                currentChord = entry.chord;
                chordStartTime = entry.chord ? entry.timestamp : null;
                chordConfidences = entry.chord ? [entry.confidence] : [];
            } else if (entry.chord) {
                chordConfidences.push(entry.confidence);
            }
        });

        return chordSequence;
    }

    compareProgressions(expected, detected) {
        const analysis = {
            expectedChords: expected,
            detectedChords: detected.map(d => d.chord),
            matches: 0,
            totalExpected: expected.length,
            accuracy: 0,
            timing: [],
            issues: []
        };

        // Simple sequence matching
        let expectedIndex = 0;
        detected.forEach((detectedChord, detectedIndex) => {
            if (expectedIndex < expected.length &&
                detectedChord.chord === expected[expectedIndex]) {

                analysis.matches++;
                analysis.timing.push({
                    expectedIndex,
                    detectedIndex,
                    chord: detectedChord.chord,
                    confidence: detectedChord.averageConfidence,
                    duration: detectedChord.duration
                });
                expectedIndex++;
            }
        });

        analysis.accuracy = analysis.matches / analysis.totalExpected;

        // Identify issues
        if (analysis.accuracy < 1.0) {
            analysis.issues.push(`Only ${analysis.matches}/${analysis.totalExpected} chords matched`);
        }

        return analysis;
    }

    // Debug and diagnostic methods
    getDetectionDiagnostics() {
        const recentHistory = this.getRecentHistory(5000);

        return {
            currentState: this.getCurrentDetection(),
            recentDetections: recentHistory.length,
            averageConfidence: recentHistory.length > 0 ?
                recentHistory.reduce((sum, h) => sum + h.confidence, 0) / recentHistory.length : 0,
            uniqueChords: [...new Set(recentHistory.map(h => h.chord).filter(c => c))],
            confidenceThreshold: this.confidenceThreshold,
            isActive: this.isActive
        };
    }
}

// Create global instance (initialized with audio engine in app.js)
window.ChordDetector = ChordDetector;