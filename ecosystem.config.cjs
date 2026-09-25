module.exports = {
  apps: [
    {
      name: 'solana-val-stat',
      script: 'node_modules/.bin/next',
      args: 'start -p 5000',
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
        SOLSTAT_COLLECT_EPOCH_HISTORY: '1',
      },
      autorestart: true,
    },
  ],
};
