// Audio engine for real-time microphone input and frequency analysis
// Handles Web Audio API operations, FFT analysis, and audio processing

class AudioEngine {
    constructor() {
        this.audioContext = null;
        this.microphone = null;
        this.analyser = null;
        this.dataArray = null;
        this.isInitialized = false;
        this.isListening = false;

        // Audio processing parameters
        this.fftSize = 4096;
        this.smoothingTimeConstant = 0.8;
        this.minDecibels = -90;
        this.maxDecibels = -10;

        // Callbacks
        this.onFrequencyData = null;
        this.onAudioLevel = null;
        this.onError = null;

        // Animation frame for continuous analysis
        this.animationFrameId = null;

        // Volume level tracking
        this.currentLevel = 0;
        this.peakLevel = 0;
        this.levelHistory = [];
    }

    async initialize() {
        if (this.isInitialized) {
            return true;
        }

        try {
            // Check for Web Audio API support
            if (!window.AudioContext && !window.webkitAudioContext) {
                throw new Error('Web Audio API not supported in this browser');
            }

            // Create audio context
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();

            // Resume audio context if suspended (required for some browsers)
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }

            this.isInitialized = true;
            console.log('Audio engine initialized successfully');
            return true;

        } catch (error) {
            console.error('Failed to initialize audio engine:', error);
            if (this.onError) {
                this.onError(error);
            }
            return false;
        }
    }

    async requestMicrophoneAccess() {
        if (!this.isInitialized) {
            throw new Error('Audio engine not initialized');
        }

        try {
            // Request microphone access with optimal settings for guitar
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false,
                    sampleRate: 44100
                }
            });

            // Create audio nodes
            this.microphone = this.audioContext.createMediaStreamSource(stream);
            this.analyser = this.audioContext.createAnalyser();

            // Configure analyser
            this.analyser.fftSize = this.fftSize;
            this.analyser.smoothingTimeConstant = this.smoothingTimeConstant;
            this.analyser.minDecibels = this.minDecibels;
            this.analyser.maxDecibels = this.maxDecibels;

            // Connect audio graph
            this.microphone.connect(this.analyser);

            // Create data array for frequency data
            const bufferLength = this.analyser.frequencyBinCount;
            this.dataArray = new Uint8Array(bufferLength);
            this.timeDataArray = new Uint8Array(bufferLength);

            console.log('Microphone access granted and audio pipeline established');
            return true;

        } catch (error) {
            console.error('Failed to access microphone:', error);

            let errorMessage = 'Microphone access failed';
            if (error.name === 'NotAllowedError') {
                errorMessage = 'Microphone permission denied. Please allow microphone access and try again.';
            } else if (error.name === 'NotFoundError') {
                errorMessage = 'No microphone found. Please connect a microphone and try again.';
            } else if (error.name === 'NotReadableError') {
                errorMessage = 'Microphone is being used by another application.';
            }

            if (this.onError) {
                this.onError(new Error(errorMessage));
            }
            return false;
        }
    }

    startListening() {
        if (!this.analyser || !this.dataArray) {
            console.error('Audio analysis not ready - call requestMicrophoneAccess first');
            return false;
        }

        this.isListening = true;
        this.analyzeAudio();
        console.log('Started audio analysis');
        return true;
    }

    stopListening() {
        this.isListening = false;
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
        console.log('Stopped audio analysis');
    }

    analyzeAudio() {
        if (!this.isListening) {
            return;
        }

        // Get frequency data
        this.analyser.getByteFrequencyData(this.dataArray);
        this.analyser.getByteTimeDomainData(this.timeDataArray);

        // Calculate audio level
        this.calculateAudioLevel();

        // Process frequency data
        const frequencyData = this.processFrequencyData();

        // Send data to callbacks
        if (this.onFrequencyData) {
            this.onFrequencyData(frequencyData);
        }

        if (this.onAudioLevel) {
            this.onAudioLevel(this.currentLevel);
        }

        // Schedule next analysis
        this.animationFrameId = requestAnimationFrame(() => this.analyzeAudio());
    }

    calculateAudioLevel() {
        let sum = 0;
        let peak = 0;

        for (let i = 0; i < this.timeDataArray.length; i++) {
            const value = Math.abs(this.timeDataArray[i] - 128);
            sum += value;
            if (value > peak) {
                peak = value;
            }
        }

        // Calculate RMS (Root Mean Square) for average level
        this.currentLevel = Math.sqrt(sum / this.timeDataArray.length) / 128;

        // Track peak level
        this.peakLevel = Math.max(this.peakLevel * 0.99, peak / 128);

        // Keep history for visualization
        this.levelHistory.push(this.currentLevel);
        if (this.levelHistory.length > 100) {
            this.levelHistory.shift();
        }
    }

    processFrequencyData() {
        const frequencyData = {
            raw: Array.from(this.dataArray),
            peaks: [],
            dominantFrequencies: [],
            spectralCentroid: 0,
            spectralRolloff: 0
        };

        // Find peaks in the frequency spectrum
        frequencyData.peaks = this.findPeaks(this.dataArray);

        // Convert peaks to frequencies
        frequencyData.dominantFrequencies = frequencyData.peaks.map(peak => ({
            frequency: this.binToFrequency(peak.bin),
            magnitude: peak.magnitude,
            normalizedMagnitude: peak.magnitude / 255
        }));

        // Calculate spectral features
        frequencyData.spectralCentroid = this.calculateSpectralCentroid();
        frequencyData.spectralRolloff = this.calculateSpectralRolloff();

        return frequencyData;
    }

    findPeaks(data, threshold = 30, minDistance = 10) {
        const peaks = [];

        for (let i = minDistance; i < data.length - minDistance; i++) {
            if (data[i] > threshold) {
                let isPeak = true;

                // Check if this is a local maximum
                for (let j = i - minDistance; j <= i + minDistance; j++) {
                    if (j !== i && data[j] >= data[i]) {
                        isPeak = false;
                        break;
                    }
                }

                if (isPeak) {
                    peaks.push({
                        bin: i,
                        magnitude: data[i]
                    });
                }
            }
        }

        // Sort by magnitude and return top peaks
        return peaks
            .sort((a, b) => b.magnitude - a.magnitude)
            .slice(0, 10); // Keep top 10 peaks
    }

    binToFrequency(bin) {
        return (bin * this.audioContext.sampleRate) / (2 * this.analyser.fftSize);
    }

    frequencyToBin(frequency) {
        return Math.round((frequency * 2 * this.analyser.fftSize) / this.audioContext.sampleRate);
    }

    calculateSpectralCentroid() {
        let weightedSum = 0;
        let magnitudeSum = 0;

        for (let i = 0; i < this.dataArray.length; i++) {
            const frequency = this.binToFrequency(i);
            const magnitude = this.dataArray[i];

            weightedSum += frequency * magnitude;
            magnitudeSum += magnitude;
        }

        return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
    }

    calculateSpectralRolloff(threshold = 0.85) {
        const totalEnergy = this.dataArray.reduce((sum, value) => sum + value * value, 0);
        const rolloffEnergy = totalEnergy * threshold;

        let cumulativeEnergy = 0;
        for (let i = 0; i < this.dataArray.length; i++) {
            cumulativeEnergy += this.dataArray[i] * this.dataArray[i];
            if (cumulativeEnergy >= rolloffEnergy) {
                return this.binToFrequency(i);
            }
        }

        return this.binToFrequency(this.dataArray.length - 1);
    }

    // Utility methods for frequency analysis in guitar range
    getFrequencyMagnitude(frequency, tolerance = 5) {
        const bin = this.frequencyToBin(frequency);
        const startBin = Math.max(0, this.frequencyToBin(frequency - tolerance));
        const endBin = Math.min(this.dataArray.length - 1, this.frequencyToBin(frequency + tolerance));

        let maxMagnitude = 0;
        for (let i = startBin; i <= endBin; i++) {
            maxMagnitude = Math.max(maxMagnitude, this.dataArray[i]);
        }

        return maxMagnitude;
    }

    getGuitarRangeSpectrum() {
        const guitarRange = {
            low: 80,    // E2 (low E string)
            high: 1000  // Harmonics up to 1kHz
        };

        const startBin = this.frequencyToBin(guitarRange.low);
        const endBin = this.frequencyToBin(guitarRange.high);

        return {
            frequencies: [],
            magnitudes: []
        };
    }

    // Cleanup
    destroy() {
        this.stopListening();

        if (this.microphone) {
            this.microphone.disconnect();
        }

        if (this.audioContext) {
            this.audioContext.close();
        }

        this.isInitialized = false;
        this.isListening = false;
        console.log('Audio engine destroyed');
    }

    // Settings
    updateSettings(settings) {
        if (settings.sensitivity !== undefined) {
            // Adjust gain (would need a gain node for real implementation)
            console.log('Sensitivity adjusted to:', settings.sensitivity);
        }

        if (settings.smoothing !== undefined && this.analyser) {
            this.analyser.smoothingTimeConstant = settings.smoothing;
        }
    }

    // Status getters
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            isListening: this.isListening,
            audioLevel: this.currentLevel,
            peakLevel: this.peakLevel,
            sampleRate: this.audioContext ? this.audioContext.sampleRate : 0
        };
    }

    // For waveform visualization
    getWaveformData() {
        if (!this.timeDataArray) return null;

        // Downsample for visualization (every 8th sample)
        const downsampled = [];
        for (let i = 0; i < this.timeDataArray.length; i += 8) {
            downsampled.push((this.timeDataArray[i] - 128) / 128);
        }

        return downsampled;
    }
}

// Create global instance
window.audioEngine = new AudioEngine();