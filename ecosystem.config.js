module.exports = {
    apps: [{
        name: 'chocoplus-admin',
        script: './server/index.js',
        cwd: __dirname,
        instances: 1,
        autorestart: true,
        watch: false,
        max_memory_restart: '512M',
        node_args: '--max-old-space-size=512',
        env: {
            NODE_ENV: 'production',
        },
        error_file: './logs/err.log',
        out_file: './logs/out.log',
        log_date_format: 'YYYY-MM-DD HH:mm:ss',
        max_restarts: 10,
        restart_delay: 3000,
    }],
};
