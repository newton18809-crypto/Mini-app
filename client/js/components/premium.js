const PremiumPage = {
    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Premium</h2>
                    <p class="text-xs text-dark-200">Gestión de suscripciones premium</p>
                </div>
                <div class="flex gap-2">
                    <button onclick="PremiumPage.showAddModal()" class="btn-primary flex items-center gap-2">
                        <i class="ri-add-line"></i>Agregar
                    </button>
                    <button onclick="PremiumPage.cleanExpired()" class="btn-ghost flex items-center gap-2 text-xs">
                        <i class="ri-delete-bin-line"></i>Limpiar vencidos
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-4 gap-4 animate-fade-up" style="animation-delay:0.05s">
                <div class="stat-card" style="--card-accent:#8b5cf6">
                    <p class="text-xs text-dark-200 mb-1">Total</p>
                    <p class="text-xl font-bold" id="p-total">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#10b981">
                    <p class="text-xs text-dark-200 mb-1">Activos</p>
                    <p class="text-xl font-bold text-cyber-green" id="p-active">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#a78bfa">
                    <p class="text-xs text-dark-200 mb-1">Permanentes</p>
                    <p class="text-xl font-bold text-accent-light" id="p-permanent">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#ef4444">
                    <p class="text-xs text-dark-200 mb-1">Expirados</p>
                    <p class="text-xl font-bold text-cyber-red" id="p-expired">--</p>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.1s">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="font-semibold text-sm">Lista de usuarios premium</h3>
                    <button onclick="PremiumPage.loadList()" class="btn-ghost text-xs py-1 px-3">
                        <i class="ri-refresh-line mr-1"></i>Refrescar
                    </button>
                </div>
                <div class="overflow-x-auto rounded-xl border border-white/5">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Estado</th>
                                <th>Tiempo restante</th>
                                <th>Vence</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="premium-tbody">
                            <tr><td colspan="5" class="text-center text-dark-300 py-8">Cargando...</td></tr>
                        </tbody>
                    </table>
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
            const stats = await API.premiumStats();
            document.getElementById('p-total').textContent = stats.total || 0;
            document.getElementById('p-active').textContent = stats.active || 0;
            document.getElementById('p-permanent').textContent = stats.permanent || 0;
            document.getElementById('p-expired').textContent = stats.expired || 0;
        } catch {}
    },

    async loadList() {
        try {
            const data = await API.premiumList();
            const tbody = document.getElementById('premium-tbody');

            if (!data.users?.length) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center text-dark-300 py-8">No hay usuarios premium</td></tr>';
                return;
            }

            const sorted = data.users.sort((a, b) => {
                const order = { permanent: 0, active: 1, expired: 2, invalid: 3 };
                return (order[a.status] || 9) - (order[b.status] || 9);
            });

            tbody.innerHTML = sorted.map(u => {
                const badgeClass = { active: 'badge-active', permanent: 'badge-permanent', expired: 'badge-expired' }[u.status] || 'badge-warning';
                const statusLabel = { active: 'Activo', permanent: 'Permanente', expired: 'Vencido' }[u.status] || u.status;
                const expDate = u.expiresAt ? new Date(u.expiresAt).toLocaleString('es') : '--';

                return `
                    <tr>
                        <td><code class="text-xs bg-white/5 px-2 py-0.5 rounded">${u.id}</code></td>
                        <td><span class="badge ${badgeClass}">${statusLabel}</span></td>
                        <td class="font-medium">${u.remaining}</td>
                        <td class="text-dark-200 text-xs">${expDate}</td>
                        <td class="flex gap-1">
                            <button onclick="PremiumPage.showExtendModal('${u.id}')" class="btn-ghost text-xs py-1 px-2" title="Extender">
                                <i class="ri-time-line"></i>
                            </button>
                            <button onclick="PremiumPage.removeUser('${u.id}')" class="btn-danger text-xs py-1 px-2" title="Quitar">
                                <i class="ri-delete-bin-line"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (err) {
            Toast.error('Error cargando premium: ' + err.message);
        }
    },

    showAddModal() {
        this._showModal('Agregar Premium', 'add');
    },

    showExtendModal(id) {
        this._showModal('Extender Premium', 'extend', id);
    },

    _showModal(title, action, prefillId = '') {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
        overlay.innerHTML = `
            <div class="modal-content">
                <div class="flex items-center justify-between mb-5">
                    <h3 class="font-bold">${title}</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" class="p-1 rounded-lg hover:bg-white/10">
                        <i class="ri-close-line text-lg"></i>
                    </button>
                </div>
                <div class="space-y-4">
                    <div>
                        <label class="text-xs text-dark-200 mb-1 block">User ID</label>
                        <input type="text" id="modal-id" value="${prefillId}" placeholder="7046308321" class="input-glass" ${prefillId ? 'readonly' : ''}>
                    </div>
                    <div>
                        <label class="text-xs text-dark-200 mb-1 block">Duración</label>
                        <input type="text" id="modal-duration" placeholder="1d, 1s, 1m, 1a, perm" class="input-glass">
                        <p class="text-[10px] text-dark-300 mt-1">d=día, s=semana, m=mes, a=año, h=hora, perm=permanente</p>
                    </div>
                    <div class="flex gap-2 pt-2">
                        <button onclick="PremiumPage.submitModal('${action}')" class="btn-primary flex-1">
                            <i class="ri-check-line mr-1"></i>Confirmar
                        </button>
                        <button onclick="this.closest('.modal-overlay').remove()" class="btn-ghost">Cancelar</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        setTimeout(() => document.getElementById(prefillId ? 'modal-duration' : 'modal-id').focus(), 100);
    },

    async submitModal(action) {
        const id = document.getElementById('modal-id').value.trim();
        const duration = document.getElementById('modal-duration').value.trim();
        if (!id || !duration) { Toast.warning('Completa todos los campos'); return; }

        try {
            const result = action === 'extend'
                ? await API.premiumExtend(id, duration)
                : await API.premiumAdd(id, duration);

            if (result.ok) {
                Toast.success(`Premium ${action === 'extend' ? 'extendido' : 'agregado'} correctamente`);
                document.querySelector('.modal-overlay')?.remove();
                this.loadData();
            } else {
                Toast.error(result.error || 'Error');
            }
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async removeUser(id) {
        if (!confirm(`¿Quitar premium a ${id}?`)) return;
        try {
            await API.premiumRemove(id);
            Toast.success('Premium removido');
            this.loadData();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async cleanExpired() {
        try {
            const result = await API.premiumClean();
            Toast.success(`Limpiados: ${result.removed} vencidos`);
            this.loadData();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    onWsUpdate(type, data) {
        if (type === 'premium_list' && data.users) {
            // Auto-refresh list
        }
    },
};
