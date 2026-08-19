# BusinessCRM - Complete CRM Solution

A modern, full-featured CRM built with Next.js, TypeScript, PostgreSQL, Supabase, Tailwind CSS, and shadcn/ui.

## Features

### 🎯 Core Modules

- **Dashboard** - Overview with KPIs, recent activity, and quick actions
- **Clients** - Client management with contacts, projects, and invoices
- **Leads** - Lead tracking with pipeline stages and status management
- **Estimates** - Create and manage estimates/quotes
- **Invoices** - Full invoice lifecycle (create, send, track, record payments)
- **Payments** - Payment tracking and reconciliation
- **Recurring Invoices** - Subscription and recurring billing management
- **Projects** - Project management with budgeting and time tracking
- **Tasks** - Task management with Kanban board and list views
- **Time Tracking** - Track time across projects and tasks
- **Expenses** - Expense categorization and tracking
- **Banking** - Bank account management and transaction tracking
- **Cash Flow** - Financial overview and cash flow analysis
- **Reports** - Business analytics and reporting
- **Chat** - Internal and client communication
- **Email Templates** - Automated email templates for invoices and estimates
- **Notifications** - System notifications and alerts
- **Team** - Team member and role management
- **Settings** - Business configuration, branding, invoicing, localization, and email settings

### 🎨 Design Features

- Modern, professional SaaS interface
- Fully responsive (desktop, tablet, mobile)
- Clean, minimal design with excellent information hierarchy
- Consistent design system using Tailwind CSS and shadcn/ui components
- Accessible and WCAG compliant

### 🛠️ Technical Features

- Next.js 16 with App Router
- TypeScript for type safety
- Supabase for authentication and database
- PostgreSQL database with comprehensive schema
- Server-side rendering and static generation
- Environment-based configuration
- Middleware for authentication

## Tech Stack

- **Frontend**: Next.js 16, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **Database**: PostgreSQL with migrations
- **Authentication**: Supabase Auth
- **Deployment**: VPS-ready with PM2 and Nginx

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL (or Supabase account)
- Git

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd business-crm

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local

# Edit .env.local with your Supabase credentials
# NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## Database Setup

### Option 1: Supabase (Recommended)

