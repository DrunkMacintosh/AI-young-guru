/**
 * MoodLens - Capture Page Module
 * Handles photo capture, upload, emotion analysis, and inline diary
 */

const Capture = {
    stream: null,
    capturedImageData: null,
    selectedMood: null,
    selectedTags: [],

    async init() {
        this.bindEvents();
        await this.loadTodayCheckins();
    },

    bindEvents() {
        const openCameraBtn = document.getElementById('openCameraBtn');
        const chooseFileBtn = document.getElementById('chooseFileBtn');
        const fileInput = document.getElementById('fileInput');
        const captureBtn = document.getElementById('captureBtn');
        const switchCameraBtn = document.getElementById('switchCameraBtn');
        const retakeBtn = document.getElementById('retakeBtn');
        const analyzeBtn = document.getElementById('analyzeBtn');
        const saveResultBtn = document.getElementById('saveResultBtn');
        const uploadArea = document.getElementById('uploadArea');

        if (openCameraBtn) openCameraBtn.addEventListener('click', () => this.openCamera());
        if (chooseFileBtn) chooseFileBtn.addEventListener('click', () => fileInput && fileInput.click());
        if (fileInput) fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        if (captureBtn) captureBtn.addEventListener('click', () => this.capturePhoto());
        if (switchCameraBtn) switchCameraBtn.addEventListener('click', () => this.switchCamera());
        if (retakeBtn) retakeBtn.addEventListener('click', () => this.retake());
        if (analyzeBtn) analyzeBtn.addEventListener('click', () => this.analyzePhoto());
        if (saveResultBtn) saveResultBtn.addEventListener('click', () => this.saveResult());

        // Drag and drop
        if (uploadArea) {
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('drag-over');
            });
            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('drag-over');
            });
            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('drag-over');
                const files = e.dataTransfer.files;
                if (files.length > 0 && files[0].type.startsWith('image/')) {
                    this.loadImageFile(files[0]);
                }
            });
            uploadArea.addEventListener('click', () => fileInput && fileInput.click());
        }

        // Diary section on capture page
        this.bindDiaryEvents();
    },

    bindDiaryEvents() {
        // Mood selector
        document.querySelectorAll('.diary-column .mood-option').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.diary-column .mood-option').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.selectedMood = btn.dataset.mood;
            });
        });

        // Tag selector
        document.querySelectorAll('.diary-column .tag-option').forEach(btn => {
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
        const textarea = document.getElementById('captureDiaryContent');
        const charCount = document.getElementById('captureCharCount');
        if (textarea && charCount) {
            textarea.addEventListener('input', () => {
                charCount.textContent = textarea.value.length;
            });
        }

        // Save diary button
        const saveBtn = document.getElementById('captureSaveDiaryBtn');
        if (saveBtn) saveBtn.addEventListener('click', () => this.saveDiary());
    },

    async openCamera() {
        const cameraContainer = document.getElementById('cameraContainer');
        const uploadArea = document.getElementById('uploadArea');
        const video = document.getElementById('cameraPreview');

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
            });
            video.srcObject = this.stream;
            if (cameraContainer) cameraContainer.style.display = 'block';
            if (uploadArea) uploadArea.style.display = 'none';
        } catch (err) {
            App.showToast('Không thể truy cập camera. Hãy chọn ảnh từ thư viện.', 'error');
        }
    },

    capturePhoto() {
        const video = document.getElementById('cameraPreview');
        const canvas = document.getElementById('captureCanvas');
        const previewImg = document.getElementById('previewImage');

        if (!video || !canvas) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);

        this.capturedImageData = canvas.toDataURL('image/jpeg', 0.8);
        previewImg.src = this.capturedImageData;

        this.stopCamera();
        this.showPreview();
    },

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            this.loadImageFile(file);
        }
    },

    loadImageFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.capturedImageData = e.target.result;
            const previewImg = document.getElementById('previewImage');
            if (previewImg) previewImg.src = this.capturedImageData;
            this.showPreview();
        };
        reader.readAsDataURL(file);
    },

    showPreview() {
        const cameraContainer = document.getElementById('cameraContainer');
        const uploadArea = document.getElementById('uploadArea');
        const previewArea = document.getElementById('previewArea');

        if (cameraContainer) cameraContainer.style.display = 'none';
        if (uploadArea) uploadArea.style.display = 'none';
        if (previewArea) previewArea.style.display = 'block';
    },

    retake() {
        const previewArea = document.getElementById('previewArea');
        const uploadArea = document.getElementById('uploadArea');
        const resultCard = document.getElementById('resultCard');

        if (previewArea) previewArea.style.display = 'none';
        if (uploadArea) uploadArea.style.display = 'flex';
        if (resultCard) resultCard.style.display = 'none';

        this.capturedImageData = null;
        this.analysisResult = null;
    },

    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
    },

    async switchCamera() {
        this.stopCamera();
        const video = document.getElementById('cameraPreview');
        const currentFacing = video && video.srcObject
            ? 'environment' : 'user';
        const newFacing = currentFacing === 'user' ? 'environment' : 'user';

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: newFacing, width: { ideal: 640 }, height: { ideal: 480 } }
            });
            if (video) video.srcObject = this.stream;
        } catch (err) {
            App.showToast('Không thể chuyển camera', 'error');
        }
    },

    async analyzePhoto() {
        const resultCard = document.getElementById('resultCard');
        const loading = document.getElementById('analysisLoading');
        const result = document.getElementById('analysisResult');

        if (resultCard) resultCard.style.display = 'block';
        if (loading) loading.style.display = 'block';
        if (result) result.style.display = 'none';

        // Animate loading steps
        this.animateLoadingSteps();

        // Run AI analysis
        this.analysisResult = await App.analyzePhotoEmotion();

        if (loading) loading.style.display = 'none';
        if (result) result.style.display = 'block';

        this.displayResult(this.analysisResult);
    },

    animateLoadingSteps() {
        const steps = ['step1', 'step2', 'step3'];
        steps.forEach((id, i) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.className = 'step';
            setTimeout(() => {
                el.className = 'step active';
                if (i > 0) {
                    const prev = document.getElementById(steps[i - 1]);
                    if (prev) prev.className = 'step done';
                }
            }, (i + 1) * 700);
        });
    },

    displayResult(data) {
        const dotEl = document.getElementById('resultEmotionDot');
        const labelEl = document.getElementById('resultEmotionLabel');
        const confidenceFill = document.getElementById('confidenceFill');
        const confidenceText = document.getElementById('confidenceText');

        if (dotEl) dotEl.className = `emotion-dot-large ${data.emotion}`;
        if (labelEl) labelEl.textContent = App.getEmotionLabel(data.emotion);
        if (confidenceFill) confidenceFill.style.width = data.confidence + '%';
        if (confidenceText) confidenceText.textContent = data.confidence + '%';

        // Breakdown bars
        const emotions = ['happy', 'neutral', 'sad', 'stressed'];
        emotions.forEach(em => {
            const bar = document.getElementById(em + 'Bar');
            const val = document.getElementById(em + 'Value');
            const score = data.scores[em] || 0;
            if (bar) bar.style.width = score + '%';
            if (val) val.textContent = score + '%';
        });
    },

    async saveResult() {
        if (!this.analysisResult) {
            App.showToast('Chưa có kết quả để lưu', 'error');
            return;
        }

        try {
            await MoodDB.savePhoto({
                emotion: this.analysisResult.emotion,
                confidence: this.analysisResult.confidence,
                scores: this.analysisResult.scores,
                stressScore: this.analysisResult.stressScore,
                imageData: this.capturedImageData,
            });
            App.showToast('Đã lưu kết quả thành công!', 'success');
            await this.loadTodayCheckins();
        } catch (err) {
            App.showToast('Lỗi khi lưu kết quả', 'error');
        }
    },

    async saveDiary() {
        const title = document.getElementById('captureDiaryTitle');
        const content = document.getElementById('captureDiaryContent');

        if (!content || !content.value.trim()) {
            App.showToast('Hãy viết nội dung nhật ký trước khi lưu', 'error');
            return;
        }

        const resultCard = document.getElementById('captureDiaryResultCard');
        const loading = document.getElementById('captureDiaryAnalysisLoading');
        const result = document.getElementById('captureDiaryAnalysisResult');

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

            App.showToast('Đã lưu nhật ký thành công!', 'success');
        } catch (err) {
            App.showToast('Lỗi khi lưu nhật ký', 'error');
        }

        // Show analysis result
        if (loading) loading.style.display = 'none';
        if (result) result.style.display = 'block';

        this.displayDiaryAnalysis(analysis);
        this.resetDiaryForm();
    },

    displayDiaryAnalysis(data) {
        const badge = document.getElementById('captureDiaryEmotionBadge');
        const label = document.getElementById('captureDiaryEmotionLabel');
        const meter = document.getElementById('captureDiaryStressMeter');
        const meterValue = document.getElementById('captureDiaryStressValue');
        const feedbackText = document.getElementById('captureAiFeedbackText');
        const suggestionsList = document.getElementById('captureAiSuggestionsList');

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

    resetDiaryForm() {
        const title = document.getElementById('captureDiaryTitle');
        const content = document.getElementById('captureDiaryContent');
        const charCount = document.getElementById('captureCharCount');

        if (title) title.value = '';
        if (content) content.value = '';
        if (charCount) charCount.textContent = '0';

        document.querySelectorAll('.diary-column .mood-option').forEach(b => b.classList.remove('selected'));
        document.querySelectorAll('.diary-column .tag-option').forEach(b => b.classList.remove('selected'));

        this.selectedMood = null;
        this.selectedTags = [];
    },

    async loadTodayCheckins() {
        const container = document.getElementById('todayCheckins');
        const card = document.getElementById('todayHistoryCard');
        if (!container || !card) return;

        const todayPhotos = await MoodDB.getTodayPhotos();
        if (todayPhotos.length === 0) {
            card.style.display = 'none';
            return;
        }

        card.style.display = 'block';
        container.innerHTML = todayPhotos.map(p => `
            <div class="checkin-item">
                ${p.imageData ? `<img src="${p.imageData}" class="checkin-thumb" alt="Check-in">` : ''}
                <div class="checkin-info">
                    <div class="checkin-time">${App.formatTime(p.timestamp)}</div>
                    <div class="checkin-emotion">
                        <span class="checkin-dot ${p.emotion}"></span> ${App.getEmotionLabel(p.emotion)}
                    </div>
                </div>
            </div>
        `).join('');
    },
};

document.addEventListener('DOMContentLoaded', () => {
    Capture.init();
});
