'use strict';

const express = require('express');
const os = require('os');
const path = require('path');
const qrcode = require('qrcode');

const transferRouter = require('./routes/transfer');

const app = express();
const PORT = process.env.PORT || 3000;

// Detect LAN IP — skip loopback/internal, prefer IPv4
function getLanIp() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

// Serve static files from /public
app.use(express.static(path.join(__dirname, 'public')));

// Mount transfer routes at root
app.use('/', transferRouter);

app.listen(PORT, async () => {
  const ip = getLanIp();
  const url = `http://${ip}:${PORT}`;

  console.log('\n╔════════════════════════════════════╗');
  console.log('║          LanDrop is running         ║');
  console.log('╚════════════════════════════════════╝');
  console.log(`\n  Local URL : http://localhost:${PORT}`);
  console.log(`  LAN URL   : ${url}`);
  console.log('\n  Scan the QR code below from any device on the same WiFi:\n');

  try {
    const qr = await qrcode.toString(url, { type: 'terminal', small: true });
    console.log(qr);
  } catch (err) {
    console.error('Failed to generate QR code:', err.message);
  }

  console.log(`\n  Endpoints:`);
  console.log(`    POST   ${url}/upload`);
  console.log(`    GET    ${url}/files`);
  console.log(`    GET    ${url}/download/:filename`);
  console.log(`    DELETE ${url}/files/:filename\n`);
});
