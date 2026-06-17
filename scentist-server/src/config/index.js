const path = require('path');

module.exports = {
  port: parseInt(process.env.PORT || '100', 10),
  jwtSecret: process.env.JWT_SECRET || 'scentist-studio-dev-secret',
  tokenTtl: '7d',
  dbFile: path.resolve(__dirname, '../../data/scentist.sqlite'),
  resetDbOnBoot: process.env.RESET_DB === '1',
  apiPrefix: '/v1',
  consoleMount: '/console'
};
