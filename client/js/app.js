const App = {
    currentPage: 'dashboard',
    ws: null,
    wsReconnectTimer: null,

    pages: {
        dashboard: DashboardPage,
        users: UsersPage,
        premium: PremiumPage,
        payments: PaymentsPage,
        referrals: ReferralsPage,
        system: SystemPage,
        files: FilesPage,
        analytics: AnalyticsPage,
        logs: LogsPage,
    },

    pageTitles: {
        dashboard: 'Dashboard',
        users: 'Usuarios',
        premium: 'Premium',
        payments: 'Pagos',
        referrals: 'Referidos',
        system: 'Sistema',
        files: 'Archivos',
        analytics: 'Analytics',
        logs: 'Logs',
    },

    init() {
        this.startClock();

        // Check for Telegram WebApp
        if (window.Telegram?.WebApp) {
            window.Telegram.WebApp.ready();
            window.Telegram.WebApp.expand();
        }

        // Check existing session
        const token = API.getToken();
        if (token) {
            this.validateSession(token);
        }
    },

    async validateSession(token) {
        try {
            await API.get('/health');
            this.onLoginSuccess();
        } catch {
            API.clearToken();
        }
    },

    async login() {
        const loginStatus = document.getElementById('login-status');
        const btn = document.getElementById('btn-login');
        btn.disabled = true;
        loginStatus.innerHTML = '<p class="text-dark-200">Autenticando...</p>';

        try {
            let result;
            const tg = window.Telegram?.WebApp;

            console.log('[Login] Telegram WebApp detected:', !!tg);
            console.log('[Login] initData length:', tg?.initData?.length || 0);
            console.log('[Login] initDataUnsafe:', JSON.stringify(tg?.initDataUnsafe));

            if (tg?.initData && tg.initData.length > 0) {
                loginStatus.innerHTML = '<p class="text-dark-200">Validando con Telegram...</p>';
                result = await API.login(tg.initData);
            } else if (tg?.initDataUnsafe?.user) {
                loginStatus.innerHTML = '<p class="text-dark-200">Autenticando con Telegram...</p>';
                console.log('[Login] Using initDataUnsafe fallback, user:', tg.initDataUnsafe.user.id);
                result = await API.loginWithUser(tg.initDataUnsafe.user);
            } else {
                loginStatus.innerHTML = '<p class="text-cyber-orange"><i class="ri-error-warning-line mr-1"></i>Telegram WebApp no detectado. Abre desde el bot con /admin</p>';
                console.warn('[Login] No Telegram context available');
                btn.disabled = false;
                return;
            }

            if (result.token) {
                API.setToken(result.token);
                if (result.user) {
                    document.getElementById('sidebar-user').textContent =
                        result.user.username ? '@' + result.user.username : result.user.first_name || 'Admin';
                }
                loginStatus.innerHTML = '<p class="text-cyber-green">Acceso concedido</p>';
                setTimeout(() => this.onLoginSuccess(), 500);
            } else {
                loginStatus.innerHTML = '<p class="text-cyber-red">Respuesta sin token</p>';
                console.error('[Login] Server response without token:', result);
                btn.disabled = false;
            }
        } catch (err) {
            console.error('[Login] Error:', err.message);
            loginStatus.innerHTML = `<p class="text-cyber-red"><i class="ri-error-warning-line mr-1"></i>${err.message}</p>`;
            btn.disabled = false;
        }
    },

    onLoginSuccess() {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        document.getElementById('app').classList.add('flex');
        this.connectWs();
        this.navigate('dashboard');
    },

    showLogin() {
        document.getElementById('login-screen').classList.remove('hidden');
        document.getElementById('app').classList.add('hidden');
        document.getElementById('login-status').innerHTML = '';
        document.getElementById('btn-login').disabled = false;
        this.disconnectWs();
    },

    async navigate(page) {
        if (!this.pages[page]) return;
        this.currentPage = page;

        // Update nav
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.page === page);
        });

        // Update title
        document.getElementById('page-title').textContent = this.pageTitles[page] || page;

        // Show live badge for real-time pages
        const liveBadge = document.getElementById('live-badge');
        liveBadge.classList.toggle('hidden', !['dashboard', 'system'].includes(page));

        // Render page
        try {
            await this.pages[page].render();
        } catch (err) {
            document.getElementById('content').innerHTML = `
                <div class="flex flex-col items-center justify-center py-20 text-center">
                    <i class="ri-error-warning-line text-4xl text-cyber-red mb-3"></i>
                    <p class="text-sm text-dark-200">Error cargando: ${err.message}</p>
                    <button onclick="App.navigate('${page}')" class="btn-ghost mt-3 text-xs">Reintentar</button>
                </div>
            `;
        }

        // Close mobile sidebar
        document.getElementById('sidebar').classList.remove('open');
    },

    refresh() {
        this.navigate(this.currentPage);
        Toast.info('Actualizado');
    },

    toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
    },

    // WebSocket
    connectWs() {
        const token = API.getToken();
        if (!token) return;

        const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
        const wsUrl = `${protocol}://${location.host}/ws?token=${token}`;

        try {
            this.ws = new WebSocket(wsUrl);

            this.ws.onopen = () => {
                console.log('[WS] Connected');
                clearTimeout(this.wsReconnectTimer);
            };

            this.ws.onmessage = (event) => {
                try {
                    const { type, data } = JSON.parse(event.data);
                    const page = this.pages[this.currentPage];
                    if (page?.onWsUpdate) page.onWsUpdate(type, data);
                } catch {}
            };

            this.ws.onclose = () => {
                console.log('[WS] Disconnected');
                this.wsReconnectTimer = setTimeout(() => this.connectWs(), 5000);
            };

            this.ws.onerror = () => {};
        } catch {}
    },

    disconnectWs() {
        clearTimeout(this.wsReconnectTimer);
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    },

    // Clock
    startClock() {
        const update = () => {
            const el = document.getElementById('clock');
            if (el) el.textContent = new Date().toLocaleString('es', {
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
            });
        };
        update();
        setInterval(update, 1000);
    },

    // Loading overlay
    showLoading() { document.getElementById('loading').classList.remove('hidden'); },
    hideLoading() { document.getElementById('loading').classList.add('hidden'); },
};

// Initialize
document.addEventListener('DOMContentLoaded', () => App.init());
