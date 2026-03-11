// Session management for practice tracking and analytics
// Handles session state, timing, and data collection

class SessionManager {
    constructor(chordDetector, storageManager) {
        this.chordDetector = chordDetector;
        this.storageManager = storageManager;

        // Session state
        this.isActive = false;
        this.startTime = null;
        this.endTime = null;
        this.currentSessionData = null;

        // Practice mode configuration
        this.practiceMode = 'free-play';
        this.progressionTarget = null;
        this.progressionProgress = [];

        // Real-time tracking
        this.chordEvents = [];
        this.currentStreak = 0;
        this.maxStreak = 0;
        this.totalChords = 0;
        this.accuracySum = 0;

        // Timing tracking
        this.lastChordTime = null;
        this.chordDurations = [];

        // Callbacks
        this.onSessionStart = null;
        this.onSessionEnd = null;
        this.onStatsUpdate = null;
        this.onProgressionUpdate = null;

        this.setupChordDetectorCallbacks();
    }

    setupChordDetectorCallbacks() {
        // Handle chord detection events
        this.chordDetector.onChordDetected = (detection) => {
            if (this.isActive) {
                this.handleChordDetected(detection);
            }
        };

        this.chordDetector.onChordChanged = (newChord, confidence, previousChord) => {
            if (this.isActive) {
                this.handleChordChanged(newChord, confidence, previousChord);
            }
        };

        this.chordDetector.onConfidenceUpdate = (confidence, chord) => {
            if (this.isActive) {
                this.handleConfidenceUpdate(confidence, chord);
            }
        };
    }

    // Session lifecycle
    startSession(mode = 'free-play', progressionName = null) {
        if (this.isActive) {
            this.endSession();
        }

        this.isActive = true;
        this.startTime = Date.now();
        this.practiceMode = mode;

        // Initialize session data
        this.currentSessionData = {
            mode: mode,
            progression: progressionName,
            startTime: this.startTime,
            chordEvents: [],
            stats: {
                totalChords: 0,
                averageAccuracy: 0,
                currentStreak: 0,
                maxStreak: 0,
                uniqueChords: new Set(),
                chordAccuracies: {}
            }
        };

        // Reset tracking variables
        this.chordEvents = [];
        this.currentStreak = 0;
        this.maxStreak = 0;
        this.totalChords = 0;
        this.accuracySum = 0;
        this.lastChordTime = null;
        this.chordDurations = [];
        this.progressionProgress = [];

        // Setup progression tracking if needed
        if (mode === 'progression-practice' && progressionName && PROGRESSIONS[progressionName]) {
            this.progressionTarget = PROGRESSIONS[progressionName];
            this.initializeProgressionTracking();
        }

        // Start chord detector
        this.chordDetector.start();

        console.log(`Session started: ${mode}${progressionName ? ` - ${progressionName}` : ''}`);

        if (this.onSessionStart) {
            this.onSessionStart(this.currentSessionData);
        }

        return this.currentSessionData;
    }

    endSession() {
        if (!this.isActive) {
            return null;
        }

        this.isActive = false;
        this.endTime = Date.now();

        // Stop chord detector
        this.chordDetector.stop();

        // Finalize session data
        const duration = this.endTime - this.startTime;
        const sessionResult = this.finalizeSessionData(duration);

        // Save to storage
        this.storageManager.saveSession(sessionResult);

        console.log('Session ended:', sessionResult);

        if (this.onSessionEnd) {
            this.onSessionEnd(sessionResult);
        }

        // Reset state
        this.currentSessionData = null;
        this.progressionTarget = null;
        this.progressionProgress = [];

        return sessionResult;
    }

    // Chord detection event handlers
    handleChordDetected(detection) {
        const now = Date.now();

        // Record chord event
        const chordEvent = {
            timestamp: now,
            chord: detection.chord,
            confidence: detection.confidence,
            detectionDuration: detection.detectionDuration
        };

        this.chordEvents.push(chordEvent);
        this.totalChords++;

        // Update streak tracking
        this.updateStreakTracking(detection);

        // Update accuracy tracking
        this.updateAccuracyTracking(detection);

        // Update timing tracking
        this.updateTimingTracking(now);

        // Handle progression-specific logic
        if (this.practiceMode === 'progression-practice' && this.progressionTarget) {
            this.updateProgressionTracking(detection);
        }

        // Update session stats
        this.updateSessionStats();
    }

