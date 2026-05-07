const PaymentsPage = {
    currentOffset: 0,
    limit: 30,

    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Pagos</h2>
                    <p class="text-xs text-dark-200">Historial de pagos con Telegram Stars</p>
                </div>
                <button onclick="PaymentsPage.exportCSV()" class="btn-ghost flex items-center gap-2 text-xs">
                    <i class="ri-download-line"></i>CSV
                </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-up" style="animation-delay:0.05s">
                <div class="stat-card" style="--card-accent:#f59e0b">
                    <p class="text-xs text-dark-200 mb-1">Total pagos</p>
                    <p class="text-xl font-bold" id="pay-total">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#8b5cf6">
                    <p class="text-xs text-dark-200 mb-1">Total Stars</p>
                    <p class="text-xl font-bold text-accent-light" id="pay-stars">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#06b6d4">
                    <p class="text-xs text-dark-200 mb-1">Promedio por pago</p>
                    <p class="text-xl font-bold text-cyber-blue" id="pay-avg">--</p>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.1s">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="font-semibold text-sm">Stars — Últimos 30 días</h3>
                </div>
                <div class="chart-container"><canvas id="chart-payments-detail"></canvas></div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.15s">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="font-semibold text-sm">Historial de pagos</h3>
                    <button onclick="PaymentsPage.loadList()" class="btn-ghost text-xs py-1 px-3">
                        <i class="ri-refresh-line mr-1"></i>Refrescar
                    </button>
                </div>
                <div class="overflow-x-auto rounded-xl border border-white/5">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>ID Cargo</th>
                                <th>Usuario</th>
                                <th>Stars</th>
                                <th>Plan</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody id="payments-tbody">
                            <tr><td colspan="5" class="text-center text-dark-300 py-8">Cargando...</td></tr>
                        </tbody>
                    </table>
                </div>
                <div class="flex items-center justify-between mt-4">
                    <p class="text-xs text-dark-300" id="pay-pagination">--</p>
                    <div class="flex gap-2">
                        <button onclick="PaymentsPage.prevPage()" class="btn-ghost text-xs" id="pay-prev" disabled>Anterior</button>
                        <button onclick="PaymentsPage.nextPage()" class="btn-ghost text-xs" id="pay-next" disabled>Siguiente</button>
                    </div>
                </div>
            </div>
        `;

        this.loadData();
    },

    async loadData() {
        await Promise.all([this.loadStats(), this.loadList()]);
    },

    async loadStats() {
        try {
            const stats = await API.paymentStats();
            document.getElementById('pay-total').textContent = (stats.totalPayments || 0).toLocaleString();
            document.getElementById('pay-stars').textContent = (stats.totalStars || 0).toLocaleString();
            document.getElementById('pay-avg').textContent = stats.avgStarsPerPayment || 0;

            if (stats.dailyData?.length) {
                const labels = stats.dailyData.map(d => d.date.slice(5));
                ChartManager.createBar('chart-payments-detail', labels, stats.dailyData.map(d => d.stars), '#f59e0b');
            }
        } catch {}
    },

    async loadList() {
        try {
            const data = await API.payments(this.limit, this.currentOffset);
            const tbody = document.getElementById('payments-tbody');

            if (!data.items?.length) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center text-dark-300 py-8">No hay pagos registrados</td></tr>';
                return;
            }

            tbody.innerHTML = data.items.map(p => `
                <tr>
                    <td><code class="text-[10px] bg-white/5 px-1.5 py-0.5 rounded">${p.chargeId?.slice(0, 16) || '--'}...</code></td>
                    <td>
                        <div>
                            <p class="font-medium text-xs">${p.first_name || '--'}</p>
                            <p class="text-[10px] text-dark-300">ID: ${p.user_id || '--'}</p>
                        </div>
                    </td>
                    <td><span class="badge badge-warning"><i class="ri-star-fill mr-1"></i>${p.total_amount || 0}</span></td>
                    <td class="text-xs text-dark-200">${p.plan || '--'}</td>
                    <td class="text-xs text-dark-200">${p.paid_at ? new Date(p.paid_at).toLocaleString('es') : '--'}</td>
                </tr>
            `).join('');

            document.getElementById('pay-pagination').textContent =
                `${this.currentOffset + 1}-${Math.min(this.currentOffset + this.limit, data.total)} de ${data.total}`;
            document.getElementById('pay-prev').disabled = this.currentOffset === 0;
            document.getElementById('pay-next').disabled = this.currentOffset + this.limit >= data.total;
        } catch (err) {
            Toast.error('Error cargando pagos: ' + err.message);
        }
    },

    prevPage() { this.currentOffset = Math.max(0, this.currentOffset - this.limit); this.loadList(); },
    nextPage() { this.currentOffset += this.limit; this.loadList(); },

    exportCSV() {
        const rows = document.querySelectorAll('#payments-tbody tr');
        if (!rows.length) return;
        let csv = 'ID_Cargo,Usuario,User_ID,Stars,Plan,Fecha\n';
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 5) {
                const chargeId = cells[0]?.textContent?.trim() || '';
                const userName = cells[1]?.querySelector('.font-medium')?.textContent?.trim() || '';
                const userId = cells[1]?.querySelector('.text-dark-300')?.textContent?.replace('ID: ', '')?.trim() || '';
                const stars = cells[2]?.textContent?.trim() || '';
                const plan = cells[3]?.textContent?.trim() || '';
                const date = cells[4]?.textContent?.trim() || '';
                csv += [chargeId, userName, userId, stars, plan, date].map(v => '"' + v.replace(/"/g, '""') + '"').join(',') + '\n';
            }
        });
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pagos_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        Toast.success('CSV descargado');
    },
};
