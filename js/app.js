// Main application controller for FretFlow Analytics
// Orchestrates all components and handles UI interactions

class FretFlowApp {
    constructor() {
        // Core components
        this.audioEngine = window.audioEngine;
        this.storageManager = window.storageManager;
        this.chordDetector = null;
        this.sessionManager = null;
        this.analyticsManager = null;

        // UI state
        this.isInitialized = false;
        this.currentView = 'permission'; // permission, main
        this.settings = {};

        // UI elements
        this.elements = {};

        // Visualization
        this.waveformCanvas = null;
        this.waveformCtx = null;
        this.animationFrameId = null;

        // Session timer
        this.sessionTimerInterval = null;
    }

    async initialize() {
        try {
            console.log('Initializing FretFlow Analytics...');

            // Check browser compatibility
            if (!this.checkBrowserCompatibility()) {
                this.showCompatibilityWarning();
                return;
            }

            // Cache DOM elements
            this.cacheElements();

            // Load settings
            this.loadSettings();

            // Initialize audio engine
            const audioInitialized = await this.audioEngine.initialize();
            if (!audioInitialized) {
                throw new Error('Failed to initialize audio engine');
            }

            // Create chord detector and session manager
            this.chordDetector = new ChordDetector(this.audioEngine);
            this.sessionManager = new SessionManager(this.chordDetector, this.storageManager);
            this.analyticsManager = new AnalyticsManager(this.storageManager);

            // Setup component callbacks
            this.setupCallbacks();

            // Initialize analytics
            await this.analyticsManager.initialize();

            // Setup event listeners
            this.setupEventListeners();

            // Setup waveform visualization
            this.setupWaveformVisualization();

            // Check if we need microphone permission
            this.showPermissionRequest();

            this.isInitialized = true;
            console.log('FretFlow Analytics initialized successfully');

        } catch (error) {
            console.error('Failed to initialize FretFlow Analytics:', error);
            this.showError('Failed to initialize application: ' + error.message);
        }
    }

    checkBrowserCompatibility() {
        // Check for required APIs
        const hasWebAudio = !!(window.AudioContext || window.webkitAudioContext);
        const hasGetUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        const hasCanvas = !!document.createElement('canvas').getContext;

        return hasWebAudio && hasGetUserMedia && hasCanvas;
    }

    showCompatibilityWarning() {
        const warning = document.getElementById('compatibilityWarning');
        if (warning) {
            warning.classList.remove('hidden');
        }
    }

    cacheElements() {
        this.elements = {
            // Main sections
            permissionRequest: document.getElementById('permissionRequest'),
            mainApp: document.getElementById('mainApp'),

            // Session controls
            sessionToggle: document.getElementById('sessionToggle'),
            sessionToggleText: document.getElementById('sessionToggleText'),
            sessionStatus: document.getElementById('sessionStatus'),
            sessionTimer: document.getElementById('sessionTimer'),
            practiceMode: document.getElementById('practiceMode'),

            // Real-time display
            currentChord: document.getElementById('currentChord'),
            confidenceBar: document.getElementById('confidenceBar'),
            confidenceText: document.getElementById('confidenceText'),
            inputLevel: document.getElementById('inputLevel'),
            inputLevelText: document.getElementById('inputLevelText'),
            waveform: document.getElementById('waveform'),

            // Progression tracking
            progressionTracker: document.getElementById('progressionTracker'),
            progressionSteps: document.getElementById('progressionSteps'),
            progressionStats: document.getElementById('progressionStats'),

            // Session stats
            sessionStats: document.getElementById('sessionStats'),
            sessionChords: document.getElementById('sessionChords'),
            sessionAccuracy: document.getElementById('sessionAccuracy'),
            sessionStreak: document.getElementById('sessionStreak'),
            sessionBest: document.getElementById('sessionBest'),

            // Settings
            settingsBtn: document.getElementById('settingsBtn'),
            settingsModal: document.getElementById('settingsModal'),
            closeSettings: document.getElementById('closeSettings'),
            sensitivitySlider: document.getElementById('sensitivitySlider'),
            confidenceSlider: document.getElementById('confidenceSlider'),
            autoSession: document.getElementById('autoSession'),
            soundFeedback: document.getElementById('soundFeedback'),

            // Data management
            exportData: document.getElementById('exportData'),
            clearData: document.getElementById('clearData'),

            // Permission request
            requestPermission: document.getElementById('requestPermission')
        };
    }

    loadSettings() {
        this.settings = this.storageManager.getSettings();
        this.applySettings();
    }

