/**
 * MoodLens - IndexedDB Database Module
 * Handles all local data storage using IndexedDB
 */

const MoodDB = {
    DB_NAME: 'MoodLensDB',
    DB_VERSION: 1,
    db: null,

    /** Initialize the database */
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Photo emotion records
                if (!db.objectStoreNames.contains('photos')) {
                    const photoStore = db.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
                    photoStore.createIndex('date', 'date', { unique: false });
                    photoStore.createIndex('emotion', 'emotion', { unique: false });
                }

                // Diary entries
                if (!db.objectStoreNames.contains('diaries')) {
                    const diaryStore = db.createObjectStore('diaries', { keyPath: 'id', autoIncrement: true });
                    diaryStore.createIndex('date', 'date', { unique: false });
                    diaryStore.createIndex('emotion', 'emotion', { unique: false });
                    diaryStore.createIndex('mood', 'mood', { unique: false });
                }

                // Weekly summaries
                if (!db.objectStoreNames.contains('summaries')) {
                    const summaryStore = db.createObjectStore('summaries', { keyPath: 'id', autoIncrement: true });
                    summaryStore.createIndex('weekStart', 'weekStart', { unique: false });
                }
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve(this.db);
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    },

    /** Get a transaction and object store */
    getStore(storeName, mode = 'readonly') {
        const tx = this.db.transaction(storeName, mode);
        return tx.objectStore(storeName);
    },

    // ===== PHOTO RECORDS =====

    /** Save a photo emotion record */
    async savePhoto(record) {
        return new Promise((resolve, reject) => {
            const store = this.getStore('photos', 'readwrite');
            const data = {
                ...record,
                date: record.date || new Date().toISOString().split('T')[0],
                timestamp: new Date().toISOString(),
            };
            const request = store.add(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /** Get all photos */
    async getAllPhotos() {
        return new Promise((resolve, reject) => {
            const store = this.getStore('photos');
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /** Get photos by date range */
    async getPhotosByDateRange(startDate, endDate) {
        const all = await this.getAllPhotos();
        return all.filter(p => p.date >= startDate && p.date <= endDate);
    },

    /** Get photos for today */
    async getTodayPhotos() {
        const today = new Date().toISOString().split('T')[0];
        return this.getPhotosByDateRange(today, today);
    },

    // ===== DIARY ENTRIES =====

    /** Save a diary entry */
    async saveDiary(entry) {
        return new Promise((resolve, reject) => {
            const store = this.getStore('diaries', 'readwrite');
            const data = {
                ...entry,
                date: entry.date || new Date().toISOString().split('T')[0],
                timestamp: new Date().toISOString(),
            };
            const request = store.add(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /** Get all diary entries */
    async getAllDiaries() {
        return new Promise((resolve, reject) => {
            const store = this.getStore('diaries');
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /** Get diaries by date range */
    async getDiariesByDateRange(startDate, endDate) {
        const all = await this.getAllDiaries();
        return all.filter(d => d.date >= startDate && d.date <= endDate);
    },

    /** Get recent diaries (last N entries) */
    async getRecentDiaries(limit = 5) {
        const all = await this.getAllDiaries();
        return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit);
    },

    // ===== WEEKLY SUMMARIES =====

    /** Save a weekly summary */
    async saveSummary(summary) {
        return new Promise((resolve, reject) => {
            const store = this.getStore('summaries', 'readwrite');
            const data = {
                ...summary,
                timestamp: new Date().toISOString(),
            };
            const request = store.add(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /** Get all summaries */
    async getAllSummaries() {
        return new Promise((resolve, reject) => {
            const store = this.getStore('summaries');
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /** Get summary for a specific week */
    async getSummaryByWeek(weekStart) {
        const all = await this.getAllSummaries();
        return all.find(s => s.weekStart === weekStart) || null;
    },

    // ===== UTILITY =====

    /** Get emotion counts for a date range */
    async getEmotionCounts(startDate, endDate) {
        const photos = await this.getPhotosByDateRange(startDate, endDate);
        const counts = { happy: 0, neutral: 0, sad: 0, stressed: 0 };
        photos.forEach(p => {
            if (counts[p.emotion] !== undefined) {
                counts[p.emotion]++;
            }
        });
        return counts;
    },

    /** Get daily emotion data for charting */
    async getDailyEmotionData(startDate, endDate) {
        const photos = await this.getPhotosByDateRange(startDate, endDate);
        const dailyData = {};

        photos.forEach(p => {
            if (!dailyData[p.date]) {
                dailyData[p.date] = { happy: 0, neutral: 0, sad: 0, stressed: 0, count: 0 };
            }
            dailyData[p.date][p.emotion]++;
            dailyData[p.date].count++;
        });

        return dailyData;
    },

    /** Calculate streak (consecutive days with check-ins) */
    async getStreak() {
        const photos = await this.getAllPhotos();
        const diaries = await this.getAllDiaries();

        const allDates = new Set();
        photos.forEach(p => allDates.add(p.date));
        diaries.forEach(d => allDates.add(d.date));

        const sortedDates = [...allDates].sort().reverse();
        if (sortedDates.length === 0) return 0;

        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        if (sortedDates[0] !== today && sortedDates[0] !== yesterday) return 0;

        let streak = 1;
        for (let i = 1; i < sortedDates.length; i++) {
            const curr = new Date(sortedDates[i - 1]);
            const prev = new Date(sortedDates[i]);
            const diff = (curr - prev) / 86400000;
            if (diff === 1) {
                streak++;
            } else {
                break;
            }
        }
        return streak;
    },

    /** Get average stress level for date range */
    async getAverageStress(startDate, endDate) {
        const photos = await this.getPhotosByDateRange(startDate, endDate);
        if (photos.length === 0) return null;

        const totalStress = photos.reduce((sum, p) => sum + (p.stressScore || 0), 0);
        return Math.round(totalStress / photos.length);
    },
};
