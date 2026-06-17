const os = require('os');
const { createApp } = require('./bootstrap/createApp');
const { migrate } = require('./database/migrate');
const { seedIfEmpty } = require('./database/seed');
const { port, apiPrefix, consoleMount } = require('./config');

function getLocalIPs() {
  const ips = [];
  const interfaces = os.networkInterfaces();
  for (const devName in interfaces) {
    const iface = interfaces[devName];
    for (let i = 0; i < iface.length; i++) {
      const alias = iface[i];
      if (alias.family === 'IPv4' && !alias.internal) {
        ips.push(alias.address);
      }
    }
  }
  return ips;
}

async function boot() {
  await migrate();
  await seedIfEmpty();

  const app = createApp();
  const host = '0.0.0.0';

  app.listen(port, host, () => {
    console.log('');
    console.log('  Scentist (香学家) Server — by 奈奈');
    console.log(`  API (Local):    http://localhost:${port}${apiPrefix}`);
    console.log(`  Studio (Local): http://localhost:${port}${consoleMount}`);
    
    const localIPs = getLocalIPs();
    localIPs.forEach(ip => {
      console.log(`  API (Network):  http://${ip}:${port}${apiPrefix}`);
      console.log(`  Studio (Net):   http://${ip}:${port}${consoleMount}`);
    });
    console.log('');
  });
}

boot().catch((err) => {
  console.error('[boot] failed:', err);
  process.exit(1);
});
