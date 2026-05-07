const SystemPage = {
    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Sistema</h2>
                    <p class="text-xs text-dark-200">Monitoreo del servidor y estado del bot</p>
                </div>
                <span class="badge badge-active" id="sys-live-badge"><i class="ri-pulse-line mr-1"></i>En vivo</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-fade-up" style="animation-delay:0.05s">
                <div class="stat-card" style="--card-accent:#10b981">
                    <div class="flex items-center justify-between mb-2">
                        <p class="text-xs text-dark-200">CPU</p>
                        <i class="ri-cpu-line text-cyber-green"></i>
                    </div>
                    <p class="text-xl font-bold" id="sys-cpu">--%</p>
                    <div class="progress-bar mt-2"><div class="progress-bar-fill bg-cyber-green" id="sys-cpu-bar" style="width:0%"></div></div>
                </div>
                <div class="stat-card" style="--card-accent:#8b5cf6">
                    <div class="flex items-center justify-between mb-2">
                        <p class="text-xs text-dark-200">RAM</p>
                        <i class="ri-hard-drive-2-line text-accent-light"></i>
                    </div>
                    <p class="text-xl font-bold" id="sys-ram">--%</p>
                    <div class="progress-bar mt-2"><div class="progress-bar-fill bg-accent" id="sys-ram-bar" style="width:0%"></div></div>
                    <p class="text-[10px] text-dark-300 mt-1" id="sys-ram-detail">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#06b6d4">
                    <div class="flex items-center justify-between mb-2">
                        <p class="text-xs text-dark-200">Uptime Proceso</p>
                        <i class="ri-timer-line text-cyber-blue"></i>
                    </div>
                    <p class="text-xl font-bold" id="sys-uptime">--</p>
                </div>
                <div class="stat-card" style="--card-accent:#f59e0b">
                    <div class="flex items-center justify-between mb-2">
                        <p class="text-xs text-dark-200">Uptime Sistema</p>
                        <i class="ri-server-line text-cyber-orange"></i>
                    </div>
                    <p class="text-xl font-bold" id="sys-os-uptime">--</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-fade-up" style="animation-delay:0.1s">
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4"><i class="ri-information-line mr-1 text-accent-light"></i>Info del servidor</h3>
                    <div class="space-y-2" id="sys-info-list"></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4"><i class="ri-hard-drive-line mr-1 text-cyber-blue"></i>Proceso Node.js</h3>
                    <div class="space-y-2" id="sys-process-info"></div>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.15s">
                <h3 class="font-semibold text-sm mb-4"><i class="ri-robot-line mr-1 text-cyber-green"></i>Estado del Bot</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4" id="sys-bot-status"></div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-fade-up" style="animation-delay:0.2s">
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4"><i class="ri-wifi-line mr-1 text-cyber-blue"></i>Sesiones activas</h3>
                    <div id="sys-sessions" class="grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
                </div>
                <div class="glass-card rounded-2xl p-5">
                    <h3 class="font-semibold text-sm mb-4"><i class="ri-link mr-1 text-cyber-green"></i>WebSocket</h3>
                    <div class="space-y-3">
                        <div class="flex items-center justify-between">
                            <span class="text-xs text-dark-200">Conexiones activas</span>
                            <span class="text-lg font-bold text-cyber-green" id="sys-ws-count">--</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <span class="text-xs text-dark-200">Estado</span>
                            <span class="badge badge-active" id="sys-ws-status"><i class="ri-pulse-line mr-1"></i>Conectado</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.loadData();
    },

    async loadData() {
        try {
            const [sys, bot] = await Promise.all([API.systemStats(), API.botStatus()]);
            this.updateSystem(sys);
            this.updateBot(bot);
        } catch (err) {
            Toast.error('Error cargando sistema: ' + err.message);
        }
    },

    updateSystem(sys) {
        if (!sys) return;
        document.getElementById('sys-cpu').textContent = sys.cpu?.usage + '%';
        document.getElementById('sys-cpu-bar').style.width = sys.cpu?.usage + '%';
        document.getElementById('sys-ram').textContent = sys.memory?.usagePercent + '%';
        document.getElementById('sys-ram-bar').style.width = sys.memory?.usagePercent + '%';
        document.getElementById('sys-ram-detail').textContent = `${sys.memory?.used} / ${sys.memory?.total}`;
        document.getElementById('sys-uptime').textContent = sys.uptime?.process || '--';
        document.getElementById('sys-os-uptime').textContent = sys.uptime?.system || '--';

        const wsCountEl = document.getElementById('sys-ws-count');
        if (wsCountEl && sys.wsConnections !== undefined) {
            wsCountEl.textContent = sys.wsConnections;
        }

        const infoList = document.getElementById('sys-info-list');
        infoList.innerHTML = this._infoRows([
            ['Plataforma', sys.platform],
            ['Arch', sys.arch],
            ['Hostname', sys.hostname],
            ['Node.js', sys.nodeVersion],
            ['CPU', sys.cpu?.model],
            ['Cores', sys.cpu?.cores],
            ['Load avg', sys.loadAvg?.join(' / ')],
        ]);

        const procInfo = document.getElementById('sys-process-info');
        procInfo.innerHTML = this._infoRows([
            ['RSS', sys.memory?.process?.rss],
            ['Heap usado', sys.memory?.process?.heapUsed],
            ['Heap total', sys.memory?.process?.heapTotal],
            ['Inicio panel', sys.uptime?.panelStarted ? new Date(sys.uptime.panelStarted).toLocaleString('es') : '--'],
        ]);
    },

    updateBot(bot) {
        if (!bot) return;
        const el = document.getElementById('sys-bot-status');

        if (!bot.exists) {
            el.innerHTML = '<p class="text-cyber-red text-sm col-span-2">Proyecto del bot no encontrado en: ' + bot.projectPath + '</p>';
            return;
        }

        // Files status
        const fileRows = Object.entries(bot.files || {}).map(([name, info]) => `
            <div class="flex items-center justify-between py-1.5 px-3 rounded-lg bg-white/[0.02]">
                <div class="flex items-center gap-2">
                    <i class="ri-file-code-line text-xs ${info.exists ? 'text-cyber-green' : 'text-cyber-red'}"></i>
                    <span class="text-xs font-mono">${name}</span>
                </div>
                ${info.exists
                    ? `<span class="text-[10px] text-dark-300">${info.size}</span>`
                    : '<span class="text-[10px] text-cyber-red">No encontrado</span>'
                }
            </div>
        `).join('');

        el.innerHTML = `
            <div>
                <p class="text-xs text-dark-200 mb-2">Archivos del proyecto</p>
                <div class="space-y-1">${fileRows}</div>
            </div>
            <div>
                <p class="text-xs text-dark-200 mb-2">Ruta</p>
                <code class="text-[10px] bg-white/5 px-2 py-1 rounded block mb-3">${bot.projectPath}</code>
                <p class="text-xs text-dark-200 mb-2">Sesiones: <span class="font-bold text-white">${bot.sessions?.count || 0}</span></p>
                <p class="text-xs text-dark-200">Tamaño sesiones: <span class="font-bold text-white">${bot.sessions?.size || '0 B'}</span></p>
            </div>
        `;

        // Sessions list
        const sessEl = document.getElementById('sys-sessions');
        if (bot.sessions?.list?.length) {
            sessEl.innerHTML = bot.sessions.list.map(s => `
                <div class="flex items-center gap-2 py-1.5 px-2 rounded-lg bg-white/[0.02] text-xs">
                    <i class="ri-smartphone-line text-cyber-blue"></i>
                    <span class="truncate">${s}</span>
                </div>
            `).join('');
        } else {
            sessEl.innerHTML = '<p class="text-xs text-dark-300 col-span-4">No hay sesiones</p>';
        }
    },

    _infoRows(pairs) {
        return pairs.map(([k, v]) => `
            <div class="flex items-center justify-between py-1.5">
                <span class="text-xs text-dark-200">${k}</span>
                <span class="text-xs font-medium">${v || '--'}</span>
            </div>
        `).join('');
    },

    onWsUpdate(type, data) {
        if (type === 'system') this.updateSystem(data);
    },
};
