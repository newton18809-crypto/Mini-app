const DashboardPage = {
    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-fade-up">
                <div class="stat-card" style="--card-accent:#8b5cf6" id="stat-users">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center">
                            <i class="ri-group-line text-accent-light text-lg"></i>
                        </div>
                        <span class="badge badge-info">Total</span>
                    </div>
                    <p class="text-2xl font-bold" id="d-total-users">--</p>
                    <p class="text-xs text-dark-200 mt-1">Usuarios registrados</p>
                </div>
                <div class="stat-card" style="--card-accent:#10b981" id="stat-premium">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl bg-cyber-green/15 flex items-center justify-center">
                            <i class="ri-vip-diamond-line text-cyber-green text-lg"></i>
                        </div>
                        <span class="badge badge-active">Activos</span>
                    </div>
                    <p class="text-2xl font-bold" id="d-premium-active">--</p>
                    <p class="text-xs text-dark-200 mt-1">Premium activos</p>
                </div>
                <div class="stat-card" style="--card-accent:#f59e0b" id="stat-stars">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl bg-cyber-orange/15 flex items-center justify-center">
                            <i class="ri-star-line text-cyber-orange text-lg"></i>
                        </div>
                        <span class="badge badge-warning">Stars</span>
                    </div>
                    <p class="text-2xl font-bold" id="d-total-stars">--</p>
                    <p class="text-xs text-dark-200 mt-1">Total Stars recibidas</p>
                </div>
                <div class="stat-card" style="--card-accent:#06b6d4" id="stat-referrals">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl bg-cyber-blue/15 flex items-center justify-center">
                            <i class="ri-gift-line text-cyber-blue text-lg"></i>
                        </div>
                        <span class="badge badge-info">Referidos</span>
                    </div>
                    <p class="text-2xl font-bold" id="d-total-referrals">--</p>
                    <p class="text-xs text-dark-200 mt-1">Referidos totales</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-fade-up" style="animation-delay:0.1s">
                <div class="glass-card rounded-2xl p-5 lg:col-span-2">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="font-semibold text-sm">Pagos — Últimos 30 días</h3>
                        <span class="text-[10px] text-dark-300">Stars por día</span>
                    </div>
                    <div class="chart-container"><canvas id="chart-payments"></canvas></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4">Estado Premium</h3>
                    <div class="chart-container" style="height:200px"><canvas id="chart-premium-status"></canvas></div>
                    <div class="mt-4 space-y-2" id="d-premium-breakdown"></div>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-fade-up" style="animation-delay:0.2s">
                <div class="glass-card rounded-2xl p-5">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="font-semibold text-sm">Vencen pronto</h3>
                        <span class="badge badge-warning"><i class="ri-alarm-warning-line mr-1"></i>24h</span>
                    </div>
                    <div id="d-expiring-soon" class="space-y-2 max-h-48 overflow-y-auto scrollbar-thin"></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="font-semibold text-sm">Top Referidores</h3>
                        <span class="badge badge-info"><i class="ri-trophy-line mr-1"></i>Top 5</span>
                    </div>
                    <div id="d-top-referrers" class="space-y-2 max-h-48 overflow-y-auto scrollbar-thin"></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="font-semibold text-sm"><i class="ri-pulse-line mr-1 text-cyber-green"></i>Sistema</h3>
                        <span class="badge badge-active" id="d-ws-badge"><i class="ri-wifi-line mr-1"></i>--</span>
                    </div>
                    <div class="space-y-3">
                        <div>
                            <div class="flex justify-between text-xs mb-1"><span class="text-dark-200">CPU</span><span id="d-sys-cpu">--%</span></div>
                            <div class="progress-bar"><div class="progress-bar-fill bg-cyber-green" id="d-sys-cpu-bar" style="width:0%"></div></div>
                        </div>
                        <div>
                            <div class="flex justify-between text-xs mb-1"><span class="text-dark-200">RAM</span><span id="d-sys-ram">--%</span></div>
                            <div class="progress-bar"><div class="progress-bar-fill bg-accent" id="d-sys-ram-bar" style="width:0%"></div></div>
                        </div>
                        <div class="flex justify-between text-xs pt-1 border-t border-white/5">
                            <span class="text-dark-200">Uptime</span><span id="d-sys-uptime">--</span>
                        </div>
                        <div class="flex justify-between text-xs">
                            <span class="text-dark-200">WS Conexiones</span><span id="d-sys-ws">--</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.loadData();
    },

    async loadData() {
        try {
            const [stats, growth, activity, topRef] = await Promise.all([
                API.dashboardStats(),
                API.growth(),
                API.activity(),
                API.referralTop(5),
            ]);

            // Stats cards
            this.setVal('d-total-users', stats.users?.total || 0);
            this.setVal('d-premium-active', (stats.premium?.active || 0) + (stats.premium?.permanent || 0));
            this.setVal('d-total-stars', stats.payments?.totalStars || 0);
            this.setVal('d-total-referrals', stats.referrals?.total || 0);

            // Payments chart
            if (growth.payments?.length) {
                const labels = growth.payments.map(d => d.date.slice(5));
                ChartManager.createLine('chart-payments', labels, [
                    { label: 'Stars', data: growth.payments.map(d => d.stars), color: '#f59e0b' },
                    { label: 'Pagos', data: growth.payments.map(d => d.count), color: '#8b5cf6' },
                ]);
            }

            // Premium status doughnut
            const pStats = stats.premium || {};
            ChartManager.createDoughnut('chart-premium-status',
                ['Activos', 'Permanentes', 'Expirados'],
                [pStats.active || 0, pStats.permanent || 0, pStats.expired || 0],
                ['#10b981', '#8b5cf6', '#ef4444']
            );

            document.getElementById('d-premium-breakdown').innerHTML = `
                <div class="flex justify-between text-xs"><span class="text-dark-200">Activos</span><span class="font-medium text-cyber-green">${pStats.active || 0}</span></div>
                <div class="flex justify-between text-xs"><span class="text-dark-200">Permanentes</span><span class="font-medium text-accent-light">${pStats.permanent || 0}</span></div>
                <div class="flex justify-between text-xs"><span class="text-dark-200">Expirados</span><span class="font-medium text-cyber-red">${pStats.expired || 0}</span></div>
                <div class="flex justify-between text-xs"><span class="text-dark-200">Total</span><span class="font-bold">${pStats.total || 0}</span></div>
            `;

            // Expiring soon
            const expEl = document.getElementById('d-expiring-soon');
            if (activity.expiringSoon?.length) {
                expEl.innerHTML = activity.expiringSoon.map(u => `
                    <div class="flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.02]">
                        <code class="text-xs text-dark-100">${u.id}</code>
                        <span class="badge badge-warning">${u.remaining}</span>
                    </div>
                `).join('');
            } else {
                expEl.innerHTML = '<p class="text-xs text-dark-300 text-center py-4">Ninguno por vencer</p>';
            }

            // Top referrers
            const refEl = document.getElementById('d-top-referrers');
            if (topRef.top?.length) {
                const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
                refEl.innerHTML = topRef.top.map((u, i) => `
                    <div class="flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.02]">
                        <div class="flex items-center gap-2">
                            <span>${medals[i] || '🎯'}</span>
                            <div>
                                <p class="text-xs font-medium">${u.username ? '@' + u.username : u.firstName || u.userId}</p>
                                <p class="text-[10px] text-dark-300">${u.totalMinutesEarned}min ganados</p>
                            </div>
                        </div>
                        <span class="badge badge-active">${u.totalInvites} inv.</span>
                    </div>
                `).join('');
            } else {
                refEl.innerHTML = '<p class="text-xs text-dark-300 text-center py-4">Sin referidos aún</p>';
            }

        } catch (err) {
            Toast.error('Error cargando dashboard: ' + err.message);
        }
    },

    setVal(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = typeof val === 'number' ? val.toLocaleString() : val;
    },

    onWsUpdate(type, data) {
        if (type === 'dashboard') {
            this.setVal('d-total-users', data.users?.total || 0);
            this.setVal('d-premium-active', (data.premium?.active || 0) + (data.premium?.permanent || 0));
            this.setVal('d-total-stars', data.payments?.totalStars || 0);
            this.setVal('d-total-referrals', data.referrals?.total || 0);
        }
        if (type === 'system') {
            this.setVal('d-sys-cpu', (data.cpu?.usage || 0) + '%');
            this.setVal('d-sys-ram', (data.memory?.usagePercent || 0) + '%');
            this.setVal('d-sys-uptime', data.uptime?.process || '--');
            this.setVal('d-sys-ws', data.wsConnections || 0);
            const cpuBar = document.getElementById('d-sys-cpu-bar');
            const ramBar = document.getElementById('d-sys-ram-bar');
            if (cpuBar) cpuBar.style.width = (data.cpu?.usage || 0) + '%';
            if (ramBar) ramBar.style.width = (data.memory?.usagePercent || 0) + '%';
        }
        if (type === 'connections') {
            this.setVal('d-sys-ws', data.count || 0);
            this.setVal('d-ws-badge', (data.count || 0) + ' WS');
        }
    },
};
