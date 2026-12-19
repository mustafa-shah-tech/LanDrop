# LanDrop

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-323330?style=flat-square&logo=javascript&logoColor=white)

A zero-config local network file-sharing server. Run it on any machine, scan the QR code from any phone or device on the same WiFi, and instantly upload or download files — no cloud, no accounts, no fuss.

---

## Quick Start

```bash
git clone https://github.com/mustafa-shah-tech/LanDrop.git
cd LanDrop
# 1. Install dependencies
npm install

# 2. Start the server
npm start
```

On startup, LanDrop will:
- Print the LAN URL (e.g. `http://192.168.1.42:3000`)
- Render a QR code in the terminal

Any device on the same WiFi can scan that code or visit the URL to interact with the server.

---

## API Endpoints

### Upload files
```
POST /upload
Content-Type: multipart/form-data
Field name: files  (supports multiple files per request)
```
```json
{ "uploaded": ["photo.jpg", "notes.pdf"] }
```

### List uploaded files
```
GET /files
```
```json
{ "files": [{ "name": "photo.jpg", "size": 204800 }] }
```

### Download a file
```
GET /download/:filename
```
Streams the file with correct `Content-Type` and `Content-Disposition: attachment`.

### Delete a file
```
DELETE /files/:filename
```
```json
{ "deleted": "photo.jpg" }
```

---

## Configuration

| Variable | Default | Description                  |
|----------|---------|------------------------------|
| `PORT`   | `3000`  | Override the listening port  |

```bash
PORT=8080 npm start
```

---

## Security Notes

- Filenames are sanitized server-side to prevent path traversal (`../` stripping).
- The server binds to all interfaces (`0.0.0.0`) — intended for trusted local networks only.
- Uploaded files are stored in `./uploads/` and served back by filename; do not expose this server to the public internet.

---

## Usage

Connect both devices to the same trusted Wi-Fi network. Open the displayed LAN URL or scan its QR code, then upload or download files in the browser. Stop the server when finished. Avoid public Wi-Fi and port forwarding.

## Project Structure

```
LanDrop/
├── server.js           # Entry point — Express setup, QR code, LAN IP detection
├── routes/
│   └── transfer.js     # Upload / list / download / delete routes
├── public/             # Static assets (optional frontend)
├── uploads/            # Uploaded files land here (gitignored, .gitkeep tracks dir)
├── package.json
└── .gitignore
```

## License

[MIT](LICENSE).