    handleChordChanged(newChord, confidence, previousChord) {
        // Handle chord transitions for timing analysis
        if (previousChord && newChord && this.lastChordTime) {
            const transitionTime = Date.now() - this.lastChordTime;
            this.chordDurations.push({
                from: previousChord,
                to: newChord,
                duration: transitionTime,
                timestamp: Date.now()
            });
        }

        if (newChord) {
            this.lastChordTime = Date.now();
        }
    }

    handleConfidenceUpdate(confidence, chord) {
        // Real-time confidence updates can be used for UI feedback
        // This doesn't affect session data but can trigger UI updates
        if (this.onStatsUpdate) {
            this.onStatsUpdate({
                currentChord: chord,
                currentConfidence: confidence,
                totalChords: this.totalChords,
                currentStreak: this.currentStreak,
                averageAccuracy: this.totalChords > 0 ? this.accuracySum / this.totalChords : 0
            });
        }
    }

    // Tracking updates
    updateStreakTracking(detection) {
        const confidenceThreshold = 0.8; // High confidence for streak

        if (detection.confidence >= confidenceThreshold) {
            this.currentStreak++;
            if (this.currentStreak > this.maxStreak) {
                this.maxStreak = this.currentStreak;
            }
        } else {
            this.currentStreak = 0;
        }
    }

    updateAccuracyTracking(detection) {
        this.accuracySum += detection.confidence;

        // Track per-chord accuracy
        if (!this.currentSessionData.stats.chordAccuracies[detection.chord]) {
            this.currentSessionData.stats.chordAccuracies[detection.chord] = [];
        }
        this.currentSessionData.stats.chordAccuracies[detection.chord].push(detection.confidence);
    }

    updateTimingTracking(timestamp) {
        if (this.lastChordTime) {
            const chordDuration = timestamp - this.lastChordTime;
            this.chordDurations.push({
                chord: this.chordDetector.currentChord,
                duration: chordDuration,
                timestamp: timestamp
            });
        }
        this.lastChordTime = timestamp;
    }

    updateProgressionTracking(detection) {
        if (!this.progressionTarget) return;

        const expectedChords = this.progressionTarget.chords;
        const currentStep = this.progressionProgress.length;

        if (currentStep < expectedChords.length) {
            const expectedChord = expectedChords[currentStep];

            if (detection.chord === expectedChord) {
                // Correct chord detected
                this.progressionProgress.push({
                    step: currentStep,
                    expectedChord: expectedChord,
                    detectedChord: detection.chord,
                    confidence: detection.confidence,
                    timestamp: detection.timestamp,
                    correct: true
                });

                // Check if progression is complete
                if (this.progressionProgress.length === expectedChords.length) {
                    this.handleProgressionComplete();
                }

                if (this.onProgressionUpdate) {
                    this.onProgressionUpdate(this.progressionProgress, expectedChords);
                }
            }
        }
    }

    handleProgressionComplete() {
        const progressionTime = Date.now() - this.progressionProgress[0].timestamp;
        const averageConfidence = this.progressionProgress.reduce((sum, step) => sum + step.confidence, 0) / this.progressionProgress.length;

        console.log(`Progression completed in ${progressionTime}ms with ${averageConfidence.toFixed(2)} average confidence`);

        // Reset for next progression attempt
        setTimeout(() => {
            this.progressionProgress = [];
            if (this.onProgressionUpdate) {
                this.onProgressionUpdate(this.progressionProgress, this.progressionTarget.chords);
            }
        }, 2000); // 2 second pause before reset
    }

    updateSessionStats() {
        if (!this.currentSessionData) return;

        // Update live session statistics
        this.currentSessionData.stats = {
            totalChords: this.totalChords,
            averageAccuracy: this.totalChords > 0 ? this.accuracySum / this.totalChords : 0,
            currentStreak: this.currentStreak,
            maxStreak: this.maxStreak,
            uniqueChords: new Set(this.chordEvents.map(e => e.chord)),
            chordAccuracies: { ...this.currentSessionData.stats.chordAccuracies }
        };

        // Calculate session duration
        const sessionDuration = Date.now() - this.startTime;
        this.currentSessionData.duration = sessionDuration;
    }

