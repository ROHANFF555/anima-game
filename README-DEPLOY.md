# নিজের সার্ভারে চালানো + অটো-আপডেট

গেমটা কেবল তিনটি স্ট্যাটিক ফাইল: `index.html` (গেম), `launcher.html` (ফুলস্ক্রিন লঞ্চার), আর দরকার হলে `stickman-fighter-3d.html`।
কোনো বিল্ড স্টেপ নেই, কোনো npm dependency নেই — Three.js CDN থেকে লোড হয়।

---


## ✅ লাইভ লিংক (Vercel — অটো আপডেট)

**https://anima-konoha-3d.vercel.app**

- পেজ খুললেই ⛶ **ফুলস্ক্রিনে খেলো** বাটন → এক ক্লিকে আসল OS-লেভেল ফুলস্ক্রিন।
- লঞ্চার প্রতিবার গেমের ফাইল সরাসরি GitHub থেকে (`?hosted` নয়, `no-store`) টেনে নেয়,
  তাই রিপোতে নতুন কমিট হলেই **রিফ্রেশ করলেই নতুন ভার্সন** — কোনো রিডিপ্লয় লাগে না।
- ব্যাকআপ অ্যালিয়াস: https://anima-konoha-3d-rohan-1afb.vercel.app

## ১. সবচেয়ে সহজ: Vercel (git push করলেই লাইভ আপডেট)

1. `vercel.com` → **Add New → Project** → আপনার `ROHANFF555/anima-game` রিপো রিপোর্ট করান।
2. Framework Preset: **Other**, Build Command খালি, Output Directory: `.` (রুট)
3. Deploy → `https://<project>.vercel.app` লিংক পাবেন।
4. এরপর প্রতিবার আমি এই ব্রাঞ্চে পুশ করলে Vercel **নিজে থেকেই** নতুন ভার্সন ডিপ্লয় করবে — আপনাকে কিছু করতে হবে না।

> পুরো প্রিভিউ সবচেয়ে ভালো চলে `https://<project>.vercel.app/launcher.html` থেকে (ফুলস্ক্রিন সহ)।

## ২. Netlify / Cloudflare Pages (একইভাবে)

- Netlify: Build command খালি, Publish directory `.`
- Cloudflare Pages: Framework `None`, build output `.`
- তিনটাতেই রিপো কানেক্ট করলে `git push` = অটো ডিপ্লয়।

## ৩. নিজের VPS/ল্যাপটপ (auto-pull loop)

```bash
# একবার
git clone -b arena/2603c64a-anima-game https://github.com/ROHANFF555/anima-game.git /srv/anima
cd /srv/anima
python3 -m http.server 8000 --bind 0.0.0.0     # বা nginx/caddy দিয়ে সার্ভ করুন
```

আপডেট নিজে নিজে আসার জন্য (`tools/watch-deploy.sh` ফাইলটা রিপোতে দেওয়া আছে):

```bash
cd /srv/anima
./tools/watch-deploy.sh          # প্রতি ২০ সেকেন্ডে git pull করে; হার্ড-রিফ্রেশ (Ctrl+Shift+R) লাগবে না
```

systemd দিয়ে চিরস্থায়ী করতে:

```ini
# /etc/systemd/system/anima-watch.service
[Unit]
Description=Anima Konoha auto-deploy watcher
After=network-online.target

[Service]
WorkingDirectory=/srv/anima
ExecStart=/srv/anima/tools/watch-deploy.sh
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now anima-watch
```

## ৪. GitHub Actions দিয়ে নিজের সার্ভারে পুশ (SSH deploy)

`.github/workflows/deploy.yml` টেমপ্লেটটাও রিপোতে আছে — শুধু `HOST`, `USER`, `SSH_KEY` সিক্রেট বসালেই প্রতিবার push-এ সার্ভার আপডেট হবে।

## ক্যাশে সমস্যা এড়াতে

গেম নিজেই `index.html`-এ এই মেটা রাখে না, তাই ব্রাউজার ক্যাশে করতে পারে। নginx হলে:

```nginx
location ~* \.html$ { add_header Cache-Control "no-cache, must-revalidate"; }
location = / { try_files /launcher.html =404; }
```

`tools/watch-deploy.sh` ব্যবহার করলে স্ক্রিপ্ট শেষে `touch` করে ফাইল টাইমস্ট্যাম্প বদলায় — সাধারণ static সার্ভারেও নতুন ফাইল ধরা পড়ে।

## 📌 বাস্তব অবস্থা (যাচাই করা)

- **লাইভ:** https://anima-konoha-3d.vercel.app — রুট পেজে লঞ্চার দেখায়।
- Vercel প্রজেক্ট: `anima-konoha-3d` (`prj_EnBtIDC4bFRBr9lagyOY0fQIubE1`), team `rohan-1afb`.
- Vercel সেটিংস: framework `vite`, install `true`, build `mkdir -p dist; cp index.html dist/index.html`, output `dist`।
- লঞ্চার প্রতিবার `raw.githubusercontent.com/ROHANFF555/anima-game/arena/2603c64a-anima-game/index.html`
  (ফলব্যাক: jsDelivr) থেকে গেম টেনে `srcdoc` iframe-এ চালায় — তাই পুশ করা নতুন কোড রিফ্রেশেই পাওয়া যায়।
- Vercel-এর গিট অটো-ডিপ্লয় চালু হয়নি: এই কানেক্টরে GitHub "Login Connection" নেই
  (`Failed to link ROHANFF555/anima-game`), GitHub Pages API-ও 403 দেয়। তাই অটো-আপডেট আসছে
  রানটাইম-ফেচ থেকে, ডিপ্লয়মেন্ট থেকে নয়।
- লোকাল প্রিভিউ: `python3 tools/serve.py 8080` → `/` = লঞ্চার, `/index.html` = গেম।

## 🎮 নতুন নিয়ন্ত্রণ (২০২৬-১২-১০)

| কাজ | কী |
|---|---|
| দৌড় | **🏃 দৌড়** বাটন (`#run-btn`) চেপে ধরো — অথবা কীবোর্ডে `Shift`। গতি ×১.৯৫, ধাপ দ্রুত, পায়ে ধুলো ওঠে |
| শুধু দৌড়ানো | দিক না দিয়ে শুধু RUN ধরে রাখলে মাউস যেদিকে মুখ, সেদিকেই ছুটবে |
| ঘোরা | **মাউস ঘোরাও** — `camYaw` ঘুরলে ক্যারেক্টারও সেই দিকে ঘুরে; `W` = ক্যামেরা থেকে সামনে (third-person steer) |
| জুম | মাউস হুইল (`CAM_DIST` ২.৬–১১) |
| লাফ | `Space` / ␣ বাটন — anticipation crouch → takeoff → apex tuck → land absorb (ক্যাপশন নয়, আসল ৪ ফেজ) |

যাচাই: `node tests/konoha-test.js` → ৩৮ চেক (রান স্পিড, ক্যামেরা-রিলেটিভ মুভমেন্ট, জাম্প হাইট, হাঁটু বাঁকানো, অবতরণ)।
