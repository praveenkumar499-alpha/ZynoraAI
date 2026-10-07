const localtunnel = require('localtunnel');

const PORT = process.env.PORT || 4000;
const SUBDOMAIN = process.env.SUBDOMAIN || 'zyngram-zynora';

async function startTunnel() {
  console.log(`[Tunnel] Connecting public tunnel for port ${PORT} with subdomain "${SUBDOMAIN}"...`);
  try {
    const tunnel = await localtunnel({ port: PORT, subdomain: SUBDOMAIN });
    console.log(`[Tunnel] Online: ${tunnel.url}`);

    tunnel.on('close', () => {
      console.log('[Tunnel] Disconnected. Reconnecting in 3 seconds...');
      setTimeout(startTunnel, 3000);
    });

    tunnel.on('error', (err) => {
      console.error('[Tunnel] Error:', err.message);
      try {
        tunnel.close();
      } catch (e) {}
    });
  } catch (err) {
    console.error('[Tunnel] Connection failed:', err.message, '- Retrying in 5 seconds...');
    setTimeout(startTunnel, 5000);
  }
}

startTunnel();