    applySettings() {
        // Apply settings to components
        if (this.chordDetector) {
            this.chordDetector.setConfidenceThreshold(this.settings.confidenceThreshold);
        }

        if (this.audioEngine) {
            this.audioEngine.updateSettings({
                sensitivity: this.settings.microphoneSensitivity,
                smoothing: 0.8
            });
        }

        // Apply to UI elements
        if (this.elements.sensitivitySlider) {
            this.elements.sensitivitySlider.value = this.settings.microphoneSensitivity;
        }
        if (this.elements.confidenceSlider) {
            this.elements.confidenceSlider.value = this.settings.confidenceThreshold;
        }
        if (this.elements.autoSession) {
            this.elements.autoSession.checked = this.settings.autoSessionStart;
        }
        if (this.elements.soundFeedback) {
            this.elements.soundFeedback.checked = this.settings.soundFeedback;
        }
        if (this.elements.practiceMode) {
            this.elements.practiceMode.value = this.settings.lastPracticeMode;
        }
    }

    setupCallbacks() {
        // Audio engine callbacks
        this.audioEngine.onAudioLevel = (level) => {
            this.updateInputLevel(level);
        };

        this.audioEngine.onError = (error) => {
            this.showError('Audio error: ' + error.message);
        };

        // Chord detector callbacks
        this.chordDetector.onChordDetected = (detection) => {
            this.handleChordDetected(detection);
        };

        this.chordDetector.onChordChanged = (newChord, confidence, previousChord) => {
            this.updateCurrentChord(newChord, confidence);
        };

        this.chordDetector.onConfidenceUpdate = (confidence, chord) => {
            this.updateConfidence(confidence, chord);
        };

        // Session manager callbacks
        this.sessionManager.onSessionStart = (sessionData) => {
            this.handleSessionStart(sessionData);
        };

        this.sessionManager.onSessionEnd = (sessionResult) => {
            this.handleSessionEnd(sessionResult);
        };

        this.sessionManager.onStatsUpdate = (stats) => {
            this.updateSessionStats(stats);
        };

        this.sessionManager.onProgressionUpdate = (progress, expectedChords) => {
            this.updateProgressionDisplay(progress, expectedChords);
        };
    }

