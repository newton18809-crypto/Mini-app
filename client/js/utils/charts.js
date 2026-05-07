const ChartManager = {
    instances: {},

    defaults() {
        Chart.defaults.color = '#94a3b8';
        Chart.defaults.borderColor = 'rgba(255,255,255,0.05)';
        Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
        Chart.defaults.font.size = 11;
        Chart.defaults.plugins.legend.display = false;
    },

    destroy(id) {
        if (this.instances[id]) {
            this.instances[id].destroy();
            delete this.instances[id];
        }
    },

    createLine(canvasId, labels, datasets, options = {}) {
        this.destroy(canvasId);
        const ctx = document.getElementById(canvasId)?.getContext('2d');
        if (!ctx) return null;

        const gradient = ctx.createLinearGradient(0, 0, 0, 250);
        gradient.addColorStop(0, 'rgba(139,92,246,0.3)');
        gradient.addColorStop(1, 'rgba(139,92,246,0)');

        const chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: datasets.map((ds, i) => ({
                    label: ds.label || '',
                    data: ds.data,
                    borderColor: ds.color || '#8b5cf6',
                    backgroundColor: i === 0 ? gradient : 'transparent',
                    borderWidth: 2,
                    fill: i === 0,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointHoverBackgroundColor: ds.color || '#8b5cf6',
                    ...ds,
                })),
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: { grid: { display: false }, ticks: { maxTicksLimit: 7 } },
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.03)' } },
                },
                plugins: {
                    tooltip: {
                        backgroundColor: 'rgba(15,23,42,0.9)',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 8,
                        titleFont: { weight: '600' },
                    },
                },
                ...options,
            },
        });
        this.instances[canvasId] = chart;
        return chart;
    },

    createDoughnut(canvasId, labels, data, colors) {
        this.destroy(canvasId);
        const ctx = document.getElementById(canvasId)?.getContext('2d');
        if (!ctx) return null;

        const chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data,
                    backgroundColor: colors,
                    borderWidth: 0,
                    hoverOffset: 6,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: { display: true, position: 'bottom', labels: { padding: 15, usePointStyle: true, pointStyleWidth: 8 } },
                    tooltip: {
                        backgroundColor: 'rgba(15,23,42,0.9)',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 8,
                    },
                },
            },
        });
        this.instances[canvasId] = chart;
        return chart;
    },

    createBar(canvasId, labels, data, color = '#8b5cf6') {
        this.destroy(canvasId);
        const ctx = document.getElementById(canvasId)?.getContext('2d');
        if (!ctx) return null;

        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    data,
                    backgroundColor: color + '40',
                    borderColor: color,
                    borderWidth: 1,
                    borderRadius: 4,
                    maxBarThickness: 20,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { grid: { display: false }, ticks: { maxTicksLimit: 7 } },
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.03)' } },
                },
                plugins: {
                    tooltip: {
                        backgroundColor: 'rgba(15,23,42,0.9)',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 8,
                    },
                },
            },
        });
        this.instances[canvasId] = chart;
        return chart;
    },
};

ChartManager.defaults();
