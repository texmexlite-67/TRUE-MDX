module.exports = {
  apps: [
    {
      name: 'true-mdx',
      script: 'index.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '450M',
      env: {
        NODE_ENV: 'production',
        BOT_NAME: 'TRUE-MDX',
        OWNER_NAME: 'TEXMEX',
        PORT: 3000
      }
    }
  ]
};
