# 🚀 Zynora 2.0 — 24/7 Deployment & Internet Access Guide

This guide details how to **push your project to GitHub** and keep it running **24/7 on the internet**, accessible from any smartphone, tablet, laptop, or desktop worldwide.

---

## 📌 Part 1: Push Project to GitHub

Your repository is connected to:
`https://github.com/praveenkumar499-alpha/Mr.Zyngram.git`

To push all your latest changes:

```powershell
# 1. Open PowerShell or Command Prompt in the project folder
cd c:\Users\prave\OneDrive\Desktop\Zyngram

# 2. Stage all modified and new files
git add .

# 3. Commit your changes
git commit -m "feat: complete user and admin authentication, email verification, clean chatbot UI, document CRUD, and 24/7 deployment setup"

# 4. Push to GitHub main branch
git push origin main
```

*(If prompted, log in via your GitHub web browser authorization or Personal Access Token).*

---

## 🌐 Part 2: Deploy 24/7 on the Internet (Free Options)

### Option A: Render.com (Recommended Free Cloud Hosting)

Render provides free automated deployments straight from your GitHub repository.

#### Step 1: Create Web Service on Render
1. Go to [https://render.com](https://render.com) and sign up / log in with your GitHub account.
2. Click **New +** → **Web Service**.
3. Select your repository: `praveenkumar499-alpha/Mr.Zyngram`.
4. Configure service settings:
   - **Name**: `zyngram-zynora`
   - **Region**: Singapore / Frankfurt / Oregon (choose closest)
   - **Branch**: `main`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: `Free`

#### Step 2: Set Environment Variables on Render
Under **Environment Variables**, add:
- `NODE_ENV` = `production`
- `PORT` = `4000`
- `ADMIN_SECRET` = `zyngram-admin-secret-2026`
- *(Optional)* `GOOGLE_CLIENT_ID` = `your-google-oauth-client-id`

Click **Create Web Service**. Render will automatically build and assign a permanent public HTTPS URL (e.g. `https://zyngram-zynora.onrender.com`).

#### Step 3: Keep Alive 24/7 (Prevent Free Tier Sleep)
Render free services sleep after 15 minutes of inactivity. To keep your app **awake and running 24/7 continuously**:
1. Go to [https://uptimerobot.com](https://uptimerobot.com) (100% Free).
2. Click **Add New Monitor**:
   - **Monitor Type**: `HTTP(s)`
   - **Friendly Name**: `Zynora Production Health`
   - **URL**: `https://your-app-name.onrender.com/api/health`
   - **Monitoring Interval**: `Every 10 minutes`
3. Click **Create Monitor**.
*Now UptimeRobot pings `/api/health` every 10 minutes, so your Render container never sleeps and runs 24/7!*

---

### Option B: Cloudflare Tunnel (Run 24/7 from your PC / Mini-PC for Free)

If you want to run the server on your Windows PC or a home server with zero cloud hosting costs:

1. Double-click [run-public-tunnel.bat](file:///c:/Users/prave/OneDrive/Desktop/Zyngram/run-public-tunnel.bat) in the project folder.
2. Cloudflared generates a secure public HTTPS URL (e.g., `https://random-subdomain.trycloudflare.com`).
3. To make it a permanent, auto-starting Windows service on boot:
   ```powershell
   npx cloudflared service install <your-tunnel-token>
   ```

---

### Option C: VPS / Cloud Server with PM2 (Ubuntu / Debian / AWS / Oracle Free Tier)

If deploying to an Ubuntu VPS:

```bash
# 1. Clone repository
git clone https://github.com/praveenkumar499-alpha/Mr.Zyngram.git
cd Mr.Zyngram

# 2. Install dependencies & PM2 process manager
npm install
npm install -g pm2

# 3. Start server with PM2 daemon
pm2 start server/server.js --name "zynora-2"

# 4. Save PM2 list so it restarts on system reboot automatically
pm2 save
pm2 startup
```

---

## 📱 Part 3: Access from Any Device (Mobile, Tablet, Mac, Windows)

Your app is built as a **Progressive Web App (PWA)**:
1. Open the public URL (e.g., `https://zyngram-zynora.onrender.com` or Cloudflare tunnel URL) on any phone's browser (Safari on iPhone, Chrome on Android).
2. Tap **Share** → **Add to Home Screen** (iOS) or **Install App** (Android).
3. The app opens full-screen like a native mobile app with instant touch responsiveness!

---

## 🔐 Part 4: Authentication & Roles Summary

| Role | Access Scope | Interface Experience |
|---|---|---|
| **USER** | Clean Conversational Chatbot, Conversation Sessions | **Minimal, distraction-free Chatbot**. Technical metrics, BM25 scores, and internal traces are strictly hidden. Register via 1-Click Google or Email Verification. |
| **ADMIN** | Full Administrator Center | Access to Knowledge Base Management (CRUD & Upload), Monitoring Observability Dashboard, Production Logs & Trace Tracking, 15-Q Benchmark, and Pipeline Inspector. |

### Access & Security Credentials
- **Master Admin Security Key**: `zyngram-admin-secret-2026`
- **Administrator Email**: `praveenkumarbapanapalli1981@gmail.com`
- **Real Email Verification**: Enter your Gmail address and [Google App Password](https://myaccount.google.com/apppasswords) in `.env` or directly in the in-modal SMTP configuration card.

