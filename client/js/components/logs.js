const LogsPage = {
    currentType: 'app',

    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Logs</h2>
                    <p class="text-xs text-dark-200">Registros del panel admin</p>
                </div>
                <div class="flex gap-2">
                    <button onclick="LogsPage.setType('app')" class="btn-ghost text-xs" id="log-btn-app">App</button>
                    <button onclick="LogsPage.setType('security')" class="btn-ghost text-xs" id="log-btn-security">Seguridad</button>
                    <button onclick="LogsPage.loadLogs()" class="btn-ghost text-xs">
                        <i class="ri-refresh-line mr-1"></i>Refrescar
                    </button>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.05s">
                <div id="logs-container" class="code-viewer font-mono text-xs leading-relaxed max-h-[600px]">
                    Cargando logs...
                </div>
            </div>
        `;

        this.setType('app');
    },

    setType(type) {
        this.currentType = type;
        document.getElementById('log-btn-app').className = type === 'app'
            ? 'btn-primary text-xs' : 'btn-ghost text-xs';
        document.getElementById('log-btn-security').className = type === 'security'
            ? 'btn-primary text-xs' : 'btn-ghost text-xs';
        this.loadLogs();
    },

    async loadLogs() {
        try {
            const data = await API.logs(this.currentType, 200);
            const container = document.getElementById('logs-container');

            if (!data.logs?.length) {
                container.textContent = 'No hay logs disponibles.';
                return;
            }

            container.innerHTML = data.logs.map(line => {
                let color = 'text-dark-100';
                if (line.includes('[ERROR]')) color = 'text-cyber-red';
                else if (line.includes('[WARN]')) color = 'text-cyber-orange';
                else if (line.includes('[SECURITY]')) color = 'text-cyber-pink';
                else if (line.includes('[INFO]')) color = 'text-cyber-blue';
                return `<div class="${color}">${this._escapeHtml(line)}</div>`;
            }).join('');

            container.scrollTop = 0;
        } catch (err) {
            Toast.error('Error cargando logs: ' + err.message);
        }
    },

    _escapeHtml(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    },
};
