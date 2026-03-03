/**
 * MoodLens - Main Application Module
 * Shared functionality across all pages
 */

const App = {
    /** Initialize common functionality */
    async init() {
        await MoodDB.init();
        this.initSidebar();
        this.initThemeToggle();
        this.setCurrentDate();
    },

    /** Setup sidebar toggle for mobile */
    initSidebar() {
        const sidebar = document.getElementById('sidebar');
        const mobileBtn = document.getElementById('mobileMenuBtn');
        const sidebarToggle = document.getElementById('sidebarToggle');

        // Create overlay
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
        }

        const toggleSidebar = () => {
            sidebar.classList.toggle('open');
            overlay.classList.toggle('active');
        };

        if (mobileBtn) mobileBtn.addEventListener('click', toggleSidebar);
        if (sidebarToggle) sidebarToggle.addEventListener('click', toggleSidebar);
        overlay.addEventListener('click', toggleSidebar);
    },

    /** Set the current date display */
    setCurrentDate() {
        const el = document.getElementById('currentDate');
        if (!el) return;
        const now = new Date();
        const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
        const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
        el.textContent = `${days[now.getDay()]}, ${now.getDate()}/${months[now.getMonth()]}/${now.getFullYear()}`;
    },

    /** Initialize theme toggle (light/dark mode) */
    initThemeToggle() {
        const toggle = document.getElementById('themeToggle');
        const saved = localStorage.getItem('moodlens-theme');
        if (saved === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
        if (toggle) {
            toggle.addEventListener('click', () => {
                const current = document.documentElement.getAttribute('data-theme');
                const next = current === 'dark' ? 'light' : 'dark';
                if (next === 'dark') {
                    document.documentElement.setAttribute('data-theme', 'dark');
                } else {
                    document.documentElement.removeAttribute('data-theme');
                }
                localStorage.setItem('moodlens-theme', next);
            });
        }
    },

    /** Show a toast notification */
    showToast(message, type = 'info', duration = 3000) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<span class="toast-dot"></span><span>${message}</span>`;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(20px)';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    /** Utility: format date to dd/mm/yyyy */
    formatDate(dateStr) {
        const d = new Date(dateStr);
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    },

    /** Utility: format time from ISO string */
    formatTime(isoStr) {
        const d = new Date(isoStr);
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    },

    /** Utility: get date string for N days ago */
    getDateDaysAgo(days) {
        const d = new Date();
        d.setDate(d.getDate() - days);
        return d.toISOString().split('T')[0];
    },

    /** Utility: get today's date string */
    getToday() {
        return new Date().toISOString().split('T')[0];
    },

    /** Utility: get start of current week (Monday) */
    getWeekStart(date = new Date()) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        d.setDate(diff);
        return d.toISOString().split('T')[0];
    },

    /** Utility: get end of week (Sunday) */
    getWeekEnd(weekStart) {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + 6);
        return d.toISOString().split('T')[0];
    },

    /** Get emotion visual indicator (colored dot) */
    getEmotionEmoji(emotion) {
        const colors = {
            happy: '#A8E6A1',
            good: '#A8E6A1',
            neutral: '#A3D5FF',
            sad: '#FFC89A',
            stressed: '#FF9E9E',
        };
        const color = colors[emotion] || colors.neutral;
        return `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${color};vertical-align:middle;"></span>`;
    },

    /** Get emotion label in Vietnamese */
    getEmotionLabel(emotion) {
        const labels = {
            happy: 'Vui vẻ',
            good: 'Tốt',
            neutral: 'Bình thường',
            sad: 'Buồn',
            stressed: 'Stress',
        };
        return labels[emotion] || 'Không xác định';
    },

    /** AI Mock: Simulate photo emotion analysis */
    analyzePhotoEmotion() {
        return new Promise((resolve) => {
            setTimeout(() => {
                const emotions = ['happy', 'neutral', 'sad', 'stressed'];
                const weights = [0.35, 0.30, 0.20, 0.15];

                // Weighted random selection
                const rand = Math.random();
                let cumulative = 0;
                let selectedEmotion = 'neutral';
                for (let i = 0; i < emotions.length; i++) {
                    cumulative += weights[i];
                    if (rand <= cumulative) {
                        selectedEmotion = emotions[i];
                        break;
                    }
                }

                // Generate scores
                const scores = {};
                let remaining = 100;
                emotions.forEach((em, i) => {
                    if (em === selectedEmotion) {
                        scores[em] = 50 + Math.floor(Math.random() * 30);
                    } else {
                        scores[em] = Math.floor(Math.random() * 20);
                    }
                });

                // Normalize to 100
                const total = Object.values(scores).reduce((a, b) => a + b, 0);
                emotions.forEach(em => {
                    scores[em] = Math.round((scores[em] / total) * 100);
                });

                const stressScore = scores.stressed + Math.floor(scores.sad * 0.3);

                resolve({
                    emotion: selectedEmotion,
                    confidence: scores[selectedEmotion],
                    scores,
                    stressScore: Math.min(stressScore, 100),
                });
            }, 2500);
        });
    },

    /** AI Mock: Simulate diary text analysis */
    analyzeDiaryText(text, selectedMood) {
        return new Promise((resolve) => {
            setTimeout(() => {
                // Use selected mood or analyze text keywords
                let emotion = selectedMood || 'neutral';
                let stressLevel = 30;

                const lowerText = text.toLowerCase();
                const happyWords = ['vui', 'hạnh phúc', 'tuyệt vời', 'tốt', 'yêu', 'cười', 'thành công', 'hát', 'nhảy'];
                const sadWords = ['buồn', 'cô đơn', 'thất vọng', 'chán', 'mệt', 'khóc', 'nhớ', 'mất mát'];
                const stressWords = ['stress', 'áp lực', 'lo lắng', 'sợ', 'deadline', 'quá tải', 'kiệt sức', 'mất ngủ', 'đau đầu'];

                let happyScore = 0, sadScore = 0, stressScore = 0;
                happyWords.forEach(w => { if (lowerText.includes(w)) happyScore++; });
                sadWords.forEach(w => { if (lowerText.includes(w)) sadScore++; });
                stressWords.forEach(w => { if (lowerText.includes(w)) stressScore++; });

                if (!selectedMood) {
                    if (happyScore > sadScore && happyScore > stressScore) emotion = 'happy';
                    else if (stressScore > sadScore) emotion = 'stressed';
                    else if (sadScore > 0) emotion = 'sad';
                }

                const moodStress = {
                    happy: 10, good: 20, neutral: 35, sad: 55, stressed: 75
                };
                stressLevel = moodStress[emotion] || 35;
                stressLevel += Math.floor(Math.random() * 15) - 7;
                stressLevel = Math.max(5, Math.min(95, stressLevel));

                const feedbacks = {
                    happy: [
                        'Nhật ký của bạn thể hiện một tâm trạng rất tích cực! Tiếp tục duy trì nhé.',
                        'Có vẻ bạn đang có một ngày tuyệt vời. Những cảm xúc tích cực sẽ giúp tăng cường sức khỏe tinh thần.',
                    ],
                    neutral: [
                        'Tâm trạng của bạn khá ổn định hôm nay. Đây là một dấu hiệu tốt cho sức khỏe tinh thần.',
                        'Bạn đang ở trạng thái cân bằng. Hãy tranh thủ làm những điều bạn thích để nâng cao tâm trạng.',
                    ],
                    sad: [
                        'Nhật ký cho thấy bạn đang có chút buồn. Hãy nhớ rằng cảm xúc này là tạm thời và sẽ qua đi.',
                        'Có vẻ bạn đang trải qua giai đoạn khó khăn. Hãy chia sẻ với người thân hoặc bạn bè nhé.',
                    ],
                    stressed: [
                        'Mức độ stress hôm nay khá cao. Hãy thử nghỉ ngơi và thực hành các bài tập thư giãn.',
                        'Bạn đang chịu nhiều áp lực. Hãy ưu tiên giấc ngủ và dành thời gian cho bản thân.',
                    ],
                };

                const suggestions = {
                    happy: [
                        'Ghi lại những điều tốt đẹp để đọc lại khi cần',
                        'Chia sẻ niềm vui với người xung quanh',
                        'Duy trì những hoạt động mang lại niềm vui',
                    ],
                    neutral: [
                        'Thử một hoạt động mới để tạo cảm hứng',
                        'Đi dạo ngoài trời 15-20 phút',
                        'Nghe nhạc hoặc đọc sách yêu thích',
                    ],
                    sad: [
                        'Gọi điện cho một người bạn thân tin tưởng',
                        'Viết ra 3 điều bạn biết ơn hôm nay',
                        'Thử tập thể dục nhẹ để giải phóng endorphin',
                    ],
                    stressed: [
                        'Thực hành hít thở sâu 4-7-8 trong 5 phút',
                        'Lập danh sách ưu tiên công việc',
                        'Nghỉ giải lao mỗi 45 phút làm việc',
                        'Hạn chế caffeine và màn hình trước khi ngủ',
                    ],
                };

                const feedbackList = feedbacks[emotion] || feedbacks.neutral;
                const suggestionList = suggestions[emotion] || suggestions.neutral;

                resolve({
                    emotion,
                    stressLevel,
                    stressLabel: stressLevel <= 30 ? 'Thấp' : stressLevel <= 60 ? 'Trung bình' : 'Cao',
                    feedback: feedbackList[Math.floor(Math.random() * feedbackList.length)],
                    suggestions: suggestionList,
                });
            }, 2000);
        });
    },

    /** AI Mock: Generate weekly summary */
    generateWeeklySummary(photos, diaries) {
        return new Promise((resolve) => {
            setTimeout(() => {
                const totalEntries = photos.length + diaries.length;

                // Count emotions
                const emotionCounts = { happy: 0, neutral: 0, sad: 0, stressed: 0 };
                photos.forEach(p => {
                    if (emotionCounts[p.emotion] !== undefined) emotionCounts[p.emotion]++;
                });
                diaries.forEach(d => {
                    if (emotionCounts[d.emotion] !== undefined) emotionCounts[d.emotion]++;
                });

                // Dominant emotion
                let dominantEmotion = 'neutral';
                let maxCount = 0;
                Object.entries(emotionCounts).forEach(([em, count]) => {
                    if (count > maxCount) {
                        maxCount = count;
                        dominantEmotion = em;
                    }
                });

                // Average stress
                const stressScores = [
                    ...photos.map(p => p.stressScore || 30),
                    ...diaries.map(d => d.stressLevel || 30),
                ];
                const avgStress = stressScores.length > 0
                    ? Math.round(stressScores.reduce((a, b) => a + b, 0) / stressScores.length)
                    : 0;

                // Mental health score (0-100, higher is better)
                const positiveRatio = (emotionCounts.happy) / (totalEntries || 1);
                const negativeRatio = (emotionCounts.sad + emotionCounts.stressed) / (totalEntries || 1);
                let mentalScore = Math.round(60 + positiveRatio * 30 - negativeRatio * 25 - avgStress * 0.15);
                mentalScore = Math.max(10, Math.min(95, mentalScore));

                // Generate description
                const descriptions = {
                    high: 'Tuần này sức khỏe tinh thần của bạn rất tốt! Bạn có nhiều cảm xúc tích cực và mức stress thấp. Hãy tiếp tục duy trì lối sống lành mạnh này.',
                    medium: 'Sức khỏe tinh thần của bạn ở mức ổn định trong tuần này. Có những lúc thăng trầm nhưng nhìn chung bạn đang kiểm soát tốt cảm xúc của mình.',
                    low: 'Tuần này bạn đang trải qua nhiều cảm xúc tiêu cực và mức stress cao. Hãy đặc biệt chú ý đến việc nghỉ ngơi và chăm sóc bản thân.',
                };

                let description;
                if (mentalScore >= 70) description = descriptions.high;
                else if (mentalScore >= 45) description = descriptions.medium;
                else description = descriptions.low;

                // Insights
                const insights = [];
                if (emotionCounts.happy > totalEntries / 2) {
                    insights.push('Bạn có hơn 50% thời gian cảm thấy vui vẻ - đây là dấu hiệu tuyệt vời!');
                }
                if (emotionCounts.stressed >= 3) {
                    insights.push('Mức stress xuất hiện thường xuyên. Nên xem xét nguyên nhân và cách giảm stress.');
                }
                if (totalEntries >= 7) {
                    insights.push('Bạn đã check-in mỗi ngày trong tuần - sự kiên trì này rất tốt cho việc theo dõi sức khỏe tinh thần!');
                }
                if (avgStress > 60) {
                    insights.push('Mức stress trung bình khá cao (' + avgStress + '/100). Cần chú ý giảm tải và nghỉ ngơi nhiều hơn.');
                }
                if (insights.length === 0) {
                    insights.push('Tiếp tục ghi nhật ký và check-in hàng ngày để AI có thể phân tích chính xác hơn.');
                }

                // Recommendations
                const recommendations = [];
                if (avgStress > 50) {
                    recommendations.push('Thực hành thiền định mindfulness 10 phút mỗi ngày');
                    recommendations.push('Giảm bớt công việc và đặc biệt chú ý đến giấc ngủ');
                }
                if (emotionCounts.sad >= 2) {
                    recommendations.push('Kết nối với bạn bè và gia đình nhiều hơn');
                    recommendations.push('Thử các hoạt động ngoài trời như đi bộ hoặc chạy bộ');
                }
                if (positiveRatio > 0.5) {
                    recommendations.push('Ghi lại những điều làm bạn vui để làm "ngân hàng hạnh phúc"');
                }
                recommendations.push('Duy trì thời gian biểu ổn định: ngủ đủ giấc, ăn uống lành mạnh');

                // Emotion summary text
                const emotionSummary = `Trong tuần này, bạn đã trải qua: ${emotionCounts.happy} lần vui vẻ, ${emotionCounts.neutral} lần bình thường, ${emotionCounts.sad} lần buồn, và ${emotionCounts.stressed} lần stress. Cảm xúc chủ đạo là "${App.getEmotionLabel(dominantEmotion)}".`;

                // Stress analysis text
                const stressAnalysis = `Mức stress trung bình trong tuần là ${avgStress}/100 (${avgStress <= 30 ? 'Thấp' : avgStress <= 60 ? 'Trung bình' : 'Cao'}). ${avgStress > 50 ? 'Bạn nên chú ý giảm stress bằng các phương pháp thư giãn.' : 'Mức stress của bạn đang trong tầm kiểm soát tốt.'}`;

                resolve({
                    mentalScore,
                    description,
                    dominantEmotion,
                    emotionCounts,
                    avgStress,
                    emotionSummary,
                    stressAnalysis,
                    insights,
                    recommendations,
                    totalPhotos: photos.length,
                    totalDiaries: diaries.length,
                });
            }, 3000);
        });
    },
};

// Auto-init when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
