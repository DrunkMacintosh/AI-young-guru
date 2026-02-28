/**
 * MoodLens - Diary Page Module
 * Handles diary writing, AI analysis, and past entries display
 */

const Diary = {
    selectedMood: null,
    selectedTags: [],

    async init() {
        this.bindEvents();
        await this.loadPastEntries();
    },

    bindEvents() {
        // Mood selector
        document.querySelectorAll('.mood-option').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.mood-option').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.selectedMood = btn.dataset.mood;
            });
        });

        // Tag selector
        document.querySelectorAll('.tag-option').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.toggle('selected');
                const tag = btn.dataset.tag;
                if (this.selectedTags.includes(tag)) {
                    this.selectedTags = this.selectedTags.filter(t => t !== tag);
                } else {
                    this.selectedTags.push(tag);
                }
            });
        });

        // Character count
        const textarea = document.getElementById('diaryContent');
        const charCount = document.getElementById('charCount');
        if (textarea && charCount) {
            textarea.addEventListener('input', () => {
                charCount.textContent = textarea.value.length;
            });
        }

        // Save button
        const saveBtn = document.getElementById('saveDiaryBtn');
        if (saveBtn) saveBtn.addEventListener('click', () => this.saveDiary());

        // Filter
        const filter = document.getElementById('diaryFilter');
        if (filter) filter.addEventListener('change', () => this.loadPastEntries());
    },

    async saveDiary() {
        const title = document.getElementById('diaryTitle');
        const content = document.getElementById('diaryContent');

        if (!content || !content.value.trim()) {
            App.showToast('Hay viet noi dung nhat ky truoc khi luu', 'error');
            return;
        }

        const resultCard = document.getElementById('diaryResultCard');
        const loading = document.getElementById('diaryAnalysisLoading');
        const result = document.getElementById('diaryAnalysisResult');

        if (resultCard) resultCard.style.display = 'block';
        if (loading) loading.style.display = 'block';
        if (result) result.style.display = 'none';

        // Run AI analysis
        const analysis = await App.analyzeDiaryText(content.value, this.selectedMood);

        // Save to DB
        try {
            await MoodDB.saveDiary({
                title: title ? title.value.trim() : '',
                content: content.value.trim(),
                mood: this.selectedMood,
                emotion: analysis.emotion,
                stressLevel: analysis.stressLevel,
                tags: [...this.selectedTags],
                aiFeedback: analysis.feedback,
                aiSuggestions: analysis.suggestions,
            });

            App.showToast('Da luu nhat ky thanh cong!', 'success');
        } catch (err) {
            App.showToast('Loi khi luu nhat ky', 'error');
        }

        // Show analysis result
        if (loading) loading.style.display = 'none';
        if (result) result.style.display = 'block';

        this.displayAnalysis(analysis);
        this.resetForm();
        await this.loadPastEntries();
    },

    displayAnalysis(data) {
        const badge = document.getElementById('diaryEmotionBadge');
        const label = document.getElementById('diaryEmotionLabel');
        const meter = document.getElementById('diaryStressMeter');
        const meterValue = document.getElementById('diaryStressValue');
        const feedbackText = document.getElementById('aiFeedbackText');
        const suggestionsList = document.getElementById('aiSuggestionsList');

        if (badge) badge.className = `emotion-badge ${data.emotion}`;
        if (label) label.textContent = App.getEmotionLabel(data.emotion);
        if (meter) meter.style.width = data.stressLevel + '%';
        if (meterValue) meterValue.textContent = `${data.stressLevel}/100 - ${data.stressLabel}`;
        if (feedbackText) feedbackText.textContent = data.feedback;

        if (suggestionsList) {
            suggestionsList.innerHTML = data.suggestions
                .map(s => `<li>${s}</li>`)
                .join('');
        }
    },

    resetForm() {
        const title = document.getElementById('diaryTitle');
        const content = document.getElementById('diaryContent');
        const charCount = document.getElementById('charCount');

        if (title) title.value = '';
        if (content) content.value = '';
        if (charCount) charCount.textContent = '0';

        document.querySelectorAll('.mood-option').forEach(b => b.classList.remove('selected'));
        document.querySelectorAll('.tag-option').forEach(b => b.classList.remove('selected'));

        this.selectedMood = null;
        this.selectedTags = [];
    },

    async loadPastEntries() {
        const container = document.getElementById('diaryEntriesList');
        if (!container) return;

        const filter = document.getElementById('diaryFilter');
        const filterValue = filter ? filter.value : 'all';

        let diaries = await MoodDB.getAllDiaries();
        diaries.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

        if (filterValue !== 'all') {
            diaries = diaries.filter(d => d.emotion === filterValue || d.mood === filterValue);
        }

        if (diaries.length === 0) {
            container.innerHTML = `
                <div class="no-data-placeholder">
                    <i class="fas fa-book-open"></i>
                    <p>Chua co nhat ky nao. Hay bat dau viet!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = diaries.map(d => `
            <div class="diary-entry-item">
                <div class="entry-mood-icon">${App.getEmotionEmoji(d.emotion || d.mood)}</div>
                <div class="entry-content">
                    <div class="entry-header">
                        <span class="entry-title">${d.title || 'Khong co tieu de'}</span>
                        <span class="entry-date">${App.formatDate(d.date)} ${App.formatTime(d.timestamp)}</span>
                    </div>
                    <div class="entry-text">${d.content}</div>
                    ${d.tags && d.tags.length > 0 ? `
                        <div class="entry-tags">
                            ${d.tags.map(t => `<span class="entry-tag">${t}</span>`).join('')}
                        </div>
                    ` : ''}
                </div>
            </div>
        `).join('');
    },
};

document.addEventListener('DOMContentLoaded', () => {
    Diary.init();
});
