const FilesPage = {
    currentPath: '',

    async render() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="flex items-center justify-between animate-fade-up">
                <div>
                    <h2 class="text-lg font-bold">Explorador de archivos</h2>
                    <p class="text-xs text-dark-200">Navega los archivos del proyecto del bot</p>
                </div>
            </div>

            <div class="glass-card rounded-2xl p-5 animate-fade-up" style="animation-delay:0.05s">
                <div class="flex items-center gap-2 mb-2">
                    <button onclick="FilesPage.goUp()" class="btn-ghost text-xs py-1.5 px-3" id="files-btn-up">
                        <i class="ri-arrow-up-line mr-1"></i>Subir
                    </button>
                    <button onclick="FilesPage.goHome()" class="btn-ghost text-xs py-1.5 px-3">
                        <i class="ri-home-line"></i>
                    </button>
                    <button onclick="FilesPage.loadDir()" class="btn-ghost text-xs py-1.5 px-3">
                        <i class="ri-refresh-line"></i>
                    </button>
                </div>
                <div class="flex items-center gap-1 bg-white/[0.03] rounded-lg px-3 py-1.5 mb-4" id="files-breadcrumb">
                    <i class="ri-folder-line text-cyber-orange text-sm"></i>
                    <code class="text-xs text-dark-100" id="files-current-path">/</code>
                </div>

                <div id="files-list" class="space-y-0.5"></div>
            </div>

            <!-- File viewer -->
            <div id="file-viewer" class="hidden">
                <div class="glass-card rounded-2xl p-5 mt-4 animate-fade-up">
                    <div class="flex items-center justify-between mb-3">
                        <div class="flex items-center gap-2">
                            <i class="ri-file-code-line text-accent-light"></i>
                            <span class="text-sm font-medium" id="fv-name">--</span>
                            <span class="text-[10px] text-dark-300" id="fv-size">--</span>
                            <span class="badge badge-info text-[10px]" id="fv-lines">--</span>
                        </div>
                        <div class="flex gap-1">
                            <button onclick="FilesPage.downloadFile()" class="btn-ghost text-xs py-1 px-2">
                                <i class="ri-download-line"></i>
                            </button>
                            <button onclick="FilesPage.closeViewer()" class="btn-ghost text-xs py-1 px-2">
                                <i class="ri-close-line"></i>Cerrar
                            </button>
                        </div>
                    </div>
                    <div class="code-viewer" id="fv-content"></div>
                </div>
            </div>
        `;

        this.loadDir();
    },

    async loadDir(path) {
        if (path !== undefined) this.currentPath = path;
        try {
            const data = await API.fileList(this.currentPath);
            document.getElementById('files-current-path').textContent = '/' + (data.path || '');
            document.getElementById('files-btn-up').disabled = !this.currentPath;

            const listEl = document.getElementById('files-list');
            if (data.error) {
                listEl.innerHTML = `<p class="text-xs text-cyber-red py-4 text-center">${data.error}</p>`;
                return;
            }

            if (!data.items?.length) {
                listEl.innerHTML = '<p class="text-xs text-dark-300 py-4 text-center">Directorio vacío</p>';
                return;
            }

            listEl.innerHTML = data.items.map(item => {
                const icon = item.type === 'directory'
                    ? 'ri-folder-fill text-cyber-orange'
                    : this._fileIcon(item.extension);
                const fullPath = this.currentPath ? this.currentPath + '/' + item.name : item.name;

                if (item.type === 'directory') {
                    return `
                        <div class="file-item" onclick="FilesPage.loadDir('${fullPath}')">
                            <i class="${icon}"></i>
                            <span class="flex-1 font-medium">${item.name}</span>
                            <i class="ri-arrow-right-s-line text-dark-300"></i>
                        </div>
                    `;
                }
                return `
                    <div class="file-item" onclick="FilesPage.viewFile('${fullPath}')">
                        <i class="${icon}"></i>
                        <span class="flex-1">${item.name}</span>
                        <span class="text-[10px] text-dark-300">${item.size || ''}</span>
                    </div>
                `;
            }).join('');
        } catch (err) {
            Toast.error('Error: ' + err.message);
        }
    },

    goUp() {
        const parts = this.currentPath.split('/').filter(Boolean);
        parts.pop();
        this.loadDir(parts.join('/'));
    },

    goHome() {
        this.loadDir('');
    },

    async viewFile(path) {
        try {
            const data = await API.fileRead(path);
            if (data.error) { Toast.error(data.error); return; }

            this._currentFileContent = data.content;
            this._currentFileName = data.name;

            document.getElementById('file-viewer').classList.remove('hidden');
            document.getElementById('fv-name').textContent = data.name;
            document.getElementById('fv-size').textContent = data.size;

            const lines = (data.content || '').split('\n');
            const linesEl = document.getElementById('fv-lines');
            if (linesEl) linesEl.textContent = `${lines.length} líneas`;

            const contentEl = document.getElementById('fv-content');
            contentEl.innerHTML = lines.map((line, i) => {
                const num = `<span class="text-dark-400 select-none mr-3 inline-block w-10 text-right border-r border-white/[0.05] pr-2">${i + 1}</span>`;
                return `<div class="hover:bg-white/[0.02]">${num}${this._escapeHtml(line)}</div>`;
            }).join('');
        } catch (err) {
            Toast.error('Error leyendo archivo: ' + err.message);
        }
    },

    closeViewer() {
        document.getElementById('file-viewer').classList.add('hidden');
    },

    downloadFile() {
        if (!this._currentFileContent) return;
        const blob = new Blob([this._currentFileContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = this._currentFileName || 'file.txt';
        a.click();
        URL.revokeObjectURL(url);
        Toast.success('Archivo descargado');
    },

    _escapeHtml(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    },

    _fileIcon(ext) {
        const icons = {
            js: 'ri-javascript-line text-yellow-400',
            json: 'ri-braces-line text-cyber-green',
            md: 'ri-markdown-line text-dark-100',
            html: 'ri-html5-line text-cyber-orange',
            css: 'ri-css3-line text-cyber-blue',
            txt: 'ri-file-text-line text-dark-200',
            log: 'ri-terminal-box-line text-dark-200',
            sh: 'ri-terminal-line text-cyber-green',
            env: 'ri-lock-line text-cyber-red',
        };
        return icons[ext] || 'ri-file-line text-dark-200';
    },
};
