const ReferralsPage = {
    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Referidos</h2>
                    <p class="text-xs text-dark-200">Sistema de referidos y recompensas</p>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 animate-fade-up" style="animation-delay:0.05s">
                <div class="stat-card" style="--card-accent:#06b6d4">
                    <p class="text-xs text-dark-200 mb-1">Usuarios</p>
                    <p class="text-xl font-bold" id="ref-total-users">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#10b981">
                    <p class="text-xs text-dark-200 mb-1">Total referidos</p>
                    <p class="text-xl font-bold text-cyber-green" id="ref-total">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#8b5cf6">
                    <p class="text-xs text-dark-200 mb-1">Referidores activos</p>
                    <p class="text-xl font-bold text-accent-light" id="ref-active">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#f59e0b">
                    <p class="text-xs text-dark-200 mb-1">Minutos otorgados</p>
                    <p class="text-xl font-bold text-cyber-orange" id="ref-minutes">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#ef4444">
                    <p class="text-xs text-dark-200 mb-1">En cooldown</p>
                    <p class="text-xl font-bold text-cyber-red" id="ref-cooldown">--</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-fade-up" style="animation-delay:0.1s">
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4"><i class="ri-trophy-line mr-1 text-cyber-orange"></i>Top Referidores</h3>
                    <div id="ref-top-list" class="space-y-2"></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4">Distribución de invitaciones</h3>
                    <div class="chart-container" style="height:200px"><canvas id="chart-referrals"></canvas></div>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.15s">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="font-semibold text-sm">Todos los referidores</h3>
                </div>
                <div class="overflow-x-auto rounded-xl border border-white/5 max-h-96 overflow-y-auto scrollbar-thin">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Usuario</th>
                                <th>Invitaciones</th>
                                <th>Ciclo actual</th>
                                <th>Min. ganados</th>
                                <th>Cooldown</th>
                                <th>Referido por</th>
                            </tr>
                        </thead>
                        <tbody id="referrals-tbody">
                            <tr><td colspan="6" class="text-center text-dark-300 py-8">Cargando...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        this.loadData();
    },

    async loadData() {
        try {
            const [stats, top, list] = await Promise.all([
                API.referralStats(),
                API.referralTop(10),
                API.referralList(),
            ]);

            // Stats
            document.getElementById('ref-total-users').textContent = stats.totalUsers || 0;
            document.getElementById('ref-total').textContent = stats.totalReferrals || 0;
            document.getElementById('ref-active').textContent = stats.activeReferrers || 0;
            document.getElementById('ref-minutes').textContent = (stats.totalMinutesGiven || 0).toLocaleString();
            document.getElementById('ref-cooldown').textContent = stats.onCooldown || 0;

            // Top list
            const medals = ['🥇', '🥈', '🥉'];
            const topEl = document.getElementById('ref-top-list');
            if (top.top?.length) {
                topEl.innerHTML = top.top.map((u, i) => `
                    <div class="flex items-center justify-between py-2.5 px-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                        <div class="flex items-center gap-3">
                            <span class="text-lg">${medals[i] || `<span class="text-xs text-dark-300 w-6 text-center inline-block">#${i+1}</span>`}</span>
                            <div>
                                <p class="text-sm font-medium">${u.username ? '@' + u.username : u.firstName || u.userId}</p>
                                <p class="text-[10px] text-dark-300">${u.totalMinutesEarned}min ganados</p>
                            </div>
                        </div>
                        <span class="badge badge-active">${u.totalInvites} inv.</span>
                    </div>
                `).join('');

                // Chart
                ChartManager.createBar('chart-referrals',
                    top.top.map(u => u.username ? '@' + u.username.slice(0, 8) : u.userId.slice(0, 8)),
                    top.top.map(u => u.totalInvites),
                    '#06b6d4'
                );
            } else {
                topEl.innerHTML = '<p class="text-xs text-dark-300 text-center py-4">Sin referidores aún</p>';
            }

            // Full table
            const tbody = document.getElementById('referrals-tbody');
            if (list.users?.length) {
                const sorted = list.users.sort((a, b) => b.totalInvites - a.totalInvites);
                tbody.innerHTML = sorted.map(u => {
                    const onCooldown = u.cooldownUntil && new Date(u.cooldownUntil).getTime() > Date.now();
                    return `
                        <tr>
                            <td>
                                <p class="font-medium text-xs">${u.username ? '@' + u.username : u.firstName || '--'}</p>
                                <p class="text-[10px] text-dark-300">${u.userId}</p>
                            </td>
                            <td><span class="badge badge-active">${u.totalInvites}</span></td>
                            <td>${u.cycleInvites}</td>
                            <td class="text-cyber-orange">${u.totalMinutesEarned}min</td>
                            <td>${onCooldown
                                ? '<span class="badge badge-warning"><i class="ri-timer-line mr-1"></i>Sí</span>'
                                : '<span class="text-dark-300 text-xs">No</span>'
                            }</td>
                            <td class="text-dark-200 text-xs">${u.referredBy || '--'}</td>
                        </tr>
                    `;
                }).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center text-dark-300 py-8">Sin datos</td></tr>';
            }
        } catch (err) {
            Toast.error('Error cargando referidos: ' + err.message);
        }
    },
};
