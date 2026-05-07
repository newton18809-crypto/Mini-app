const API = {
    token: null,
    baseUrl: '',

    setToken(token) {
        this.token = token;
        localStorage.setItem('admin_token', token);
    },

    getToken() {
        if (!this.token) this.token = localStorage.getItem('admin_token');
        return this.token;
    },

    clearToken() {
        this.token = null;
        localStorage.removeItem('admin_token');
    },

    async request(path, options = {}) {
        const token = this.getToken();
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        try {
            const res = await fetch(`${this.baseUrl}/api${path}`, {
                ...options,
                headers: { ...headers, ...options.headers },
            });

            const data = await res.json().catch(() => ({}));

            if (res.status === 401 && !path.startsWith('/auth/')) {
                this.clearToken();
                App.showLogin();
                throw new Error('Session expired');
            }

            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            return data;
        } catch (err) {
            console.error(`API ${path}:`, err.message);
            throw err;
        }
    },

    get(path) { return this.request(path); },

    post(path, body) {
        return this.request(path, {
            method: 'POST',
            body: JSON.stringify(body),
        });
    },

    del(path) {
        return this.request(path, { method: 'DELETE' });
    },

    // Auth
    login(initData) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify({ initData }) }); },
    loginWithUser(user) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify({ user }) }); },
    devLogin() { return this.request('/auth/dev-login', { method: 'POST', body: '{}' }); },

    // Dashboard
    dashboardStats() { return this.get('/analytics/dashboard'); },
    growth() { return this.get('/analytics/growth'); },
    activity() { return this.get('/analytics/activity'); },

    // Users
    users(search = '', limit = 50, offset = 0) { return this.get(`/users?search=${encodeURIComponent(search)}&limit=${limit}&offset=${offset}`); },
    userStats() { return this.get('/users/stats'); },
    allUserIds() { return this.get('/users/all-ids'); },

    // Premium
    premiumList() { return this.get('/premium'); },
    premiumStats() { return this.get('/premium/stats'); },
    premiumUser(id) { return this.get(`/premium/${id}`); },
    premiumAdd(id, duration) { return this.post('/premium/add', { id, duration }); },
    premiumExtend(id, duration) { return this.post('/premium/extend', { id, duration }); },
    premiumRemove(id) { return this.del(`/premium/${id}`); },
    premiumClean() { return this.post('/premium/clean-expired'); },

    // Payments
    payments(limit = 50, offset = 0) { return this.get(`/payments?limit=${limit}&offset=${offset}`); },
    paymentStats() { return this.get('/payments/stats'); },

    // Referrals
    referralList() { return this.get('/referrals'); },
    referralStats() { return this.get('/referrals/stats'); },
    referralTop(limit = 10) { return this.get(`/referrals/top?limit=${limit}`); },

    // System
    systemStats() { return this.get('/system/stats'); },
    botStatus() { return this.get('/system/bot-status'); },
    logs(type = 'app', lines = 100, level = '', search = '') {
        let url = `/system/logs?type=${type}&lines=${lines}`;
        if (level) url += `&level=${encodeURIComponent(level)}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        return this.get(url);
    },

    // Files
    fileList(path = '') { return this.get(`/files/list?path=${encodeURIComponent(path)}`); },
    fileRead(path) { return this.get(`/files/read?path=${encodeURIComponent(path)}`); },
};
