// Analytics and data visualization for FretFlow practice data
// Handles Chart.js charts and data analysis

class AnalyticsManager {
    constructor(storageManager) {
        this.storageManager = storageManager;
        this.charts = {};
        this.isInitialized = false;
    }

    async initialize() {
        if (this.isInitialized) return;

        try {
            // Wait for Chart.js to be available
            if (typeof Chart === 'undefined') {
                throw new Error('Chart.js not loaded');
            }

            // Configure Chart.js defaults
            Chart.defaults.font.family = 'Inter';
            Chart.defaults.color = '#374151';
            Chart.defaults.font.size = 12;

            this.isInitialized = true;
            console.log('Analytics manager initialized');

            // Initial chart rendering
            this.renderAllCharts();
        } catch (error) {
            console.error('Failed to initialize analytics:', error);
        }
    }

    renderAllCharts() {
        this.renderAccuracyTrend();
        this.renderPracticeTime();
        this.renderChordMastery();
        this.renderSessionHistory();
    }

    renderAccuracyTrend() {
        const canvas = document.getElementById('accuracyChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const data = this.getAccuracyTrendData();

        // Destroy existing chart
        if (this.charts.accuracy) {
            this.charts.accuracy.destroy();
        }

        this.charts.accuracy = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.labels,
                datasets: [{
                    label: 'Accuracy %',
                    data: data.accuracy,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        cornerRadius: 8,
                        callbacks: {
                            label: (context) => `Accuracy: ${context.parsed.y.toFixed(1)}%`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            maxTicksLimit: 6
                        }
                    },
                    y: {
                        beginAtZero: true,
                        max: 100,
                        grid: {
                            color: 'rgba(156, 163, 175, 0.2)'
                        },
                        ticks: {
                            callback: (value) => `${value}%`
                        }
                    }
                },
                elements: {
                    point: {
                        hoverBackgroundColor: '#1d4ed8'
                    }
                }
            }
        });
    }

    renderPracticeTime() {
        const canvas = document.getElementById('practiceTimeChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const data = this.getPracticeTimeData();

        // Destroy existing chart
        if (this.charts.practiceTime) {
            this.charts.practiceTime.destroy();
        }

        this.charts.practiceTime = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.labels,
                datasets: [{
                    label: 'Minutes',
                    data: data.minutes,
                    backgroundColor: '#10b981',
                    borderRadius: 4,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        cornerRadius: 8,
                        callbacks: {
                            label: (context) => `Practice Time: ${context.parsed.y} minutes`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            maxTicksLimit: 7
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(156, 163, 175, 0.2)'
                        },
                        ticks: {
                            callback: (value) => `${value}m`
                        }
                    }
                }
            }
        });
    }

    renderChordMastery() {
        const canvas = document.getElementById('chordMasteryChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const data = this.getChordMasteryData();

        // Destroy existing chart
        if (this.charts.chordMastery) {
            this.charts.chordMastery.destroy();
        }

        this.charts.chordMastery = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: data.chords,
                datasets: [{
                    label: 'Mastery %',
                    data: data.mastery,
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    borderWidth: 2,
                    pointBackgroundColor: '#8b5cf6',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        cornerRadius: 8,
                        callbacks: {
                            label: (context) => `${context.label}: ${context.parsed.r.toFixed(1)}%`
                        }
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100,
                        grid: {
                            color: 'rgba(156, 163, 175, 0.2)'
                        },
                        angleLines: {
                            color: 'rgba(156, 163, 175, 0.2)'
                        },
                        ticks: {
                            display: false
                        },
                        pointLabels: {
                            font: {
                                size: 11
                            }
                        }
                    }
                }
            }
        });
    }

    renderSessionHistory() {
        const container = document.getElementById('sessionHistory');
        if (!container) return;

        const sessions = this.storageManager.getSessions(10); // Last 10 sessions

        if (sessions.length === 0) {
            container.innerHTML = `
                <div class="text-center text-gray-500 py-8">
                    <svg class="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                    </svg>
                    <p>No practice sessions yet</p>
                    <p class="text-sm mt-1">Start a session to see your progress here</p>
                </div>
            `;
            return;
        }

        container.innerHTML = sessions.map(session => {
            const date = new Date(session.timestamp).toLocaleDateString();
            const duration = Math.round(session.duration / 60000); // minutes
            const accuracy = session.accuracy ? Math.round(session.accuracy * 100) : 0;

            return `
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div class="flex-1">
                        <div class="flex items-center space-x-3">
                            <div class="w-2 h-2 rounded-full ${this.getAccuracyColor(accuracy)}"></div>
                            <div>
                                <div class="text-sm font-medium text-gray-900">${session.mode || 'Practice Session'}</div>
                                <div class="text-xs text-gray-500">${date} • ${duration}m</div>
                            </div>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-sm font-medium text-gray-900">${accuracy}%</div>
                        <div class="text-xs text-gray-500">${session.chordEvents?.length || 0} chords</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    getAccuracyColor(accuracy) {
        if (accuracy >= 80) return 'bg-green-400';
        if (accuracy >= 60) return 'bg-yellow-400';
        return 'bg-red-400';
    }

    // Data preparation methods
    getAccuracyTrendData() {
        const trend = this.storageManager.getAccuracyTrend(14); // Last 14 days

        if (trend.length === 0) {
            return {
                labels: ['No data'],
                accuracy: [0]
            };
        }

        return {
            labels: trend.map(point => {
                const date = new Date(point.date);
                return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            }),
            accuracy: trend.map(point => Math.round(point.accuracy * 100))
        };
    }

    getPracticeTimeData() {
        const trend = this.storageManager.getPracticeTimeTrend(7); // Last 7 days

        if (trend.length === 0) {
            return {
                labels: ['No data'],
                minutes: [0]
            };
        }

        return {
            labels: trend.map(point => {
                const date = new Date(point.date);
                return date.toLocaleDateString(undefined, { weekday: 'short' });
            }),
            minutes: trend.map(point => point.time)
        };
    }

    getChordMasteryData() {
        const mastery = this.storageManager.getChordMastery();
        const chordNames = Object.keys(CHORD_PATTERNS);

        const chords = [];
        const masteryValues = [];

        chordNames.forEach(chord => {
            chords.push(chord);
            if (mastery[chord]) {
                masteryValues.push(Math.round(mastery[chord].averageConfidence * 100));
            } else {
                masteryValues.push(0);
            }
        });

        if (chords.length === 0) {
            return {
                chords: ['C', 'G', 'D', 'Em', 'Am', 'F', 'A', 'E'],
                mastery: [0, 0, 0, 0, 0, 0, 0, 0]
            };
        }

        return {
            chords: chords,
            mastery: masteryValues
        };
    }

    // Analytics insights
    generateInsights() {
        const stats = this.storageManager.getStatistics();
        const sessions = this.storageManager.getSessions(10);
        const mastery = this.storageManager.getChordMastery();

        const insights = [];

        // Practice consistency
        if (sessions.length >= 3) {
            const recentSessions = sessions.slice(0, 7);
            const dates = [...new Set(recentSessions.map(s =>
                new Date(s.timestamp).toDateString()
            ))];

            if (dates.length >= 3) {
                insights.push({
                    type: 'positive',
                    text: `Great consistency! You've practiced on ${dates.length} different days this week.`
                });
            } else if (dates.length === 1) {
                insights.push({
                    type: 'suggestion',
                    text: 'Try to practice on multiple days for better skill retention.'
                });
            }
        }

        // Accuracy improvements
        if (sessions.length >= 5) {
            const recent = sessions.slice(0, 3);
            const older = sessions.slice(3, 6);

            const recentAvg = recent.reduce((sum, s) => sum + (s.accuracy || 0), 0) / recent.length;
            const olderAvg = older.reduce((sum, s) => sum + (s.accuracy || 0), 0) / older.length;

            const improvement = ((recentAvg - olderAvg) / olderAvg) * 100;

            if (improvement > 10) {
                insights.push({
                    type: 'positive',
                    text: `Your accuracy has improved by ${Math.round(improvement)}% in recent sessions!`
                });
            } else if (improvement < -10) {
                insights.push({
                    type: 'suggestion',
                    text: 'Your accuracy has dipped recently. Try slowing down and focusing on clean chord changes.'
                });
            }
        }

        // Chord-specific advice
        const sortedMastery = Object.entries(mastery)
            .sort((a, b) => a[1].averageConfidence - b[1].averageConfidence);

        if (sortedMastery.length > 0) {
            const weakest = sortedMastery[0];
            const strongest = sortedMastery[sortedMastery.length - 1];

            if (weakest[1].averageConfidence < 0.7) {
                insights.push({
                    type: 'suggestion',
                    text: `Focus on your ${weakest[0]} chord - it's your biggest opportunity for improvement.`
                });
            }

            if (strongest[1].averageConfidence > 0.9) {
                insights.push({
                    type: 'positive',
                    text: `You've mastered the ${strongest[0]} chord! Consider challenging yourself with new progressions.`
                });
            }
        }

        // Practice time recommendations
        const totalMinutes = Math.round(stats.totalPracticeTime / 60000);
        if (totalMinutes > 0) {
            const sessionsCount = stats.totalSessions;
            const avgSessionTime = totalMinutes / sessionsCount;

            if (avgSessionTime < 5) {
                insights.push({
                    type: 'suggestion',
                    text: 'Try extending your sessions to 10-15 minutes for better muscle memory development.'
                });
            } else if (avgSessionTime > 30) {
                insights.push({
                    type: 'suggestion',
                    text: 'Consider taking breaks during long sessions to maintain focus and avoid fatigue.'
                });
            }
        }

        return insights;
    }

    // Export data for external analysis
    exportChartData() {
        return {
            accuracyTrend: this.getAccuracyTrendData(),
            practiceTime: this.getPracticeTimeData(),
            chordMastery: this.getChordMasteryData(),
            insights: this.generateInsights(),
            exportedAt: new Date().toISOString()
        };
    }

    // Update charts with new data
    updateCharts() {
        if (!this.isInitialized) return;

        this.renderAllCharts();
    }

    // Cleanup
    destroy() {
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
        this.charts = {};
        this.isInitialized = false;
    }
}

// Create global instance (initialized in app.js)
window.AnalyticsManager = AnalyticsManager;