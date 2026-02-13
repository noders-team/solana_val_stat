module.exports = {
  apps: [
    {
      name: 'solana-val-stat',
      script: 'node_modules/.bin/next',
      args: 'start -p 5000',
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
        VALIDATORS_APP_TOKEN: process.env.VALIDATORS_APP_TOKEN || '',
      },
      autorestart: true,
    },
  ],
};
