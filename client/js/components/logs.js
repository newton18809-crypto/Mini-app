const LogsPage = {
    currentType: 'app',
    currentLevel: '',
    searchTerm: '',
    autoRefresh: false,
    autoRefreshTimer: null,

    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Logs</h2>
                    <p class="text-xs text-dark-200">Registros del panel admin</p>
                </div>
                <div class="flex gap-2 flex-wrap justify-end">
                    <button onclick="LogsPage.setType('app')" class="btn-primary text-xs" id="log-btn-app">App</button>
                    <button onclick="LogsPage.setType('security')" class="btn-ghost text-xs" id="log-btn-security">Seguridad</button>
                    <button onclick="LogsPage.toggleAutoRefresh()" class="btn-ghost text-xs" id="log-btn-auto">
                        <i class="ri-refresh-line mr-1"></i>Auto
                    </button>
                    <button onclick="LogsPage.downloadLogs()" class="btn-ghost text-xs">
                        <i class="ri-download-line mr-1"></i>Descargar
                    </button>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-4 animate-fade-up" style="animation-delay:0.05s">
                <div class="flex flex-col sm:flex-row gap-2 mb-3">
                    <div class="flex-1 relative">
                        <i class="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-dark-300 text-sm"></i>
                        <input type="text" id="log-search" class="input-glass pl-9 text-xs" placeholder="Buscar en logs..."
                            oninput="LogsPage.onSearch(this.value)">
                    </div>
                    <div class="flex gap-1">
                        <button onclick="LogsPage.setLevel('')" class="log-level-btn active text-xs" data-level="">Todos</button>
                        <button onclick="LogsPage.setLevel('INFO')" class="log-level-btn text-xs" data-level="INFO">
                            <i class="ri-information-line"></i> INFO
                        </button>
                        <button onclick="LogsPage.setLevel('WARN')" class="log-level-btn text-xs" data-level="WARN">
                            <i class="ri-alert-line"></i> WARN
                        </button>
                        <button onclick="LogsPage.setLevel('ERROR')" class="log-level-btn text-xs" data-level="ERROR">
                            <i class="ri-error-warning-line"></i> ERR
                        </button>
                        <button onclick="LogsPage.setLevel('SECURITY')" class="log-level-btn text-xs" data-level="SECURITY">
                            <i class="ri-shield-line"></i> SEC
                        </button>
                    </div>
                </div>
                <div class="flex items-center justify-between mb-2">
                    <span class="text-[10px] text-dark-300" id="log-count">-- líneas</span>
                    <button onclick="LogsPage.loadLogs()" class="text-[10px] text-accent-light hover:text-white transition-colors cursor-pointer">
                        <i class="ri-refresh-line mr-0.5"></i>Refrescar
                    </button>
                </div>
                <div id="logs-container" class="code-viewer font-mono text-xs leading-relaxed max-h-[600px]">
                    Cargando logs...
                </div>
            </div>
        `;

        this.currentLevel = '';
        this.searchTerm = '';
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

    setLevel(level) {
        this.currentLevel = level;
        document.querySelectorAll('.log-level-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.level === level);
        });
        this.loadLogs();
    },

    onSearch(val) {
        clearTimeout(this._searchDebounce);
        this._searchDebounce = setTimeout(() => {
            this.searchTerm = val;
            this.loadLogs();
        }, 300);
    },

    toggleAutoRefresh() {
        this.autoRefresh = !this.autoRefresh;
        const btn = document.getElementById('log-btn-auto');
        if (this.autoRefresh) {
            btn.className = 'btn-primary text-xs';
            this.autoRefreshTimer = setInterval(() => this.loadLogs(), 5000);
            Toast.info('Auto-refresh activado (5s)');
        } else {
            btn.className = 'btn-ghost text-xs';
            clearInterval(this.autoRefreshTimer);
            Toast.info('Auto-refresh desactivado');
        }
    },

    async loadLogs() {
        try {
            const data = await API.logs(this.currentType, 500, this.currentLevel, this.searchTerm);
            const container = document.getElementById('logs-container');
            const countEl = document.getElementById('log-count');

            if (!data.logs?.length) {
                container.textContent = 'No hay logs disponibles.';
                if (countEl) countEl.textContent = '0 líneas';
                return;
            }

            if (countEl) {
                countEl.textContent = `${data.logs.length} de ${data.total || '?'} líneas` +
                    (data.filtered !== data.total ? ` (${data.filtered} filtradas)` : '');
            }

            container.innerHTML = data.logs.map((line, i) => {
                let color = 'text-dark-100';
                if (line.includes('[ERROR]')) color = 'text-cyber-red';
                else if (line.includes('[WARN]')) color = 'text-cyber-orange';
                else if (line.includes('[SECURITY]')) color = 'text-cyber-pink';
                else if (line.includes('[INFO]')) color = 'text-cyber-blue';
                else if (line.includes('[API]')) color = 'text-cyber-green';
                const num = `<span class="text-dark-400 select-none mr-3 inline-block w-8 text-right">${i + 1}</span>`;
                return `<div class="${color} hover:bg-white/[0.02] px-1">${num}${this._escapeHtml(line)}</div>`;
            }).join('');

            container.scrollTop = 0;
        } catch (err) {
            Toast.error('Error cargando logs: ' + err.message);
        }
    },

    downloadLogs() {
        const container = document.getElementById('logs-container');
        if (!container) return;
        const text = container.innerText;
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.currentType}_logs_${new Date().toISOString().slice(0, 10)}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        Toast.success('Logs descargados');
    },

    destroy() {
        if (this.autoRefreshTimer) {
            clearInterval(this.autoRefreshTimer);
            this.autoRefreshTimer = null;
        }
        this.autoRefresh = false;
    },

    _escapeHtml(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    },
};
