/**
 * MoodLens - Dashboard Page Module
 */

const Dashboard = {
    async init() {
        await this.loadTodayMood();
        await this.loadStats();
        await this.loadMiniChart();
        await this.loadRecentDiaries();
        await this.loadStreak();
    },

    async loadTodayMood() {
        const container = document.getElementById('todayMoodContent');
        if (!container) return;

        const todayPhotos = await MoodDB.getTodayPhotos();
        if (todayPhotos.length === 0) return;

        const latest = todayPhotos[todayPhotos.length - 1];
        container.innerHTML = `
            <div class="emotion-display" style="padding: 20px 0;">
                <div class="emotion-icon">${App.getEmotionEmoji(latest.emotion)}</div>
                <h3 class="emotion-label">${App.getEmotionLabel(latest.emotion)}</h3>
                <p style="color: var(--text-muted); font-size: 0.85rem;">
                    Check-in lúc ${App.formatTime(latest.timestamp)}
                </p>
                ${todayPhotos.length > 1 ? `<p style="color: var(--text-muted); font-size: 0.8rem; margin-top: 8px;">${todayPhotos.length} lần check-in hôm nay</p>` : ''}
            </div>
        `;
    },

    async loadStats() {
        const startDate = App.getDateDaysAgo(30);
        const endDate = App.getToday();
        const counts = await MoodDB.getEmotionCounts(startDate, endDate);

        const happyEl = document.getElementById('happyCount');
        const neutralEl = document.getElementById('neutralCount');
        const sadEl = document.getElementById('sadCount');
        const stressEl = document.getElementById('stressLevel');

        if (happyEl) happyEl.textContent = counts.happy;
        if (neutralEl) neutralEl.textContent = counts.neutral;
        if (sadEl) sadEl.textContent = counts.sad;

        const avgStress = await MoodDB.getAverageStress(startDate, endDate);
        if (stressEl) {
            stressEl.textContent = avgStress !== null ? avgStress + '/100' : '--';
        }
    },

    async loadMiniChart() {
        const canvas = document.getElementById('miniChart');
        const placeholder = document.getElementById('miniChartPlaceholder');
        if (!canvas) return;

        const startDate = App.getDateDaysAgo(6);
        const endDate = App.getToday();
        const photos = await MoodDB.getPhotosByDateRange(startDate, endDate);

        if (photos.length === 0) {
            canvas.style.display = 'none';
            if (placeholder) placeholder.style.display = 'flex';
            return;
        }

        const labels = [];
        const moodScores = [];
        const stressScores = [];

        for (let i = 6; i >= 0; i--) {
            const date = App.getDateDaysAgo(i);
            labels.push(MoodChart.formatDateLabel(date));

            const dayPhotos = photos.filter(p => p.date === date);
            if (dayPhotos.length > 0) {
                const avgMood = dayPhotos.reduce((sum, p) => sum + MoodChart.emotionToScore(p.emotion), 0) / dayPhotos.length;
                const avgStress = dayPhotos.reduce((sum, p) => sum + (p.stressScore || 0), 0) / dayPhotos.length;
                moodScores.push(Math.round(avgMood));
                stressScores.push(Math.round(avgStress));
            } else {
                moodScores.push(null);
                stressScores.push(null);
            }
        }

        MoodChart.drawLineChart('miniChart', {
            labels,
            datasets: [
                { label: 'Tâm trạng', data: moodScores, color: MoodChart.colors.happy },
                { label: 'Stress', data: stressScores, color: MoodChart.colors.stressed },
            ],
        }, { height: 250, maxValue: 100, minValue: 0 });
    },

    async loadRecentDiaries() {
        const container = document.getElementById('recentDiaries');
        if (!container) return;

        const diaries = await MoodDB.getRecentDiaries(3);
        if (diaries.length === 0) return;

        container.innerHTML = diaries.map(d => `
            <div class="diary-entry-item">
                <div class="entry-mood-icon">${App.getEmotionEmoji(d.emotion || d.mood)}</div>
                <div class="entry-content">
                    <div class="entry-header">
                        <span class="entry-title">${d.title || 'Không có tiêu đề'}</span>
                        <span class="entry-date">${App.formatDate(d.date)}</span>
                    </div>
                    <div class="entry-text">${d.content || ''}</div>
                    ${d.tags && d.tags.length > 0 ? `
                        <div class="entry-tags">
                            ${d.tags.map(t => `<span class="entry-tag">${t}</span>`).join('')}
                        </div>
                    ` : ''}
                </div>
            </div>
        `).join('');
    },

    async loadStreak() {
        const streak = await MoodDB.getStreak();
        const countEl = document.getElementById('streakCount');
        if (countEl) countEl.textContent = streak;
    },
};

document.addEventListener('DOMContentLoaded', () => {
    Dashboard.init();
});
