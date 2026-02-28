/**
 * MoodLens - Main Application Module
 * Shared functionality across all pages
 */

const App = {
    /** Initialize common functionality */
    async init() {
        await MoodDB.init();
        this.initSidebar();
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
        const days = ['Chu nhat', 'Thu 2', 'Thu 3', 'Thu 4', 'Thu 5', 'Thu 6', 'Thu 7'];
        const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
        el.textContent = `${days[now.getDay()]}, ${now.getDate()}/${months[now.getMonth()]}/${now.getFullYear()}`;
    },

    /** Show a toast notification */
    showToast(message, type = 'info', duration = 3000) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            info: 'fas fa-info-circle',
        };

        toast.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${message}</span>`;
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

    /** Get emotion emoji */
    getEmotionEmoji(emotion) {
        const emojis = {
            happy: '<i class="fas fa-face-laugh-beam" style="color: #00b894"></i>',
            good: '<i class="fas fa-face-smile" style="color: #00cec9"></i>',
            neutral: '<i class="fas fa-face-meh" style="color: #fdcb6e"></i>',
            sad: '<i class="fas fa-face-frown" style="color: #0984e3"></i>',
            stressed: '<i class="fas fa-face-tired" style="color: #e17055"></i>',
        };
        return emojis[emotion] || emojis.neutral;
    },

    /** Get emotion label in Vietnamese */
    getEmotionLabel(emotion) {
        const labels = {
            happy: 'Vui ve',
            good: 'Tot',
            neutral: 'Binh thuong',
            sad: 'Buon',
            stressed: 'Stress',
        };
        return labels[emotion] || 'Khong xac dinh';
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
                const happyWords = ['vui', 'hanh phuc', 'tuyet voi', 'tot', 'yeu', 'cuoi', 'thanh cong', 'hat', 'nhay'];
                const sadWords = ['buon', 'co don', 'that vong', 'chan', 'met', 'khoc', 'nho', 'mat mat'];
                const stressWords = ['stress', 'ap luc', 'lo lang', 'so', 'deadline', 'qua tai', 'kiet suc', 'mat ngu', 'dau dau'];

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
                        'Nhat ky cua ban the hien mot tam trang rat tich cuc! Tiep tuc duy tri nhe.',
                        'Co ve ban dang co mot ngay tuyet voi. Nhung cam xuc tich cuc se giup tang cuong suc khoe tinh than.',
                    ],
                    neutral: [
                        'Tam trang cua ban kha on dinh hom nay. Day la mot dau hieu tot cho suc khoe tinh than.',
                        'Ban dang o trang thai can bang. Hay tranh thu lam nhung dieu ban thich de nang cao tam trang.',
                    ],
                    sad: [
                        'Nhat ky cho thay ban dang co chut buon. Hay nho rang cam xuc nay la tam thoi va se qua di.',
                        'Co ve ban dang trai qua giai doan kho khan. Hay chia se voi nguoi than hoac ban be nhe.',
                    ],
                    stressed: [
                        'Muc do stress hom nay kha cao. Hay thu nghi ngoi va thuc hanh cac bai tap thu gian.',
                        'Ban dang chiu nhieu ap luc. Hay uu tien giac ngu va danh thoi gian cho ban than.',
                    ],
                };

                const suggestions = {
                    happy: [
                        'Ghi lai nhung dieu tot dep de doc lai khi can',
                        'Chia se niem vui voi nguoi xung quanh',
                        'Duy tri nhung hoat dong mang lai niem vui',
                    ],
                    neutral: [
                        'Thu mot hoat dong moi de tao cam hung',
                        'Di dao ngoai troi 15-20 phut',
                        'Nghe nhac hoac doc sach yeu thich',
                    ],
                    sad: [
                        'Goi dien cho mot nguoi ban than tin tuong',
                        'Viet ra 3 dieu ban biet on hom nay',
                        'Thu tap the duc nhe de giai phong endorphin',
                    ],
                    stressed: [
                        'Thuc hanh hit tho sau 4-7-8 trong 5 phut',
                        'Lap danh sach uu tien cong viec',
                        'Nghi giai lao moi 45 phut lam viec',
                        'Han che caffeine va man hinh truoc khi ngu',
                    ],
                };

                const feedbackList = feedbacks[emotion] || feedbacks.neutral;
                const suggestionList = suggestions[emotion] || suggestions.neutral;

                resolve({
                    emotion,
                    stressLevel,
                    stressLabel: stressLevel <= 30 ? 'Thap' : stressLevel <= 60 ? 'Trung binh' : 'Cao',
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
                    high: 'Tuan nay suc khoe tinh than cua ban rat tot! Ban co nhieu cam xuc tich cuc va muc stress thap. Hay tiep tuc duy tri loi song lanh manh nay.',
                    medium: 'Suc khoe tinh than cua ban o muc on dinh trong tuan nay. Co nhung luc thang tram nhung nhin chung ban dang kiem soat tot cam xuc cua minh.',
                    low: 'Tuan nay ban dang trai qua nhieu cam xuc tieu cuc va muc stress cao. Hay dac biet chu y den viec nghi ngoi va cham soc ban than.',
                };

                let description;
                if (mentalScore >= 70) description = descriptions.high;
                else if (mentalScore >= 45) description = descriptions.medium;
                else description = descriptions.low;

                // Insights
                const insights = [];
                if (emotionCounts.happy > totalEntries / 2) {
                    insights.push('Ban co hon 50% thoi gian cam thay vui ve - day la dau hieu tuyet voi!');
                }
                if (emotionCounts.stressed >= 3) {
                    insights.push('Muc stress xuat hien thuong xuyen. Nen xem xet nguyen nhan va cach giam stress.');
                }
                if (totalEntries >= 7) {
                    insights.push('Ban da check-in moi ngay trong tuan - su kien tri nay rat tot cho viec theo doi suc khoe tinh than!');
                }
                if (avgStress > 60) {
                    insights.push('Muc stress trung binh kha cao (' + avgStress + '/100). Can chu y giam tai va nghi ngoi nhieu hon.');
                }
                if (insights.length === 0) {
                    insights.push('Tiep tuc ghi nhat ky va check-in hang ngay de AI co the phan tich chinh xac hon.');
                }

                // Recommendations
                const recommendations = [];
                if (avgStress > 50) {
                    recommendations.push('Thuc hanh thien dinh mindfulness 10 phut moi ngay');
                    recommendations.push('Giam bot cong viec va dac biet chu y den giac ngu');
                }
                if (emotionCounts.sad >= 2) {
                    recommendations.push('Ket noi voi ban be va gia dinh nhieu hon');
                    recommendations.push('Thu cac hoat dong ngoai troi nhu di bo hoac chay bo');
                }
                if (positiveRatio > 0.5) {
                    recommendations.push('Ghi lai nhung dieu lam ban vui de lam "ngan hang hanh phuc"');
                }
                recommendations.push('Duy tri thoi gian bieu on dinh: ngu du giac, an uong lanh manh');

                // Emotion summary text
                const emotionSummary = `Trong tuan nay, ban da trai qua: ${emotionCounts.happy} lan vui ve, ${emotionCounts.neutral} lan binh thuong, ${emotionCounts.sad} lan buon, va ${emotionCounts.stressed} lan stress. Cam xuc chu dao la "${App.getEmotionLabel(dominantEmotion)}".`;

                // Stress analysis text
                const stressAnalysis = `Muc stress trung binh trong tuan la ${avgStress}/100 (${avgStress <= 30 ? 'Thap' : avgStress <= 60 ? 'Trung binh' : 'Cao'}). ${avgStress > 50 ? 'Ban nen chu y giam stress bang cac phuong phap thu gian.' : 'Muc stress cua ban dang trong tam kiem soat tot.'}`;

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
