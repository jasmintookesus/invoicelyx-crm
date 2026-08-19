# Quick Deployment Checklist

## Before Deployment

- [ ] Update `.env.local` with your Supabase credentials
- [ ] Update `NEXT_PUBLIC_APP_URL` with your production domain
- [ ] Run `npm run build` to ensure no build errors
- [ ] Test locally with `npm run start`
- [ ] Push code to your Git repository

## VPS Deployment Steps

### 1. Server Setup
```bash
ssh root@your-server-ip
apt update && apt upgrade -y
apt install -y curl git nginx ufw fail2ban
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
npm install -g pm2
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
```

### 2. Create App User
```bash
adduser crmapp
usermod -aG sudo crmapp
su - crmapp
```

### 3. Deploy Application
```bash
git clone <your-repo-url> crm-app
cd crm-app
npm ci
cp .env.example .env.local
nano .env.local  # Add your credentials
npm run build
```

### 4. Configure PM2
```bash
# Create ecosystem.config.js (see README)
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # Run the command it outputs
```

### 5. Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/crm
# Add config (see README)
sudo ln -s /etc/nginx/sites-available/crm /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. Set Up SSL
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### 7. Database Setup
```bash
# In Supabase dashboard or run migrations
npm run db:migrate
```

### 8. Final Checks
- [ ] Visit https://your-domain.com
- [ ] Test login/signup
- [ ] Check all modules work
- [ ] Verify SSL is active
- [ ] Set up monitoring

## Post-Deployment

### Daily Maintenance
```bash
# Check logs
pm2 logs business-crm

# Monitor resources
pm2 monit
```

### Updates
```bash
cd ~/crm-app
git pull origin main
npm ci
npm run build
pm2 restart business-crm
```

### Backups
- Set up automated database backups (see README)
- Test restore procedure regularly

## Troubleshooting

### App won't start
```bash
pm2 logs business-crm
pm2 restart business-crm
```

### 502 Bad Gateway
```bash
pm2 status
sudo tail -f /var/log/nginx/error.log
```

### Database issues
```bash
# Check environment variables
cat .env.local
```

## Security Reminders

- [ ] Never commit `.env.local` to Git
- [ ] Keep system packages updated: `apt update && apt upgrade -y`
- [ ] Monitor logs regularly
- [ ] Set up fail2ban properly
- [ ] Use strong passwords for all accounts
- [ ] Enable 2FA on Supabase dashboard

## Performance Tips

- [ ] Enable Next.js Image optimization
- [ ] Configure proper caching in Nginx
- [ ] Use CDN for static assets (optional)
- [ ] Monitor database query performance
- [ ] Set up proper indexes in Supabase

## Need Help?

- Check the full README.md for detailed instructions
- Review Next.js docs: https://nextjs.org/docs
- Review Supabase docs: https://supabase.com/docs
