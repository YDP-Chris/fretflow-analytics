// Local storage management for FretFlow Analytics
// Handles all data persistence using browser localStorage

class StorageManager {
    constructor() {
        this.storageKey = 'fretflow_analytics';
        this.maxSessions = 1000; // Prevent localStorage overflow
        this.initializeStorage();
    }

    initializeStorage() {
        const existingData = this.loadData();
        if (!existingData) {
            this.saveData({
                sessions: [],
                settings: this.getDefaultSettings(),
                statistics: this.getDefaultStatistics(),
                version: '1.0.0',
                createdAt: new Date().toISOString()
            });
        }
    }

    getDefaultSettings() {
        return {
            microphoneSensitivity: 1.0,
            confidenceThreshold: 0.7,
            autoSessionStart: false,
            soundFeedback: true,
            preferredTempo: 120,
            lastPracticeMode: 'free-play'
        };
    }

    getDefaultStatistics() {
        return {
            totalSessions: 0,
            totalPracticeTime: 0,
            totalChordsPlayed: 0,
            averageAccuracy: 0,
            longestStreak: 0,
            favoriteChord: null,
            weakestChord: null,
            lastPracticeDate: null
        };
    }

    loadData() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error loading data from localStorage:', error);
            return null;
        }
    }

    saveData(data) {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Error saving data to localStorage:', error);
            return false;
        }
    }

    // Session management
    saveSession(sessionData) {
        const data = this.loadData();
        if (!data) return false;

        const session = {
            id: this.generateSessionId(),
            timestamp: new Date().toISOString(),
            ...sessionData
        };

        data.sessions.unshift(session); // Add to beginning

        // Maintain max sessions limit
        if (data.sessions.length > this.maxSessions) {
            data.sessions = data.sessions.slice(0, this.maxSessions);
        }

        // Update statistics
        this.updateStatistics(data, session);

        return this.saveData(data);
    }

    getSessions(limit = null) {
        const data = this.loadData();
        if (!data || !data.sessions) return [];

        return limit ? data.sessions.slice(0, limit) : data.sessions;
    }

    getSession(sessionId) {
        const data = this.loadData();
        if (!data || !data.sessions) return null;

        return data.sessions.find(session => session.id === sessionId);
    }

    deleteSession(sessionId) {
        const data = this.loadData();
        if (!data || !data.sessions) return false;

        data.sessions = data.sessions.filter(session => session.id !== sessionId);
        return this.saveData(data);
    }

    // Settings management
    getSettings() {
        const data = this.loadData();
        return data ? { ...this.getDefaultSettings(), ...data.settings } : this.getDefaultSettings();
    }

    updateSetting(key, value) {
        const data = this.loadData();
        if (!data) return false;

        data.settings = data.settings || {};
        data.settings[key] = value;

        return this.saveData(data);
    }

    updateSettings(newSettings) {
        const data = this.loadData();
        if (!data) return false;

        data.settings = { ...this.getDefaultSettings(), ...data.settings, ...newSettings };
        return this.saveData(data);
    }

    // Statistics management
    getStatistics() {
        const data = this.loadData();
        return data ? { ...this.getDefaultStatistics(), ...data.statistics } : this.getDefaultStatistics();
    }

    updateStatistics(data, newSession) {
        if (!data.statistics) {
            data.statistics = this.getDefaultStatistics();
        }

        const stats = data.statistics;

        // Update counters
        stats.totalSessions += 1;
        stats.totalPracticeTime += newSession.duration || 0;
        stats.totalChordsPlayed += newSession.chordEvents?.length || 0;

        // Update accuracy (weighted average)
        if (newSession.accuracy !== undefined) {
            const totalWeight = stats.totalSessions;
            stats.averageAccuracy = ((stats.averageAccuracy * (totalWeight - 1)) + newSession.accuracy) / totalWeight;
        }

        // Update streaks
        if (newSession.maxStreak && newSession.maxStreak > stats.longestStreak) {
            stats.longestStreak = newSession.maxStreak;
        }

        // Update chord statistics
        this.updateChordStatistics(stats, newSession.chordEvents || []);

        // Update last practice date
        stats.lastPracticeDate = newSession.timestamp;
    }

    updateChordStatistics(stats, chordEvents) {
        const chordAccuracies = {};

        chordEvents.forEach(event => {
            if (!chordAccuracies[event.chord]) {
                chordAccuracies[event.chord] = [];
            }
            chordAccuracies[event.chord].push(event.confidence || 0);
        });

        // Calculate average accuracy per chord
        const chordAvgs = {};
        Object.keys(chordAccuracies).forEach(chord => {
            const accuracies = chordAccuracies[chord];
            chordAvgs[chord] = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
        });

        // Find favorite and weakest chord
        const sortedChords = Object.entries(chordAvgs).sort((a, b) => b[1] - a[1]);
        if (sortedChords.length > 0) {
            stats.favoriteChord = sortedChords[0][0];
            stats.weakestChord = sortedChords[sortedChords.length - 1][0];
        }
    }

    // Analytics queries
    getAccuracyTrend(days = 30) {
        const sessions = this.getSessions();
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        return sessions
            .filter(session => new Date(session.timestamp) >= cutoffDate)
            .reverse()
            .map(session => ({
                date: new Date(session.timestamp).toISOString().split('T')[0],
                accuracy: session.accuracy || 0
            }));
    }

    getPracticeTimeTrend(days = 30) {
        const sessions = this.getSessions();
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        const dailyTime = {};
        sessions
            .filter(session => new Date(session.timestamp) >= cutoffDate)
            .forEach(session => {
                const date = new Date(session.timestamp).toISOString().split('T')[0];
                dailyTime[date] = (dailyTime[date] || 0) + (session.duration || 0);
            });

        return Object.entries(dailyTime)
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([date, time]) => ({
                date,
                time: Math.round(time / 60000) // Convert to minutes
            }));
    }

    getChordMastery() {
        const sessions = this.getSessions();
        const chordStats = {};

        sessions.forEach(session => {
            if (session.chordEvents) {
                session.chordEvents.forEach(event => {
                    if (!chordStats[event.chord]) {
                        chordStats[event.chord] = {
                            count: 0,
                            totalConfidence: 0,
                            averageConfidence: 0
                        };
                    }
                    chordStats[event.chord].count++;
                    chordStats[event.chord].totalConfidence += event.confidence || 0;
                });
            }
        });

        // Calculate averages
        Object.keys(chordStats).forEach(chord => {
            const stats = chordStats[chord];
            stats.averageConfidence = stats.totalConfidence / stats.count;
        });

        return chordStats;
    }

    // Data export/import
    exportData() {
        const data = this.loadData();
        if (!data) return null;

        return {
            ...data,
            exportedAt: new Date().toISOString(),
            version: '1.0.0'
        };
    }

    importData(importData) {
        try {
            // Validate import data structure
            if (!importData || typeof importData !== 'object') {
                throw new Error('Invalid import data format');
            }

            // Merge with existing data if needed
            const existingData = this.loadData();
            const mergedData = {
                sessions: importData.sessions || [],
                settings: { ...this.getDefaultSettings(), ...(importData.settings || {}) },
                statistics: { ...this.getDefaultStatistics(), ...(importData.statistics || {}) },
                version: '1.0.0',
                importedAt: new Date().toISOString()
            };

            return this.saveData(mergedData);
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }

    clearAllData() {
        try {
            localStorage.removeItem(this.storageKey);
            this.initializeStorage();
            return true;
        } catch (error) {
            console.error('Error clearing data:', error);
            return false;
        }
    }

    generateSessionId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Storage usage info
    getStorageInfo() {
        try {
            const data = JSON.stringify(this.loadData() || {});
            const sizeInBytes = new Blob([data]).size;
            const sizeInKB = Math.round(sizeInBytes / 1024 * 100) / 100;

            return {
                size: sizeInKB,
                sessions: this.getSessions().length,
                maxSessions: this.maxSessions,
                usage: Math.round((sizeInKB / 5120) * 100) // Assuming 5MB localStorage limit
            };
        } catch (error) {
            console.error('Error calculating storage usage:', error);
            return { size: 0, sessions: 0, maxSessions: this.maxSessions, usage: 0 };
        }
    }
}

// Create global instance
window.storageManager = new StorageManager();