    finalizeSessionData(duration) {
        const finalStats = this.currentSessionData.stats;

        // Calculate additional metrics
        const chordAccuracies = finalStats.chordAccuracies;
        const chordMasteries = {};
        Object.keys(chordAccuracies).forEach(chord => {
            const accuracies = chordAccuracies[chord];
            chordMasteries[chord] = {
                count: accuracies.length,
                averageAccuracy: accuracies.reduce((a, b) => a + b, 0) / accuracies.length,
                bestAccuracy: Math.max(...accuracies),
                consistency: this.calculateConsistency(accuracies)
            };
        });

        // Find best and worst performing chords
        const sortedMasteries = Object.entries(chordMasteries).sort((a, b) => b[1].averageAccuracy - a[1].averageAccuracy);
        const bestChord = sortedMasteries[0]?.[0] || null;
        const weakestChord = sortedMasteries[sortedMasteries.length - 1]?.[0] || null;

        // Calculate timing metrics
        const averageChordDuration = this.chordDurations.length > 0 ?
            this.chordDurations.reduce((sum, d) => sum + d.duration, 0) / this.chordDurations.length : 0;

        return {
            ...this.currentSessionData,
            endTime: this.endTime,
            duration: duration,
            chordEvents: this.chordEvents,
            accuracy: finalStats.averageAccuracy,
            maxStreak: finalStats.maxStreak,
            chordMasteries: chordMasteries,
            bestChord: bestChord,
            weakestChord: weakestChord,
            averageChordDuration: averageChordDuration,
            progressionResults: this.practiceMode === 'progression-practice' ? {
                target: this.progressionTarget?.name,
                completed: this.progressionProgress.length === this.progressionTarget?.chords.length,
                progress: this.progressionProgress
            } : null
        };
    }

    calculateConsistency(accuracies) {
        if (accuracies.length < 2) return 1.0;

        const mean = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
        const variance = accuracies.reduce((sum, acc) => sum + Math.pow(acc - mean, 2), 0) / accuracies.length;
        const standardDeviation = Math.sqrt(variance);

        // Consistency is inverse of coefficient of variation
        return mean > 0 ? Math.max(0, 1 - (standardDeviation / mean)) : 0;
    }

    // Progression tracking helpers
    initializeProgressionTracking() {
        this.progressionProgress = [];

        if (this.onProgressionUpdate) {
            this.onProgressionUpdate(this.progressionProgress, this.progressionTarget.chords);
        }
    }

    getCurrentProgressionStatus() {
        if (!this.progressionTarget) return null;

        return {
            target: this.progressionTarget,
            progress: this.progressionProgress,
            nextExpected: this.progressionProgress.length < this.progressionTarget.chords.length ?
                this.progressionTarget.chords[this.progressionProgress.length] : null,
            isComplete: this.progressionProgress.length === this.progressionTarget.chords.length
        };
    }

    // Session management helpers
    getSessionStats() {
        if (!this.isActive || !this.currentSessionData) {
            return null;
        }

        const duration = Date.now() - this.startTime;
        const stats = this.currentSessionData.stats;

        return {
            duration: duration,
            isActive: this.isActive,
            mode: this.practiceMode,
            totalChords: stats.totalChords,
            averageAccuracy: stats.averageAccuracy,
            currentStreak: stats.currentStreak,
            maxStreak: stats.maxStreak,
            uniqueChords: Array.from(stats.uniqueChords),
            progression: this.getCurrentProgressionStatus()
        };
    }

    isSessionActive() {
        return this.isActive;
    }

    getSessionDuration() {
        return this.isActive ? Date.now() - this.startTime : 0;
    }

    setPracticeMode(mode, progressionName = null) {
        this.practiceMode = mode;
        if (mode === 'progression-practice' && progressionName && PROGRESSIONS[progressionName]) {
            this.progressionTarget = PROGRESSIONS[progressionName];
            if (this.isActive) {
                this.initializeProgressionTracking();
            }
        }
    }
}

// Create global instance (initialized in app.js)
window.SessionManager = SessionManager;