    setupEventListeners() {
        // Permission request
        if (this.elements.requestPermission) {
            this.elements.requestPermission.addEventListener('click', () => {
                this.requestMicrophonePermission();
            });
        }

        // Session controls
        if (this.elements.sessionToggle) {
            this.elements.sessionToggle.addEventListener('click', () => {
                this.toggleSession();
            });
        }

        if (this.elements.practiceMode) {
            this.elements.practiceMode.addEventListener('change', (e) => {
                this.changePracticeMode(e.target.value);
            });
        }

        // Settings
        if (this.elements.settingsBtn) {
            this.elements.settingsBtn.addEventListener('click', () => {
                this.openSettings();
            });
        }

        if (this.elements.closeSettings) {
            this.elements.closeSettings.addEventListener('click', () => {
                this.closeSettings();
            });
        }

        // Settings controls
        if (this.elements.sensitivitySlider) {
            this.elements.sensitivitySlider.addEventListener('input', (e) => {
                this.updateSetting('microphoneSensitivity', parseFloat(e.target.value));
            });
        }

        if (this.elements.confidenceSlider) {
            this.elements.confidenceSlider.addEventListener('input', (e) => {
                this.updateSetting('confidenceThreshold', parseFloat(e.target.value));
            });
        }

        if (this.elements.autoSession) {
            this.elements.autoSession.addEventListener('change', (e) => {
                this.updateSetting('autoSessionStart', e.target.checked);
            });
        }

        if (this.elements.soundFeedback) {
            this.elements.soundFeedback.addEventListener('change', (e) => {
                this.updateSetting('soundFeedback', e.target.checked);
            });
        }

        // Data management
        if (this.elements.exportData) {
            this.elements.exportData.addEventListener('click', () => {
                this.exportUserData();
            });
        }

        if (this.elements.clearData) {
            this.elements.clearData.addEventListener('click', () => {
                this.confirmClearData();
            });
        }

        // Close settings modal on outside click
        if (this.elements.settingsModal) {
            this.elements.settingsModal.addEventListener('click', (e) => {
                if (e.target === this.elements.settingsModal) {
                    this.closeSettings();
                }
            });
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboard(e);
        });
    }

    setupWaveformVisualization() {
        if (!this.elements.waveform) return;

        this.waveformCanvas = this.elements.waveform;
        this.waveformCtx = this.waveformCanvas.getContext('2d');

        // Set canvas size
        this.resizeWaveformCanvas();

        // Handle resize
        window.addEventListener('resize', () => {
            this.resizeWaveformCanvas();
        });

        // Start visualization loop
        this.drawWaveform();
    }

    resizeWaveformCanvas() {
        if (!this.waveformCanvas) return;

        const rect = this.waveformCanvas.getBoundingClientRect();
        this.waveformCanvas.width = rect.width * window.devicePixelRatio;
        this.waveformCanvas.height = rect.height * window.devicePixelRatio;

        this.waveformCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.waveformCanvas.style.width = rect.width + 'px';
        this.waveformCanvas.style.height = rect.height + 'px';
    }

    drawWaveform() {
        if (!this.waveformCtx) return;

        const canvas = this.waveformCanvas;
        const ctx = this.waveformCtx;
        const width = canvas.width / window.devicePixelRatio;
        const height = canvas.height / window.devicePixelRatio;

        // Clear canvas
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, width, height);

        // Get waveform data
        const waveformData = this.audioEngine.getWaveformData();

        if (waveformData && waveformData.length > 0) {
            // Draw waveform
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 1;
            ctx.beginPath();

            const sliceWidth = width / waveformData.length;
            let x = 0;

            for (let i = 0; i < waveformData.length; i++) {
                const v = waveformData[i];
                const y = (v * height / 2) + (height / 2);

                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }

                x += sliceWidth;
            }

            ctx.stroke();
        }

        // Schedule next frame
        this.animationFrameId = requestAnimationFrame(() => this.drawWaveform());
    }

    // Permission handling
    showPermissionRequest() {
        if (this.elements.permissionRequest) {
            this.elements.permissionRequest.classList.remove('hidden');
        }
        if (this.elements.mainApp) {
            this.elements.mainApp.classList.add('hidden');
        }
        this.currentView = 'permission';
    }

    showMainApp() {
        if (this.elements.permissionRequest) {
            this.elements.permissionRequest.classList.add('hidden');
        }
        if (this.elements.mainApp) {
            this.elements.mainApp.classList.remove('hidden');
        }
        this.currentView = 'main';
    }

    async requestMicrophonePermission() {
        try {
            const success = await this.audioEngine.requestMicrophoneAccess();
            if (success) {
                this.showMainApp();
                // Load initial analytics data
                this.analyticsManager.updateCharts();
            } else {
                this.showError('Failed to access microphone. Please check your permissions and try again.');
            }
        } catch (error) {
            this.showError('Error requesting microphone access: ' + error.message);
        }
    }

    // Session management
    toggleSession() {
        if (this.sessionManager.isSessionActive()) {
            this.endSession();
        } else {
            this.startSession();
        }
    }

    startSession() {
        const mode = this.elements.practiceMode?.value || 'free-play';
        const progressionName = mode.startsWith('C-') || mode.startsWith('G-') || mode.startsWith('Am-') ? mode : null;
        const practiceMode = progressionName ? 'progression-practice' : 'free-play';

        const sessionData = this.sessionManager.startSession(practiceMode, progressionName);
        if (sessionData) {
            this.updateSetting('lastPracticeMode', mode);
        }
    }

    endSession() {
        this.sessionManager.endSession();
    }

    changePracticeMode(mode) {
        const progressionName = mode.startsWith('C-') || mode.startsWith('G-') || mode.startsWith('Am-') ? mode : null;
        const practiceMode = progressionName ? 'progression-practice' : 'free-play';

        this.sessionManager.setPracticeMode(practiceMode, progressionName);
        this.updateSetting('lastPracticeMode', mode);

        // Update UI based on mode
        this.updateProgressionVisibility(progressionName);
    }

    updateProgressionVisibility(progressionName) {
        if (this.elements.progressionTracker) {
            if (progressionName) {
                this.elements.progressionTracker.classList.remove('hidden');
                this.initializeProgressionUI(progressionName);
            } else {
                this.elements.progressionTracker.classList.add('hidden');
            }
        }
    }

    initializeProgressionUI(progressionName) {
        const progression = PROGRESSIONS[progressionName];
        if (!progression || !this.elements.progressionSteps) return;

        this.elements.progressionSteps.innerHTML = progression.chords.map((chord, index) => `
            <div class="flex items-center space-x-2">
                <div class="w-10 h-10 rounded-full border-2 border-gray-300 bg-white flex items-center justify-center text-sm font-medium text-gray-500" data-step="${index}">
                    ${chord}
                </div>
                ${index < progression.chords.length - 1 ? '<div class="w-8 h-0.5 bg-gray-300"></div>' : ''}
            </div>
        `).join('');

        if (this.elements.progressionStats) {
            this.elements.progressionStats.textContent = `Play the ${progression.name} progression`;
        }
    }

    // Event handlers
    handleSessionStart(sessionData) {
        // Update session button
        if (this.elements.sessionToggle) {
            this.elements.sessionToggle.classList.remove('bg-red-600', 'hover:bg-red-700');
            this.elements.sessionToggle.classList.add('bg-green-600', 'hover:bg-green-700', 'session-active');
        }
        if (this.elements.sessionToggleText) {
            this.elements.sessionToggleText.textContent = 'STOP';
        }
        if (this.elements.sessionStatus) {
            this.elements.sessionStatus.textContent = 'Recording...';
        }

        // Show session stats
        if (this.elements.sessionStats) {
            this.elements.sessionStats.classList.remove('hidden');
        }

        // Show progression tracker if needed
        const mode = this.elements.practiceMode?.value || 'free-play';
        this.updateProgressionVisibility(mode.includes('-') ? mode : null);

        // Start session timer
        this.startSessionTimer();

        console.log('Session started:', sessionData);
    }

    handleSessionEnd(sessionResult) {
        // Update session button
        if (this.elements.sessionToggle) {
            this.elements.sessionToggle.classList.remove('bg-green-600', 'hover:bg-green-700', 'session-active');
            this.elements.sessionToggle.classList.add('bg-red-600', 'hover:bg-red-700');
        }
        if (this.elements.sessionToggleText) {
            this.elements.sessionToggleText.textContent = 'START';
        }
        if (this.elements.sessionStatus) {
            this.elements.sessionStatus.textContent = 'Ready to start';
        }

        // Hide session stats
        if (this.elements.sessionStats) {
            this.elements.sessionStats.classList.add('hidden');
        }

        // Hide progression tracker
        if (this.elements.progressionTracker) {
            this.elements.progressionTracker.classList.add('hidden');
        }

        // Stop session timer
        this.stopSessionTimer();

        // Reset timer display
        if (this.elements.sessionTimer) {
            this.elements.sessionTimer.textContent = '00:00';
        }

        // Update analytics
        this.analyticsManager.updateCharts();

        console.log('Session ended:', sessionResult);
    }

    handleChordDetected(detection) {
        // Audio feedback if enabled
        if (this.settings.soundFeedback) {
            this.playChordFeedback(detection.confidence);
        }

        console.log('Chord detected:', detection);
    }

    updateCurrentChord(chord, confidence) {
        if (this.elements.currentChord) {
            this.elements.currentChord.textContent = chord || '-';
            this.elements.currentChord.classList.toggle('fade-in', !!chord);
        }
    }

    updateConfidence(confidence, chord) {
        const percentage = Math.round(confidence * 100);

        if (this.elements.confidenceBar) {
            this.elements.confidenceBar.style.width = percentage + '%';
        }

        if (this.elements.confidenceText) {
            this.elements.confidenceText.textContent = percentage + '%';
        }

        // Update confidence bar color based on level
        if (this.elements.confidenceBar) {
            this.elements.confidenceBar.className = 'h-full rounded-full confidence-bar transition-all duration-300';
            if (percentage >= 80) {
                this.elements.confidenceBar.classList.add('bg-green-400');
            } else if (percentage >= 60) {
                this.elements.confidenceBar.classList.add('bg-yellow-400');
            } else {
                this.elements.confidenceBar.classList.add('bg-red-400');
            }
        }
    }

    updateInputLevel(level) {
        const percentage = Math.min(100, Math.round(level * 100));

        if (this.elements.inputLevel) {
            this.elements.inputLevel.style.width = percentage + '%';
        }

        if (this.elements.inputLevelText) {
            this.elements.inputLevelText.textContent = percentage + '%';
        }
    }

    updateSessionStats(stats) {
        if (this.elements.sessionChords) {
            this.elements.sessionChords.textContent = stats.totalChords || 0;
        }

        if (this.elements.sessionAccuracy) {
            const accuracy = stats.averageAccuracy ? Math.round(stats.averageAccuracy * 100) : 0;
            this.elements.sessionAccuracy.textContent = accuracy + '%';
        }

        if (this.elements.sessionStreak) {
            this.elements.sessionStreak.textContent = stats.currentStreak || 0;
        }

        if (this.elements.sessionBest) {
            // Find the chord with highest accuracy in current session
            // This would need to be passed from session manager
            this.elements.sessionBest.textContent = '-'; // Placeholder
        }
    }

    updateProgressionDisplay(progress, expectedChords) {
        if (!this.elements.progressionSteps) return;

        const stepElements = this.elements.progressionSteps.querySelectorAll('[data-step]');

        stepElements.forEach((element, index) => {
            const isCompleted = index < progress.length;
            const isActive = index === progress.length;

            // Reset classes
            element.className = 'w-10 h-10 rounded-full border-2 flex items-center justify-center text-sm font-medium';

            if (isCompleted) {
                element.classList.add('border-green-500', 'bg-green-500', 'text-white');
            } else if (isActive) {
                element.classList.add('border-blue-500', 'bg-blue-50', 'text-blue-600');
            } else {
                element.classList.add('border-gray-300', 'bg-white', 'text-gray-500');
            }
        });

        // Update progression stats
        if (this.elements.progressionStats) {
            const completed = progress.length;
            const total = expectedChords.length;

            if (completed === total) {
                this.elements.progressionStats.textContent = 'Progression completed! 🎉';
            } else {
                const nextChord = expectedChords[completed];
                this.elements.progressionStats.textContent = `Next: ${nextChord} (${completed}/${total} completed)`;
            }
        }
    }

    // Timer management
    startSessionTimer() {
        this.stopSessionTimer(); // Clear any existing timer

        this.sessionTimerInterval = setInterval(() => {
            const duration = this.sessionManager.getSessionDuration();
            if (this.elements.sessionTimer) {
                this.elements.sessionTimer.textContent = this.formatDuration(duration);
            }
        }, 1000);
    }

    stopSessionTimer() {
        if (this.sessionTimerInterval) {
            clearInterval(this.sessionTimerInterval);
            this.sessionTimerInterval = null;
        }
    }

    formatDuration(milliseconds) {
        const totalSeconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    // Settings management
    openSettings() {
        if (this.elements.settingsModal) {
            this.elements.settingsModal.classList.remove('hidden');
        }
    }

    closeSettings() {
        if (this.elements.settingsModal) {
            this.elements.settingsModal.classList.add('hidden');
        }
    }

    updateSetting(key, value) {
        this.settings[key] = value;
        this.storageManager.updateSetting(key, value);

        // Apply setting immediately
        if (key === 'confidenceThreshold' && this.chordDetector) {
            this.chordDetector.setConfidenceThreshold(value);
        } else if (key === 'microphoneSensitivity' && this.audioEngine) {
            this.audioEngine.updateSettings({ sensitivity: value });
        }
    }

    // Data management
    exportUserData() {
        const data = this.storageManager.exportData();
        if (!data) {
            this.showError('No data to export');
            return;
        }

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `fretflow-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
        console.log('Data exported successfully');
    }

    confirmClearData() {
        if (confirm('Are you sure you want to clear all practice data? This action cannot be undone.')) {
            const success = this.storageManager.clearAllData();
            if (success) {
                this.analyticsManager.updateCharts();
                alert('All data cleared successfully');
            } else {
                this.showError('Failed to clear data');
            }
        }
    }

    // Audio feedback
    playChordFeedback(confidence) {
        // Simple audio feedback using Web Audio API
        if (!this.audioEngine.audioContext || !this.settings.soundFeedback) return;

        try {
            const ctx = this.audioEngine.audioContext;
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            // Frequency based on confidence (higher = better)
            oscillator.frequency.setValueAtTime(200 + (confidence * 200), ctx.currentTime);
            oscillator.type = 'sine';

            // Volume based on confidence
            gainNode.gain.setValueAtTime(0, ctx.currentTime);
            gainNode.gain.linearRampToValueAtTime(confidence * 0.1, ctx.currentTime + 0.01);
            gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);

            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + 0.1);
        } catch (error) {
            console.warn('Failed to play audio feedback:', error);
        }
    }

    // Keyboard shortcuts
    handleKeyboard(e) {
        // Only handle shortcuts when not in input fields
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

        switch (e.key.toLowerCase()) {
            case ' ': // Space to toggle session
                e.preventDefault();
                this.toggleSession();
                break;

            case 'escape': // Escape to close modals
                this.closeSettings();
                break;

            case 's': // S to open settings
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    this.openSettings();
                }
                break;
        }
    }

    // Error handling
    showError(message) {
        console.error(message);
        alert(message); // Simple error display - could be enhanced with toast notifications
    }

    // Cleanup
    destroy() {
        // Stop session timer
        this.stopSessionTimer();

        // Stop waveform animation
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }

        // Cleanup components
        if (this.analyticsManager) {
            this.analyticsManager.destroy();
        }

        if (this.audioEngine) {
            this.audioEngine.destroy();
        }

        console.log('FretFlow app destroyed');
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    const app = new FretFlowApp();
    await app.initialize();

    // Make app available globally for debugging
    window.fretFlowApp = app;
});