const UsersPage = {
    currentSearch: '',
    currentOffset: 0,
    limit: 30,

    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Usuarios</h2>
                    <p class="text-xs text-dark-200">Gestión de usuarios del bot</p>
                </div>
                <div class="flex gap-2">
                    <button onclick="UsersPage.exportCSV()" class="btn-ghost flex items-center gap-2 text-xs">
                        <i class="ri-download-line"></i>CSV
                    </button>
                    <span class="badge badge-info" id="u-total-badge">--</span>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.1s">
                <div class="flex flex-col sm:flex-row gap-3 mb-4">
                    <div class="relative flex-1">
                        <i class="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-dark-300"></i>
                        <input type="text" id="user-search" placeholder="Buscar por ID o nombre..."
                            class="input-glass pl-10" onkeyup="UsersPage.onSearch(event)">
                    </div>
                    <button onclick="UsersPage.loadUsers()" class="btn-ghost flex items-center gap-2">
                        <i class="ri-refresh-line"></i>Refrescar
                    </button>
                </div>

                <div class="overflow-x-auto rounded-xl border border-white/5">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Nombre</th>
                                <th>Número</th>
                                <th>Conectado</th>
                                <th>Cantidad</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="users-tbody">
                            <tr><td colspan="6" class="text-center text-dark-300 py-8">Cargando...</td></tr>
                        </tbody>
                    </table>
                </div>

                <div class="flex items-center justify-between mt-4">
                    <p class="text-xs text-dark-300" id="u-pagination-info">--</p>
                    <div class="flex gap-2">
                        <button onclick="UsersPage.prevPage()" class="btn-ghost text-xs" id="u-btn-prev" disabled>Anterior</button>
                        <button onclick="UsersPage.nextPage()" class="btn-ghost text-xs" id="u-btn-next" disabled>Siguiente</button>
                    </div>
                </div>
            </div>
        `;

        this.loadUsers();
    },

    async loadUsers() {
        try {
            const data = await API.users(this.currentSearch, this.limit, this.currentOffset);
            const tbody = document.getElementById('users-tbody');

            if (!data.rows?.length) {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center text-dark-300 py-8">No se encontraron usuarios</td></tr>';
            } else {
                tbody.innerHTML = data.rows.map(u => `
                    <tr>
                        <td><code class="text-xs bg-white/5 px-2 py-0.5 rounded">${u.from_id || '--'}</code></td>
                        <td class="font-medium">${this.esc(u.pushname || '--')}</td>
                        <td class="text-dark-200">${u.numero || '--'}</td>
                        <td>${u.conectado === '1'
                            ? '<span class="badge badge-active"><i class="ri-wifi-line mr-1"></i>Sí</span>'
                            : '<span class="badge badge-expired">No</span>'
                        }</td>
                        <td>${u.quantidade || '0'}</td>
                        <td>
                            <button onclick="UsersPage.viewUser('${u.from_id}')" class="btn-ghost text-xs py-1 px-2">
                                <i class="ri-eye-line"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');
            }

            const total = data.total || 0;
            document.getElementById('u-total-badge').textContent = `${total} usuarios`;
            document.getElementById('u-pagination-info').textContent =
                `Mostrando ${this.currentOffset + 1}-${Math.min(this.currentOffset + this.limit, total)} de ${total}`;
            document.getElementById('u-btn-prev').disabled = this.currentOffset === 0;
            document.getElementById('u-btn-next').disabled = this.currentOffset + this.limit >= total;
        } catch (err) {
            Toast.error('Error cargando usuarios: ' + err.message);
        }
    },

    onSearch(e) {
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => {
            this.currentSearch = e.target.value.trim();
            this.currentOffset = 0;
            this.loadUsers();
        }, 300);
    },

    prevPage() { this.currentOffset = Math.max(0, this.currentOffset - this.limit); this.loadUsers(); },
    nextPage() { this.currentOffset += this.limit; this.loadUsers(); },

    async viewUser(id) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
        overlay.innerHTML = `
            <div class="modal-content">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="font-bold">Usuario: ${id}</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" class="p-1 rounded-lg hover:bg-white/10">
                        <i class="ri-close-line text-lg"></i>
                    </button>
                </div>
                <div class="space-y-3" id="user-detail-content">
                    <div class="skeleton h-8 w-full"></div>
                    <div class="skeleton h-8 w-3/4"></div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        try {
            const [premiumData] = await Promise.all([
                API.premiumUser(id).catch(() => null),
            ]);

            const detailEl = document.getElementById('user-detail-content');
            if (!detailEl) return;

            const rows = [];
            rows.push(this._detailRow('ID', id));

            if (premiumData && !premiumData.error) {
                const badgeClass = { active: 'badge-active', permanent: 'badge-permanent', expired: 'badge-expired' }[premiumData.status] || 'badge-warning';
                const label = { active: 'Activo', permanent: 'Permanente', expired: 'Vencido' }[premiumData.status] || premiumData.status;
                rows.push(this._detailRow('Premium', `<span class="badge ${badgeClass}">${label}</span>`));
                if (premiumData.remaining) rows.push(this._detailRow('Tiempo restante', premiumData.remaining));
                if (premiumData.expiresAt) rows.push(this._detailRow('Vence', new Date(premiumData.expiresAt).toLocaleString('es')));
            } else {
                rows.push(this._detailRow('Premium', '<span class="text-dark-300">No premium</span>'));
            }

            detailEl.innerHTML = rows.join('');
        } catch (err) {
            const detailEl = document.getElementById('user-detail-content');
            if (detailEl) detailEl.innerHTML = `<p class="text-cyber-red text-xs">Error: ${err.message}</p>`;
        }
    },

    _detailRow(label, value) {
        return `<div class="flex items-center justify-between py-2 border-b border-white/5">
            <span class="text-xs text-dark-200">${label}</span>
            <span class="text-xs font-medium">${value}</span>
        </div>`;
    },

    exportCSV() {
        const rows = document.querySelectorAll('#users-tbody tr');
        if (!rows.length) return;
        let csv = 'ID,Nombre,Numero,Conectado,Cantidad\n';
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 5) {
                csv += Array.from(cells).slice(0, 5).map(c => '"' + c.textContent.trim().replace(/"/g, '""') + '"').join(',') + '\n';
            }
        });
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `usuarios_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        Toast.success('CSV descargado');
    },

    esc(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    },
};
