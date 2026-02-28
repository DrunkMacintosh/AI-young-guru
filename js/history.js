/**
 * MoodLens - History Page Module
 * Handles emotion charts, distribution, and timeline display
 */

const History = {
    currentRange: 7,
    currentType: 'photo',

    async init() {
        this.bindEvents();
        await this.loadData();
    },

    bindEvents() {
        // Time range buttons
        document.querySelectorAll('.time-range-buttons .btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.time-range-buttons .btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentRange = parseInt(btn.dataset.range);
                this.loadData();
            });
        });

        // Data type buttons
        document.querySelectorAll('.data-type-buttons .btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.data-type-buttons .btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentType = btn.dataset.type;
                this.loadData();
            });
        });
    },

    async loadData() {
        const startDate = App.getDateDaysAgo(this.currentRange - 1);
        const endDate = App.getToday();

        const photos = await MoodDB.getPhotosByDateRange(startDate, endDate);
        const diaries = await MoodDB.getDiariesByDateRange(startDate, endDate);

        let entries = [];
        if (this.currentType === 'photo') entries = photos;
        else if (this.currentType === 'diary') entries = diaries;
        else entries = [...photos, ...diaries];

        this.drawEmotionLineChart(entries, startDate);
        this.drawStressChart(entries, startDate);
        this.drawDistribution(entries);
        this.buildTimeline(entries);
    },

    drawEmotionLineChart(entries, startDate) {
        const canvas = document.getElementById('emotionLineChart');
        const placeholder = document.getElementById('chartPlaceholder');

        if (entries.length === 0) {
            if (canvas) canvas.style.display = 'none';
            if (placeholder) placeholder.style.display = 'flex';
            return;
        }

        if (canvas) canvas.style.display = 'block';
        if (placeholder) placeholder.style.display = 'none';

        const labels = [];
        const moodScores = [];

        for (let i = this.currentRange - 1; i >= 0; i--) {
            const date = App.getDateDaysAgo(i);
            labels.push(MoodChart.formatDateLabel(date));

            const dayEntries = entries.filter(e => e.date === date);
            if (dayEntries.length > 0) {
                const avgScore = dayEntries.reduce((sum, e) => {
                    return sum + MoodChart.emotionToScore(e.emotion || e.mood || 'neutral');
                }, 0) / dayEntries.length;
                moodScores.push(Math.round(avgScore));
            } else {
                moodScores.push(null);
            }
        }

        MoodChart.drawLineChart('emotionLineChart', {
            labels,
            datasets: [
                { label: 'Diem cam xuc', data: moodScores, color: MoodChart.colors.happy },
            ],
        }, { height: 350, maxValue: 100, minValue: 0 });
    },

    drawStressChart(entries, startDate) {
        const labels = [];
        const stressValues = [];

        for (let i = this.currentRange - 1; i >= 0; i--) {
            const date = App.getDateDaysAgo(i);
            labels.push(MoodChart.formatDateLabel(date));

            const dayEntries = entries.filter(e => e.date === date);
            if (dayEntries.length > 0) {
                const avgStress = dayEntries.reduce((sum, e) => {
                    return sum + (e.stressScore || e.stressLevel || 30);
                }, 0) / dayEntries.length;
                stressValues.push(Math.round(avgStress));
            } else {
                stressValues.push(0);
            }
        }

        MoodChart.drawBarChart('stressChart', {
            labels,
            values: stressValues,
        }, { height: 250, maxValue: 100 });
    },

    drawDistribution(entries) {
        const counts = { happy: 0, neutral: 0, sad: 0, stressed: 0 };

        entries.forEach(e => {
            const emotion = e.emotion || e.mood || 'neutral';
            if (counts[emotion] !== undefined) counts[emotion]++;
            else if (emotion === 'good') counts.happy++;
        });

        const total = Object.values(counts).reduce((a, b) => a + b, 0);

        MoodChart.drawDonutChart('distributionChart', {
            labels: ['Vui ve', 'Binh thuong', 'Buon', 'Stress'],
            values: [counts.happy, counts.neutral, counts.sad, counts.stressed],
            colors: [MoodChart.colors.happy, MoodChart.colors.neutral, MoodChart.colors.sad, MoodChart.colors.stressed],
        });

        // Update distribution bars
        const emotions = [
            { key: 'happy', id: 'Happy' },
            { key: 'neutral', id: 'Neutral' },
            { key: 'sad', id: 'Sad' },
            { key: 'stressed', id: 'Stress' },
        ];

        emotions.forEach(({ key, id }) => {
            const pct = total > 0 ? Math.round((counts[key] / total) * 100) : 0;
            const fill = document.getElementById('dist' + id);
            const val = document.getElementById('dist' + id + 'Value');
            if (fill) fill.style.width = pct + '%';
            if (val) val.textContent = pct + '%';
        });
    },

    buildTimeline(entries) {
        const container = document.getElementById('emotionTimeline');
        if (!container) return;

        const sorted = [...entries].sort((a, b) => {
            return (b.timestamp || b.date).localeCompare(a.timestamp || a.date);
        });

        if (sorted.length === 0) {
            container.innerHTML = `
                <div class="no-data-placeholder">
                    <i class="fas fa-stream"></i>
                    <p>Chua co du lieu timeline</p>
                </div>
            `;
            return;
        }

        container.innerHTML = sorted.slice(0, 20).map(entry => {
            const emotion = entry.emotion || entry.mood || 'neutral';
            const isPhoto = entry.scores !== undefined;
            const typeLabel = isPhoto ? 'Check-in anh' : 'Nhat ky';
            const detail = isPhoto
                ? `Do tin cay: ${entry.confidence || '--'}%`
                : (entry.title || 'Khong co tieu de');

            return `
                <div class="timeline-item ${emotion}">
                    <div class="timeline-date">${App.formatDate(entry.date)} ${App.formatTime(entry.timestamp)}</div>
                    <div class="timeline-content">
                        <div class="timeline-emoji">${App.getEmotionEmoji(emotion)}</div>
                        <div class="timeline-text">
                            <strong>${App.getEmotionLabel(emotion)} - ${typeLabel}</strong>
                            <small>${detail}</small>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },
};

document.addEventListener('DOMContentLoaded', () => {
    History.init();
});
