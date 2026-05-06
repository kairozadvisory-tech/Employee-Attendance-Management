# Aglow Rec Solutions — Attendance Portal

A professional Employee Attendance Management System built with Node.js + Express.

---

## 🚀 Quick Start (Local)

```bash
npm install
npm start
# Open http://localhost:3000
```

### Demo Credentials
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@aglowrec.in | admin123 |
| Employee | rahul@aglowrec.in | emp123 |
| Employee | priya@aglowrec.in | emp123 |

---

## 🌐 Deploy to Railway (FREE — Recommended)

**Railway gives you a live URL like `https://aglow-portal.up.railway.app` that all employees can access.**

### Step 1: Create a GitHub Repository
1. Go to [github.com](https://github.com) → New Repository
2. Name it `aglow-attendance-portal`
3. Upload all these files

### Step 2: Deploy on Railway
1. Go to [railway.app](https://railway.app) → Sign up with GitHub
2. Click **New Project** → **Deploy from GitHub Repo**
3. Select your repository
4. Railway auto-detects Node.js and deploys it!
5. Click **Settings** → **Domains** → **Generate Domain**
6. Share the URL with your team ✅

### Step 3: Set Environment Variables (Optional but Recommended)
In Railway dashboard → **Variables**:
```
JWT_SECRET=your-very-secret-key-change-this-123
PORT=3000
```

---

## 🌐 Deploy to Render (FREE Alternative)

1. Go to [render.com](https://render.com) → Sign up
2. New → **Web Service** → Connect GitHub repo
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Click Deploy → Get your live URL

---

## 🖥 Deploy to VPS (Ubuntu/DigitalOcean)

```bash
# 1. SSH into your server
ssh root@YOUR_SERVER_IP

# 2. Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 3. Upload your files and install
cd /var/www/aglow-portal
npm install

# 4. Install PM2 (keeps app running)
npm install -g pm2
pm2 start server.js --name aglow-portal
pm2 startup   # Auto-restart on reboot
pm2 save

# 5. (Optional) Setup Nginx reverse proxy
# Your app will run on http://YOUR_SERVER_IP:3000
```

---

## 📁 Project Structure

```
aglow-portal/
├── server.js          ← Backend API (Express)
├── package.json       ← Dependencies
├── data/              ← Database (auto-created, JSON files)
│   ├── users.json
│   ├── attendance.json
│   └── leaves.json
├── public/
│   └── index.html     ← Frontend (single page app)
└── README.md
```

---

## ✨ Features

### Employee
- ✅ Clock In / Clock Out with timestamps
- ✅ View attendance history (last 12 months)
- ✅ Apply for leave (Casual, Sick, Earned, etc.)
- ✅ Track leave balance & application status

### Admin
- ✅ Real-time dashboard (present today, on leave, pending approvals)
- ✅ View all employees' attendance (daily + monthly views)
- ✅ Approve / Reject leave requests
- ✅ Add, Edit, Remove employees
- ✅ 12 months historical data
- ✅ Monthly summary with hours worked

---

## 🔒 Security Notes

- Change `JWT_SECRET` in production
- All passwords are bcrypt-hashed
- JWT tokens expire after 7 days

---

Built for Aglow Rec Solutions | © 2024
