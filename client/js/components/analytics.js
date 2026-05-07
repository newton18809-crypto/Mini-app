const AnalyticsPage = {
    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Analytics</h2>
                    <p class="text-xs text-dark-200">Estadísticas y métricas del bot</p>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-fade-up" style="animation-delay:0.05s">
                <div class="stat-card" style="--card-accent:#8b5cf6">
                    <div class="flex items-center gap-2 mb-1">
                        <i class="ri-group-line text-accent-light"></i>
                        <p class="text-xs text-dark-200">Usuarios</p>
                    </div>
                    <p class="text-2xl font-bold" id="a-users">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#10b981">
                    <div class="flex items-center gap-2 mb-1">
                        <i class="ri-vip-diamond-line text-cyber-green"></i>
                        <p class="text-xs text-dark-200">Premium activos</p>
                    </div>
                    <p class="text-2xl font-bold" id="a-premium">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#f59e0b">
                    <div class="flex items-center gap-2 mb-1">
                        <i class="ri-star-line text-cyber-orange"></i>
                        <p class="text-xs text-dark-200">Stars totales</p>
                    </div>
                    <p class="text-2xl font-bold" id="a-stars">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#06b6d4">
                    <div class="flex items-center gap-2 mb-1">
                        <i class="ri-database-2-line text-cyber-blue"></i>
                        <p class="text-xs text-dark-200">Clientes DB</p>
                    </div>
                    <p class="text-2xl font-bold" id="a-db">--</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-fade-up" style="animation-delay:0.1s">
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4">Pagos por día (30 días)</h3>
                    <div class="chart-container"><canvas id="chart-analytics-payments"></canvas></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4">Stars por día (30 días)</h3>
                    <div class="chart-container"><canvas id="chart-analytics-stars"></canvas></div>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-fade-up" style="animation-delay:0.15s">
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4">Distribución Premium</h3>
                    <div class="chart-container" style="height:220px"><canvas id="chart-analytics-premium"></canvas></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4"><i class="ri-alarm-warning-line mr-1 text-cyber-orange"></i>Actividad reciente</h3>
                    <div class="space-y-3" id="a-activity"></div>
                </div>
            </div>
        `;

        this.loadData();
    },

    async loadData() {
        try {
            const [stats, growth, activity] = await Promise.all([
                API.dashboardStats(),
                API.growth(),
                API.activity(),
            ]);

            // Stats
            document.getElementById('a-users').textContent = (stats.users?.total || 0).toLocaleString();
            document.getElementById('a-premium').textContent = (stats.premium?.active || 0) + (stats.premium?.permanent || 0);
            document.getElementById('a-stars').textContent = (stats.payments?.totalStars || 0).toLocaleString();
            document.getElementById('a-db').textContent = (stats.users?.dbClients || 0).toLocaleString();

            // Charts
            if (growth.payments?.length) {
                const labels = growth.payments.map(d => d.date.slice(5));
                ChartManager.createLine('chart-analytics-payments', labels, [
                    { label: 'Pagos', data: growth.payments.map(d => d.count), color: '#8b5cf6' },
                ]);
                ChartManager.createLine('chart-analytics-stars', labels, [
                    { label: 'Stars', data: growth.payments.map(d => d.stars), color: '#f59e0b' },
                ]);
            }

            // Premium doughnut
            const p = stats.premium || {};
            ChartManager.createDoughnut('chart-analytics-premium',
                ['Activos', 'Permanentes', 'Expirados'],
                [p.active || 0, p.permanent || 0, p.expired || 0],
                ['#10b981', '#8b5cf6', '#ef4444']
            );

            // Activity
            const actEl = document.getElementById('a-activity');
            const items = [];
            if (activity.expiringSoon?.length) {
                items.push(`<div class="flex items-center gap-2 text-xs text-cyber-orange"><i class="ri-alarm-warning-line"></i>${activity.expiringSoon.length} usuarios por vencer (24h)</div>`);
            }
            if (activity.recentlyExpired?.length) {
                items.push(`<div class="flex items-center gap-2 text-xs text-cyber-red"><i class="ri-time-line"></i>${activity.recentlyExpired.length} vencieron esta semana</div>`);
            }
            items.push(`<div class="flex items-center gap-2 text-xs text-cyber-green"><i class="ri-vip-diamond-line"></i>${activity.totalActive || 0} premium activos ahora</div>`);
            items.push(`<div class="flex items-center gap-2 text-xs text-accent-light"><i class="ri-infinity-line"></i>${activity.totalPermanent || 0} permanentes</div>`);
            actEl.innerHTML = items.join('');
        } catch (err) {
            Toast.error('Error cargando analytics: ' + err.message);
        }
    },
};
