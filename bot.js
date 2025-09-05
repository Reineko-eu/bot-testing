const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const qrcode = require('qrcode-terminal');

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    
    const sock = makeWASocket({
        printQRInTerminal: true,
        auth: state
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        
        if (qr) {
            qrcode.generate(qr, { small: true });
        }
        
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) {
                connectToWhatsApp();
            }
        } else if (connection === 'open') {
            console.log('Bot berhasil terhubung!');
        }
    });

    sock.ev.on('messages.upsert', async (m) => {
        const message = m.messages[0];
        if (!message.key.fromMe && m.type === 'notify') {
            const messageText = message.message.conversation || 
                               (message.message.extendedTextMessage && message.message.extendedTextMessage.text) || 
                               '';
            
            console.log('Pesan diterima:', messageText);
            
            // Balas pesan otomatis
            if (messageText.toLowerCase() === 'ping') {
                await sock.sendMessage(message.key.remoteJid, { text: 'Pong! 🏓' });
            } else if (messageText.toLowerCase() === 'halo') {
                await sock.sendMessage(message.key.remoteJid, { text: 'Halo juga! 👋' });
            } else if (messageText.toLowerCase() === 'menu') {
                await sock.sendMessage(message.key.remoteJid, { 
                    text: 'Menu Bot:\n1. Ping - Test respons bot\n2. Halo - Sapaan bot\n3. Menu - Tampilkan menu ini' 
                });
            }
        }
    });

    sock.ev.on('creds.update', saveCreds);
}

connectToWhatsApp();