/**
 * MoodLens - Chart Module
 * Custom canvas-based chart drawing (no external libraries)
 */

const MoodChart = {
    colors: {
        happy: '#00b894',
        neutral: '#fdcb6e',
        sad: '#0984e3',
        stressed: '#e17055',
        grid: '#2d2d5e',
        text: '#9d9dbb',
        bg: '#1e1e42',
    },

    /**
     * Draw a line chart on a canvas element
     * @param {string} canvasId - Canvas element ID
     * @param {Object} data - { labels: [], datasets: [{ label, data, color }] }
     * @param {Object} options - Chart options
     */
    drawLineChart(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.parentElement.getBoundingClientRect();

        canvas.width = rect.width * dpr;
        canvas.height = (options.height || 300) * dpr;
        canvas.style.width = rect.width + 'px';
        canvas.style.height = (options.height || 300) + 'px';
        ctx.scale(dpr, dpr);

        const width = rect.width;
        const height = options.height || 300;
        const padding = { top: 30, right: 30, bottom: 50, left: 50 };
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;

        // Clear canvas
        ctx.fillStyle = 'transparent';
        ctx.fillRect(0, 0, width, height);

        if (!data.labels || data.labels.length === 0) return;

        // Find min/max values
        let allValues = [];
        data.datasets.forEach(ds => {
            allValues = allValues.concat(ds.data.filter(v => v !== null && v !== undefined));
        });
        const maxVal = options.maxValue || Math.max(...allValues, 1);
        const minVal = options.minValue !== undefined ? options.minValue : 0;
        const range = maxVal - minVal;

        // Draw grid lines
        ctx.strokeStyle = this.colors.grid;
        ctx.lineWidth = 0.5;
        const gridLines = 5;
        for (let i = 0; i <= gridLines; i++) {
            const y = padding.top + (chartHeight / gridLines) * i;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(width - padding.right, y);
            ctx.stroke();

            // Y-axis labels
            const value = maxVal - (range / gridLines) * i;
            ctx.fillStyle = this.colors.text;
            ctx.font = '11px Segoe UI, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(Math.round(value), padding.left - 10, y + 4);
        }

        // X-axis labels
        const labelStep = Math.max(1, Math.floor(data.labels.length / 10));
        data.labels.forEach((label, i) => {
            if (i % labelStep === 0 || i === data.labels.length - 1) {
                const x = padding.left + (chartWidth / (data.labels.length - 1 || 1)) * i;
                ctx.fillStyle = this.colors.text;
                ctx.font = '11px Segoe UI, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, x, height - padding.bottom + 25);
            }
        });

        // Draw datasets
        data.datasets.forEach(dataset => {
            const points = [];

            dataset.data.forEach((value, i) => {
                if (value === null || value === undefined) return;
                const x = padding.left + (chartWidth / (data.labels.length - 1 || 1)) * i;
                const y = padding.top + chartHeight - ((value - minVal) / range) * chartHeight;
                points.push({ x, y, value });
            });

            if (points.length === 0) return;

            // Draw area fill
            if (options.fill !== false) {
                ctx.beginPath();
                ctx.moveTo(points[0].x, padding.top + chartHeight);
                points.forEach(p => ctx.lineTo(p.x, p.y));
                ctx.lineTo(points[points.length - 1].x, padding.top + chartHeight);
                ctx.closePath();
                const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartHeight);
                gradient.addColorStop(0, dataset.color + '40');
                gradient.addColorStop(1, dataset.color + '05');
                ctx.fillStyle = gradient;
                ctx.fill();
            }

            // Draw line
            ctx.beginPath();
            ctx.strokeStyle = dataset.color;
            ctx.lineWidth = 2.5;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            if (points.length === 1) {
                ctx.arc(points[0].x, points[0].y, 3, 0, Math.PI * 2);
                ctx.fillStyle = dataset.color;
                ctx.fill();
            } else {
                points.forEach((p, i) => {
                    if (i === 0) ctx.moveTo(p.x, p.y);
                    else ctx.lineTo(p.x, p.y);
                });
                ctx.stroke();
            }

            // Draw dots
            points.forEach(p => {
                ctx.beginPath();
                ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                ctx.fillStyle = dataset.color;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
                ctx.fillStyle = '#fff';
                ctx.fill();
            });
        });

        // Draw legend at top if multiple datasets
        if (data.datasets.length > 1 && options.showLegend !== false) {
            let legendX = padding.left;
            data.datasets.forEach(ds => {
                ctx.beginPath();
                ctx.arc(legendX + 6, 14, 5, 0, Math.PI * 2);
                ctx.fillStyle = ds.color;
                ctx.fill();

                ctx.fillStyle = this.colors.text;
                ctx.font = '11px Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(ds.label, legendX + 16, 18);
                legendX += ctx.measureText(ds.label).width + 40;
            });
        }
    },

    /**
     * Draw a donut/pie chart
     * @param {string} canvasId - Canvas element ID
     * @param {Object} data - { labels: [], values: [], colors: [] }
     */
    drawDonutChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const size = 250;

        canvas.width = size * dpr;
        canvas.height = size * dpr;
        canvas.style.width = size + 'px';
        canvas.style.height = size + 'px';
        ctx.scale(dpr, dpr);

        const centerX = size / 2;
        const centerY = size / 2;
        const outerRadius = size / 2 - 10;
        const innerRadius = outerRadius * 0.6;

        const total = data.values.reduce((sum, v) => sum + v, 0);
        if (total === 0) {
            // Draw empty state
            ctx.beginPath();
            ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
            ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true);
            ctx.fillStyle = this.colors.grid;
            ctx.fill();

            ctx.fillStyle = this.colors.text;
            ctx.font = '13px Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Chưa có dữ liệu', centerX, centerY + 4);
            return;
        }

        let startAngle = -Math.PI / 2;

        data.values.forEach((value, i) => {
            if (value === 0) return;
            const sliceAngle = (value / total) * Math.PI * 2;

            ctx.beginPath();
            ctx.arc(centerX, centerY, outerRadius, startAngle, startAngle + sliceAngle);
            ctx.arc(centerX, centerY, innerRadius, startAngle + sliceAngle, startAngle, true);
            ctx.closePath();
            ctx.fillStyle = data.colors[i];
            ctx.fill();

            // Gap between slices
            ctx.strokeStyle = this.colors.bg;
            ctx.lineWidth = 2;
            ctx.stroke();

            startAngle += sliceAngle;
        });

        // Center text
        ctx.fillStyle = '#e8e8ff';
        ctx.font = 'bold 24px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(total, centerX, centerY - 2);
        ctx.fillStyle = this.colors.text;
        ctx.font = '11px Segoe UI, sans-serif';
        ctx.fillText('tong', centerX, centerY + 16);
    },

    /**
     * Draw a bar chart for stress levels
     * @param {string} canvasId
     * @param {Object} data - { labels: [], values: [] }
     */
    drawBarChart(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.parentElement.getBoundingClientRect();

        canvas.width = rect.width * dpr;
        canvas.height = (options.height || 250) * dpr;
        canvas.style.width = rect.width + 'px';
        canvas.style.height = (options.height || 250) + 'px';
        ctx.scale(dpr, dpr);

        const width = rect.width;
        const height = options.height || 250;
        const padding = { top: 20, right: 30, bottom: 50, left: 50 };
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;

        ctx.fillStyle = 'transparent';
        ctx.fillRect(0, 0, width, height);

        if (!data.labels || data.labels.length === 0) return;

        const maxVal = options.maxValue || 100;
        const barWidth = Math.min(40, (chartWidth / data.labels.length) * 0.6);
        const gap = chartWidth / data.labels.length;

        // Grid
        ctx.strokeStyle = this.colors.grid;
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(width - padding.right, y);
            ctx.stroke();

            ctx.fillStyle = this.colors.text;
            ctx.font = '11px Segoe UI, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(Math.round(maxVal - (maxVal / 5) * i), padding.left - 10, y + 4);
        }

        // Bars
        data.labels.forEach((label, i) => {
            const x = padding.left + gap * i + (gap - barWidth) / 2;
            const value = data.values[i] || 0;
            const barHeight = (value / maxVal) * chartHeight;
            const y = padding.top + chartHeight - barHeight;

            // Color based on stress level
            let color;
            if (value <= 30) color = this.colors.happy;
            else if (value <= 60) color = this.colors.neutral;
            else if (value <= 80) color = this.colors.stressed;
            else color = '#d63031';

            // Bar gradient
            const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartHeight);
            gradient.addColorStop(0, color);
            gradient.addColorStop(1, color + '60');

            ctx.beginPath();
            ctx.roundRect(x, y, barWidth, barHeight, [4, 4, 0, 0]);
            ctx.fillStyle = gradient;
            ctx.fill();

            // Value on top
            ctx.fillStyle = this.colors.text;
            ctx.font = '11px Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(value, x + barWidth / 2, y - 8);

            // Label
            ctx.fillText(label, x + barWidth / 2, height - padding.bottom + 20);
        });
    },

    /**
     * Map emotion to numeric score for charting
     * happy=80, neutral=50, sad=25, stressed=15
     */
    emotionToScore(emotion) {
        const map = {
            happy: 80,
            good: 70,
            neutral: 50,
            sad: 25,
            stressed: 15,
        };
        return map[emotion] || 50;
    },

    /**
     * Map score to emotion label
     */
    scoreToEmotionLabel(score) {
        if (score >= 70) return 'Vui vẻ';
        if (score >= 45) return 'Bình thường';
        if (score >= 20) return 'Buồn';
        return 'Stress';
    },

    /**
     * Format date for chart labels
     */
    formatDateLabel(dateStr) {
        const d = new Date(dateStr);
        return `${d.getDate()}/${d.getMonth() + 1}`;
    },
};
