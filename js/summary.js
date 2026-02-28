/**
 * MoodLens - Summary Page Module
 * Handles weekly summary generation, stats, and AI report
 */

const Summary = {
    currentWeekOffset: 0,

    async init() {
        this.bindEvents();
        this.updateWeekDisplay();
        await this.loadWeekData();
        await this.loadPastSummaries();
    },

    bindEvents() {
        const prevBtn = document.getElementById('prevWeekBtn');
        const nextBtn = document.getElementById('nextWeekBtn');
        const generateBtn = document.getElementById('generateSummaryBtn');

        if (prevBtn) prevBtn.addEventListener('click', () => {
            this.currentWeekOffset++;
            this.updateWeekDisplay();
            this.loadWeekData();
        });

        if (nextBtn) nextBtn.addEventListener('click', () => {
            if (this.currentWeekOffset > 0) {
                this.currentWeekOffset--;
                this.updateWeekDisplay();
                this.loadWeekData();
            }
        });

        if (generateBtn) generateBtn.addEventListener('click', () => this.generateReport());
    },

    getWeekDates() {
        const now = new Date();
        now.setDate(now.getDate() - this.currentWeekOffset * 7);
        const weekStart = App.getWeekStart(now);
        const weekEnd = App.getWeekEnd(weekStart);
        return { weekStart, weekEnd };
    },

    updateWeekDisplay() {
        const labelEl = document.getElementById('weekLabel');
        const rangeEl = document.getElementById('weekRange');
        const nextBtn = document.getElementById('nextWeekBtn');

        const { weekStart, weekEnd } = this.getWeekDates();

        if (labelEl) {
            labelEl.textContent = this.currentWeekOffset === 0 ? 'Tuan nay' : `${this.currentWeekOffset} tuan truoc`;
        }
        if (rangeEl) {
            rangeEl.textContent = `${App.formatDate(weekStart)} - ${App.formatDate(weekEnd)}`;
        }
        if (nextBtn) {
            nextBtn.disabled = this.currentWeekOffset === 0;
            nextBtn.style.opacity = this.currentWeekOffset === 0 ? '0.5' : '1';
        }
    },

    async loadWeekData() {
        const { weekStart, weekEnd } = this.getWeekDates();

        const photos = await MoodDB.getPhotosByDateRange(weekStart, weekEnd);
        const diaries = await MoodDB.getDiariesByDateRange(weekStart, weekEnd);

        this.updateWeekStats(photos, diaries);
        this.drawWeekChart(photos, diaries, weekStart);
        this.drawWeekDaysMood(photos, diaries, weekStart);
        await this.checkExistingSummary(weekStart);
    },

    updateWeekStats(photos, diaries) {
        const photoCountEl = document.getElementById('weekPhotoCount');
        const diaryCountEl = document.getElementById('weekDiaryCount');
        const dominantMoodEl = document.getElementById('weekDominantMood');
        const stressLevelEl = document.getElementById('weekStressLevel');

        if (photoCountEl) photoCountEl.textContent = photos.length;
        if (diaryCountEl) diaryCountEl.textContent = diaries.length;

        // Dominant emotion
        const counts = { happy: 0, neutral: 0, sad: 0, stressed: 0 };
        [...photos, ...diaries].forEach(e => {
            const emotion = e.emotion || e.mood || 'neutral';
            if (counts[emotion] !== undefined) counts[emotion]++;
        });

        let dominant = 'neutral';
        let maxCount = 0;
        Object.entries(counts).forEach(([em, count]) => {
            if (count > maxCount) { maxCount = count; dominant = em; }
        });

        if (dominantMoodEl) dominantMoodEl.textContent = App.getEmotionLabel(dominant);

        // Average stress
        const stressScores = [
            ...photos.map(p => p.stressScore || 30),
            ...diaries.map(d => d.stressLevel || 30),
        ];
        const avgStress = stressScores.length > 0
            ? Math.round(stressScores.reduce((a, b) => a + b, 0) / stressScores.length)
            : 0;

        if (stressLevelEl) {
            stressLevelEl.textContent = stressScores.length > 0 ? avgStress + '/100' : '--';
        }
    },

    drawWeekChart(photos, diaries, weekStart) {
        const allEntries = [...photos, ...diaries];
        const labels = [];
        const moodScores = [];
        const stressScores = [];
        const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

        for (let i = 0; i < 7; i++) {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            labels.push(dayNames[i]);

            const dayEntries = allEntries.filter(e => e.date === dateStr);
            if (dayEntries.length > 0) {
                const avgMood = dayEntries.reduce((sum, e) => {
                    return sum + MoodChart.emotionToScore(e.emotion || e.mood || 'neutral');
                }, 0) / dayEntries.length;
                const avgStress = dayEntries.reduce((sum, e) => {
                    return sum + (e.stressScore || e.stressLevel || 30);
                }, 0) / dayEntries.length;
                moodScores.push(Math.round(avgMood));
                stressScores.push(Math.round(avgStress));
            } else {
                moodScores.push(null);
                stressScores.push(null);
            }
        }

        MoodChart.drawLineChart('weekEmotionChart', {
            labels,
            datasets: [
                { label: 'Tam trang', data: moodScores, color: MoodChart.colors.happy },
                { label: 'Stress', data: stressScores, color: MoodChart.colors.stressed },
            ],
        }, { height: 300, maxValue: 100, minValue: 0 });
    },

    drawWeekDaysMood(photos, diaries, weekStart) {
        const container = document.getElementById('weekDaysMood');
        if (!container) return;

        const allEntries = [...photos, ...diaries];
        const dayNames = ['Thu 2', 'Thu 3', 'Thu 4', 'Thu 5', 'Thu 6', 'Thu 7', 'CN'];

        const html = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];

            const dayEntries = allEntries.filter(e => e.date === dateStr);
            let emoji = '<i class="fas fa-minus" style="color: var(--text-muted)"></i>';
            let label = '--';

            if (dayEntries.length > 0) {
                const counts = {};
                dayEntries.forEach(e => {
                    const em = e.emotion || e.mood || 'neutral';
                    counts[em] = (counts[em] || 0) + 1;
                });
                const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
                emoji = App.getEmotionEmoji(dominant);
                label = App.getEmotionLabel(dominant);
            }

            html.push(`
                <div class="day-mood">
                    <div class="day-name">${dayNames[i]}</div>
                    <div class="day-emoji">${emoji}</div>
                    <div class="day-label">${label}</div>
                </div>
            `);
        }

        container.innerHTML = html.join('');
    },

    async checkExistingSummary(weekStart) {
        const existing = await MoodDB.getSummaryByWeek(weekStart);
        const placeholder = document.getElementById('summaryPlaceholder');
        const report = document.getElementById('summaryReport');
        const loading = document.getElementById('summaryLoading');

        if (existing) {
            if (placeholder) placeholder.style.display = 'none';
            if (loading) loading.style.display = 'none';
            if (report) report.style.display = 'block';
            this.displayReport(existing);
        } else {
            if (placeholder) placeholder.style.display = 'block';
            if (loading) loading.style.display = 'none';
            if (report) report.style.display = 'none';
        }
    },

    async generateReport() {
        const { weekStart, weekEnd } = this.getWeekDates();

        const photos = await MoodDB.getPhotosByDateRange(weekStart, weekEnd);
        const diaries = await MoodDB.getDiariesByDateRange(weekStart, weekEnd);

        if (photos.length === 0 && diaries.length === 0) {
            App.showToast('Chua co du lieu trong tuan nay de tao bao cao', 'error');
            return;
        }

        const placeholder = document.getElementById('summaryPlaceholder');
        const loading = document.getElementById('summaryLoading');
        const report = document.getElementById('summaryReport');
        const progress = document.getElementById('summaryProgress');
        const progressText = document.getElementById('summaryProgressText');

        if (placeholder) placeholder.style.display = 'none';
        if (loading) loading.style.display = 'block';
        if (report) report.style.display = 'none';

        // Animate progress bar
        let pct = 0;
        const progressInterval = setInterval(() => {
            pct += Math.random() * 15;
            if (pct > 90) pct = 90;
            if (progress) progress.style.width = pct + '%';
            if (progressText) progressText.textContent = Math.round(pct) + '%';
        }, 400);

        // Generate AI summary
        const summaryData = await App.generateWeeklySummary(photos, diaries);
        summaryData.weekStart = weekStart;
        summaryData.weekEnd = weekEnd;

        clearInterval(progressInterval);
        if (progress) progress.style.width = '100%';
        if (progressText) progressText.textContent = '100%';

        // Save to DB
        try {
            await MoodDB.saveSummary(summaryData);
        } catch (err) {
            // Ignore duplicate errors
        }

        setTimeout(() => {
            if (loading) loading.style.display = 'none';
            if (report) report.style.display = 'block';
            this.displayReport(summaryData);
            this.loadPastSummaries();
            App.showToast('Da tao bao cao AI thanh cong!', 'success');
        }, 500);
    },

    displayReport(data) {
        // Overall score circle
        const scoreEl = document.getElementById('overallScore');
        const fillCircle = document.getElementById('scoreFillCircle');
        const descEl = document.getElementById('overallDescription');

        if (scoreEl) scoreEl.textContent = data.mentalScore;
        if (fillCircle) {
            const circumference = 2 * Math.PI * 54; // r=54
            const offset = circumference - (data.mentalScore / 100) * circumference;
            fillCircle.style.strokeDashoffset = offset;

            if (data.mentalScore >= 70) fillCircle.style.stroke = '#00b894';
            else if (data.mentalScore >= 45) fillCircle.style.stroke = '#fdcb6e';
            else fillCircle.style.stroke = '#e17055';
        }
        if (descEl) descEl.innerHTML = `<p>${data.description}</p>`;

        // Emotion summary
        const emotionSummary = document.getElementById('emotionSummaryContent');
        if (emotionSummary) emotionSummary.innerHTML = `<p style="color: var(--text-secondary); line-height: 1.7;">${data.emotionSummary}</p>`;

        // Stress analysis
        const stressAnalysis = document.getElementById('stressAnalysisContent');
        if (stressAnalysis) stressAnalysis.innerHTML = `<p style="color: var(--text-secondary); line-height: 1.7;">${data.stressAnalysis}</p>`;

        // Insights
        const insightsList = document.getElementById('insightsList');
        if (insightsList) {
            insightsList.innerHTML = data.insights.map(insight => `
                <div class="insight-item">
                    <i class="fas fa-circle-info"></i>
                    <span class="insight-text">${insight}</span>
                </div>
            `).join('');
        }

        // Recommendations
        const recList = document.getElementById('recommendationsList');
        if (recList) {
            recList.innerHTML = data.recommendations.map(rec => `
                <div class="recommendation-item">
                    <i class="fas fa-hand-holding-heart"></i>
                    <span class="recommendation-text">${rec}</span>
                </div>
            `).join('');
        }
    },

    async loadPastSummaries() {
        const container = document.getElementById('pastSummariesList');
        if (!container) return;

        const summaries = await MoodDB.getAllSummaries();
        summaries.sort((a, b) => (b.weekStart || '').localeCompare(a.weekStart || ''));

        if (summaries.length === 0) {
            container.innerHTML = `
                <div class="no-data-placeholder">
                    <i class="fas fa-archive"></i>
                    <p>Chua co bao cao nao truoc do</p>
                </div>
            `;
            return;
        }

        container.innerHTML = summaries.map(s => `
            <div class="past-summary-item">
                <div class="past-summary-info">
                    <h4>Tuan ${App.formatDate(s.weekStart)} - ${App.formatDate(s.weekEnd)}</h4>
                    <p>${s.totalPhotos || 0} anh, ${s.totalDiaries || 0} nhat ky</p>
                </div>
                <div class="past-summary-score">${s.mentalScore}/100</div>
            </div>
        `).join('');
    },
};

document.addEventListener('DOMContentLoaded', () => {
    Summary.init();
});
