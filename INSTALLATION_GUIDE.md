# Evolution API SaaS - دليل التثبيت على VPS

## متطلبات السيرفر (Hostinger VPS)

### الحد الأدنى للمواصفات
| المكون | الحد الأدنى | الموصى به |
|--------|-------------|-----------|
| CPU | 2 Cores | 4 Cores |
| RAM | 4 GB | 8 GB |
| Storage | 40 GB SSD | 80 GB SSD |
| OS | Ubuntu 22.04 LTS | Ubuntu 22.04 LTS |

### البرامج المطلوبة
- Node.js 20 LTS
- PostgreSQL 15+
- Nginx
- PM2
- Git
- Certbot (SSL)

---

## خطوات التثبيت

### 1. تحديث النظام
```bash
sudo apt update && sudo apt upgrade -y
```

### 2. تثبيت Node.js 20
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v  # التحقق من الإصدار
```

### 3. تثبيت PostgreSQL
```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# إنشاء قاعدة البيانات والمستخدم
sudo -u postgres psql
CREATE USER evolution WITH PASSWORD 'YOUR_STRONG_PASSWORD';
CREATE DATABASE evolution_api OWNER evolution;
GRANT ALL PRIVILEGES ON DATABASE evolution_api TO evolution;
\q
```

### 4. تثبيت Nginx
```bash
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 5. تثبيت PM2
```bash
sudo npm install -g pm2
```

### 6. تثبيت Git و Build Tools
```bash
sudo apt install -y git build-essential
```

---

## تثبيت المشروع

### 1. استنساخ المشروع
```bash
cd /var/www
sudo git clone https://github.com/YOUR_REPO/evolution-api.git
cd evolution-api
sudo chown -R $USER:$USER /var/www/evolution-api
```

### 2. تثبيت الحزم
```bash
npm install
```

### 3. إعداد متغيرات البيئة
```bash
cp .env.example .env
nano .env
```

### متغيرات البيئة المطلوبة (.env)
```env
# Server Configuration
SERVER_PORT=5000
SERVER_TYPE=http
SERVER_URL=https://YOUR_DOMAIN.com

# Database
DATABASE_PROVIDER=postgresql
DATABASE_CONNECTION_URI=postgresql://evolution:YOUR_STRONG_PASSWORD@localhost:5432/evolution_api

# Authentication
AUTHENTICATION_API_KEY=YOUR_SECURE_API_KEY_HERE
AUTHENTICATION_JWT_SECRET=YOUR_JWT_SECRET_32_CHARS_MIN

# Email Service (Resend)
RESEND_API_KEY=re_xxxxxxxxxxxx
EMAIL_FROM=noreply@yourdomain.com

# Storage
STORE_MESSAGES=true
STORE_MESSAGE_UP=true
STORE_CONTACTS=true
STORE_CHATS=true

# Cache
CACHE_LOCAL_ENABLED=true
CACHE_REDIS_ENABLED=false

# WebSocket
WEBSOCKET_ENABLED=true

# Logging
LOG_LEVEL=ERROR
LOG_COLOR=true

# CORS
CORS_ORIGIN=*
CORS_METHODS=GET,POST,PUT,DELETE
CORS_CREDENTIALS=true
```

### 4. إعداد قاعدة البيانات
```bash
npm run db:generate
npm run db:deploy
```

### 5. بناء المشروع
```bash
npm run build
```

---

## إعداد PM2

### إنشاء ملف ecosystem.config.js
```bash
nano ecosystem.config.js
```

```javascript
module.exports = {
  apps: [{
    name: 'evolution-api',
    script: 'dist/main.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      SERVER_PORT: 5000
    }
  }]
};
```

### تشغيل التطبيق
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### أوامر PM2 المفيدة
```bash
pm2 status          # عرض حالة التطبيقات
pm2 logs            # عرض السجلات
pm2 restart all     # إعادة تشغيل
pm2 stop all        # إيقاف
```

---

## إعداد Nginx (Reverse Proxy)

### إنشاء ملف التكوين
```bash
sudo nano /etc/nginx/sites-available/evolution-api
```

```nginx
server {
    listen 80;
    server_name YOUR_DOMAIN.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }

    client_max_body_size 100M;
}
```

### تفعيل الموقع
```bash
sudo ln -s /etc/nginx/sites-available/evolution-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## إعداد SSL (Let's Encrypt)

### تثبيت Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### الحصول على شهادة SSL
```bash
sudo certbot --nginx -d YOUR_DOMAIN.com
```

### التجديد التلقائي
```bash
sudo certbot renew --dry-run
```

---

## إعدادات الأمان

### 1. إعداد Firewall (UFW)
```bash
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

### 2. تثبيت Fail2ban
```bash
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 3. تأمين PostgreSQL
```bash
sudo nano /etc/postgresql/15/main/pg_hba.conf
# تأكد من أن الاتصالات المحلية فقط مسموحة
```

---

## التحقق من التثبيت

### اختبار API
```bash
curl http://localhost:5000/
```

### الوصول عبر المتصفح
- الصفحة الرئيسية: `https://YOUR_DOMAIN.com`
- تسجيل الدخول: `https://YOUR_DOMAIN.com/login`
- لوحة التحكم: `https://YOUR_DOMAIN.com/dashboard`
- لوحة الإدارة: `https://YOUR_DOMAIN.com/admin`
- مدير API: `https://YOUR_DOMAIN.com/manager`

---

## النسخ الاحتياطي

### نسخ قاعدة البيانات
```bash
pg_dump -U evolution evolution_api > backup_$(date +%Y%m%d).sql
```

### استعادة النسخة
```bash
psql -U evolution evolution_api < backup_file.sql
```

### نسخ احتياطي تلقائي (Cron)
```bash
crontab -e
# إضافة السطر التالي للنسخ اليومي
0 2 * * * pg_dump -U evolution evolution_api > /var/backups/evolution_$(date +\%Y\%m\%d).sql
```

---

## استكشاف الأخطاء

### التحقق من السجلات
```bash
pm2 logs evolution-api
sudo tail -f /var/log/nginx/error.log
```

### إعادة تشغيل الخدمات
```bash
pm2 restart evolution-api
sudo systemctl restart nginx
sudo systemctl restart postgresql
```

### التحقق من حالة الخدمات
```bash
pm2 status
sudo systemctl status nginx
sudo systemctl status postgresql
```

---

## ملاحظات هامة

1. **غيّر كلمات المرور الافتراضية** قبل الإنتاج
2. **احتفظ بنسخ احتياطية** منتظمة
3. **حدّث النظام** بشكل دوري
4. **راقب السجلات** للكشف عن المشاكل
5. **استخدم HTTPS** دائماً في الإنتاج

---

## الدعم
- التوثيق الرسمي: https://doc.evolution-api.com
- GitHub: https://github.com/EvolutionAPI/evolution-api
