module.exports = {
  apps: [
    {
      name: 'pemilihan-rt-api',
      script: 'backend/index.js',
      cwd: __dirname,
      exec_mode: 'fork',
      instances: 1,
      // node:sqlite butuh satu proses saja (WAL + transaksi tetap aman, tapi hindari cluster)
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        PORT: 5577
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: 5577
      },
      error_file: 'logs/api-error.log',
      out_file: 'logs/api-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      autorestart: true,
      restart_delay: 2000
    }
  ]
};
