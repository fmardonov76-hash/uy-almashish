const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const nodemailer = require('nodemailer');

const PORT = 3000;

// ============================================================
// 📧 EMAIL SOZLAMALARI — SHU YERGA O'Z MA'LUMOTLARINGIZNI KIRITING
// ============================================================
const EMAIL_CONFIG = {
  myEmail: 'farruxmardonov496@gmail.com',  // Sizning Gmail manzilingiz
  appPassword: 'dpndhwtrajiggyur',      // ⬅️ SHU YERGA App Password kiriting
                                            // (Gmail → Xavfsizlik → App passwords)
};
// ============================================================

// Nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: EMAIL_CONFIG.myEmail,
    pass: EMAIL_CONFIG.appPassword,
  },
});

// Fayl turlarini aniqlash
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const MESSAGES_FILE = path.join(__dirname, 'messages.json');

if (!fs.existsSync(MESSAGES_FILE)) {
  fs.writeFileSync(MESSAGES_FILE, JSON.stringify([], null, 2));
}

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  if (req.method === 'POST' && pathname === '/api/contact') {
    let body = '';

    req.on('data', chunk => { body += chunk.toString(); });

    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const { name, email, phone, message } = data;

        if (!name || !email || !phone || !message) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: "Barcha maydonlar to'ldirilishi shart!" }));
          return;
        }

        // messages.json ga saqlash
        const messages = JSON.parse(fs.readFileSync(MESSAGES_FILE));
        const newMessage = {
          id: Date.now(),
          name, email, phone, message,
          date: new Date().toLocaleString('uz-UZ')
        };
        messages.push(newMessage);
        fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
        console.log(`Yangi xabar saqlandi: ${name} (${email})`);

        // Email yuborish
        try {
          await transporter.sendMail({
            from: `"Uy Almashish Sayti" <${EMAIL_CONFIG.myEmail}>`,
            to: EMAIL_CONFIG.myEmail,
            subject: `Yangi xabar: ${name}`,
            html: `
              <div style="font-family:Arial,sans-serif;max-width:500px;padding:20px;border:1px solid #ddd;border-radius:10px;">
                <h2 style="color:#2c7a4b;">Uy Almashish — Yangi xabar!</h2>
                <hr/>
                <p><b>Ism:</b> ${name}</p>
                <p><b>Email:</b> <a href="mailto:${email}">${email}</a></p>
                <p><b>Telefon:</b> <a href="tel:${phone}">${phone}</a></p>
                <p><b>Xabar:</b></p>
                <div style="background:#f5f5f5;padding:12px;border-radius:6px;">${message}</div>
                <hr/>
                <p style="color:#888;font-size:12px;">${new Date().toLocaleString('uz-UZ')}</p>
              </div>
            `
          });
          console.log(`Email yuborildi!`);
        } catch (emailErr) {
          console.error('Email yuborishda xato:', emailErr.message);
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: "Xabaringiz qabul qilindi!" }));

      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Server xatosi' }));
      }
    });

    return;
  }

  if (req.method === 'GET' && pathname === '/api/messages') {
    const messages = JSON.parse(fs.readFileSync(MESSAGES_FILE));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(messages, null, 2));
    return;
  }

  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(__dirname, filePath);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h2>404 — Sahifa topilmadi</h2>');
      return;
    }
    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Server ishga tushdi: http://localhost:${PORT}`);
  console.log(`Email: ${EMAIL_CONFIG.myEmail}`);
});