1. Create a new project at [supabase.com](https://supabase.com)
2. Get your project URL and API keys from Settings → API
3. Update `.env.local` with your credentials
4. Run migrations:
   ```bash
   npm run db:migrate
   ```

### Option 2: Local PostgreSQL

1. Install PostgreSQL locally
2. Create a database:
   ```bash
   createdb business_crm
   ```
3. Run migrations:
   ```bash
   psql -d business_crm -f supabase/migrations/001_initial_schema.sql
   ```
4. Update `.env.local` with local database credentials

## VPS Deployment Guide

### Complete Step-by-Step VPS Deployment

#### Step 1: Set Up Your VPS

```bash
# Connect to your VPS (replace with your server IP)
ssh root@your-server-ip

# Update system packages
apt update && apt upgrade -y

# Install required software
apt install -y curl git nginx ufw fail2ban

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Install PM2 for process management
npm install -g pm2

# Configure firewall
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable

# Set up fail2ban
systemctl enable fail2ban
systemctl start fail2ban
```

#### Step 2: Create Application User

```bash
# Create a non-root user for the application
adduser crmapp
usermod -aG sudo crmapp

# Switch to the application user
su - crmapp
```

#### Step 3: Clone and Build the Application

```bash
# Clone your repository
git clone <your-repo-url> crm-app
cd crm-app

# Install dependencies
npm ci

# Set up environment variables
cp .env.example .env.local
nano .env.local
# Add your Supabase credentials and production URL

# Build the application
npm run build
```

#### Step 4: Configure PM2

```bash
# Create PM2 ecosystem file
nano ecosystem.config.js
```

Add this content:

```javascript
module.exports = {
  apps: [{
    name: 'business-crm',
    script: 'npm',
    args: 'start',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
```

```bash
# Start the application
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Set up PM2 to start on boot
pm2 startup
# Copy and run the command that PM2 outputs
```

#### Step 5: Configure Nginx Reverse Proxy

```bash
# Create Nginx configuration
sudo nano /etc/nginx/sites-available/crm
```

Add this configuration (replace `your-domain.com` with your actual domain):

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    # Redirect HTTP to HTTPS (uncomment after setting up SSL)
    # return 301 https://$server_name$request_uri;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/crm /etc/nginx/sites-enabled/

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

#### Step 6: Set Up SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Certbot will automatically configure Nginx for SSL

# Test auto-renewal
sudo certbot renew --dry-run
```

#### Step 7: Update Application Configuration

```bash
# Switch back to app user
su - crmapp
cd crm-app

# Update .env.local with production URL
nano .env.local
# Change NEXT_PUBLIC_APP_URL=https://your-domain.com

# Rebuild the application
npm run build

# Restart PM2
pm2 restart business-crm
```

#### Step 8: Set Up Database Backups

```bash
# Create backup script
nano ~/backup-db.sh
```

Add this content:

```bash
#!/bin/bash
BACKUP_DIR=~/backups
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# For Supabase, use pg_dump with connection string
# Replace with your actual Supabase connection details
pg_dump $DATABASE_URL > $BACKUP_DIR/backup_$DATE.sql

# Keep only last 7 days of backups
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete

echo "Backup completed: backup_$DATE.sql"
```

```bash
# Make script executable
chmod +x ~/backup-db.sh

# Add to crontab (daily at 2 AM)
crontab -e
# Add: 0 2 * * * /home/crmapp/backup-db.sh >> /home/crmapp/backup.log 2>&1
```

#### Step 9: Monitoring and Logs

```bash
# View PM2 logs
pm2 logs business-crm

# Monitor resources
pm2 monit

# View Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

#### Step 10: Set Up Monitoring (Optional)

```bash
# Install Uptime Kuma for monitoring
docker run -d --restart=always -p 3001:3001 -v uptime-kuma:/app/data --name uptime-kuma louislam/uptime-kuma:1
```

Access at `https://your-domain.com:3001` and set up monitoring for your CRM.

## Maintenance

### Update Application

```bash
cd ~/crm-app

# Pull latest changes
git pull origin main

# Install dependencies
npm ci

# Build
npm run build

# Restart
pm2 restart business-crm
```

### Database Migrations

```bash
# Run new migrations
npm run db:migrate
```

### Backup and Restore

```bash
# Create manual backup
pg_dump $DATABASE_URL > backup.sql

# Restore from backup
psql $DATABASE_URL < backup.sql
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous/public key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `NEXT_PUBLIC_APP_URL` | Your application URL | Yes |
| `NEXT_PUBLIC_APP_NAME` | Application name | No (default: BusinessCRM) |

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:migrate` - Run database migrations

## Project Structure

```
business-crm/
├── src/
│   ├── app/
│   │   ├── (dashboard)/        # Protected routes with sidebar
│   │   │   ├── dashboard/      # Dashboard overview
│   │   │   ├── clients/        # Client management
│   │   │   ├── leads/          # Lead tracking
│   │   │   ├── estimates/      # Estimates/quotes
│   │   │   ├── invoices/       # Invoice management
│   │   │   ├── payments/       # Payment tracking
│   │   │   ├── recurring/      # Recurring invoices
│   │   │   ├── projects/       # Project management
│   │   │   ├── tasks/          # Task management
│   │   │   ├── time/           # Time tracking
│   │   │   ├── expenses/       # Expense tracking
│   │   │   ├── banking/        # Bank accounts
│   │   │   ├── cashflow/       # Cash flow analysis
│   │   │   ├── reports/        # Reports & analytics
│   │   │   ├── chat/           # Communication
│   │   │   ├── email/          # Email templates
│   │   │   ├── notifications/  # Notifications
│   │   │   ├── team/           # Team management
│   │   │   └── settings/       # Settings
│   │   ├── auth/               # Authentication pages
│   │   │   ├── login/          # Login page
│   │   │   └── signup/         # Signup page
│   │   ├── layout.tsx          # Root layout
│   │   ├── page.tsx            # Root redirect
│   │   └── globals.css         # Global styles
│   ├── components/
│   │   ├── layout/             # Layout components
│   │   │   └── sidebar.tsx     # Sidebar navigation
│   │   └── ui/                 # shadcn/ui components
│   ├── data/
│   │   └── mock.ts             # Mock data (for development)
│   ├── lib/
│   │   ├── supabase/           # Supabase clients
│   │   │   ├── client.ts       # Browser client
│   │   │   ├── server.ts       # Server client
│   │   │   └── middleware.ts   # Auth middleware
│   │   └── utils.ts            # Utility functions
│   ├── types/
│   │   └── index.ts            # TypeScript types
│   └── middleware.ts           # Next.js middleware
├── supabase/
│   └── migrations/             # Database migrations
│       └── 001_initial_schema.sql
├── public/                     # Static assets
├── .env.local                  # Environment variables
├── .env.example                # Environment template
├── next.config.js              # Next.js configuration
├── tailwind.config.ts          # Tailwind configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies
```

## Security Considerations

1. **Environment Variables**: Never commit `.env.local` to version control
2. **HTTPS**: Always use SSL in production
3. **Firewall**: Keep UFW enabled and only allow necessary ports
4. **Updates**: Regularly update system packages and dependencies
5. **Backups**: Set up automated database backups
6. **Monitoring**: Use PM2 and Nginx logs to monitor for issues
7. **Authentication**: Supabase handles auth securely with JWT tokens
8. **Rate Limiting**: Consider adding rate limiting for API routes

## Performance Optimization

1. **Image Optimization**: Use Next.js Image component for all images
2. **Code Splitting**: Next.js automatically splits code by route
3. **Caching**: Configure proper caching headers in Nginx
4. **CDN**: Consider using a CDN for static assets
5. **Database Indexes**: Ensure proper indexes on frequently queried columns
6. **PM2 Clustering**: Use cluster mode for better performance

## Troubleshooting

### Application won't start

```bash
# Check PM2 logs
pm2 logs business-crm

# Check if port 3000 is available
sudo lsof -i :3000

# Restart the application
pm2 restart business-crm
```

### Nginx 502 Bad Gateway

```bash
# Check if the application is running
pm2 status

# Check Nginx logs
sudo tail -f /var/log/nginx/error.log

# Restart both services
pm2 restart business-crm
sudo systemctl restart nginx
```

### Database connection issues

```bash
# Verify environment variables
cat .env.local

# Test database connection
npx supabase db push --dry-run
```

## Support

For issues and questions:
- Check the [Next.js documentation](https://nextjs.org/docs)
- Check the [Supabase documentation](https://supabase.com/docs)
- Check the [shadcn/ui documentation](https://ui.shadcn.com/docs)

## License

MIT License - feel free to use this project for your business.

## Roadmap

- [ ] Add file upload functionality for documents
- [ ] Implement real-time notifications with Supabase Realtime
- [ ] Add calendar integration for tasks and deadlines
- [ ] Implement advanced reporting with charts
- [ ] Add multi-language support
- [ ] Implement webhook integrations
- [ ] Add API endpoints for third-party integrations
- [ ] Implement advanced search across all modules
- [ ] Add bulk operations for clients, invoices, etc.
- [ ] Implement automated workflows

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting PRs.

---

Built with ❤️ using Next.js, Supabase, and shadcn/ui
