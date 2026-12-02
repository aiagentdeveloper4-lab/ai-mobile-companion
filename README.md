# Ayla AI Companion

Cross-platform Expo mobile app with local chat memory, configurable companion name, Roman Urdu/Urdu/English modes, optional spoken replies, and a server-side OpenAI connection.

## Run the API

```powershell
cd server
Copy-Item .env.example .env
# Put OPENAI_API_KEY in server/.env. Never put it in the mobile app.
npm install
npm start
```

## Run the mobile app

Find the laptop's local IPv4 address with `ipconfig`. Copy `.env.example` to `.env` and replace `192.168.1.10` with that address, then:

```powershell
npm install
npm start
```

Scan the Expo QR code from an Android phone on the same Wi-Fi network. The backend health check is `http://YOUR_LAPTOP_IP:8787/health`.

## Privacy

- The API key stays on the server.
- Chat history is stored locally on the device.
- The settings sheet can delete conversation memory.
- The companion identifies itself as AI and avoids dependency-focused behavior.
