# MISTER ALI MULTANI official website

Node.js + Express + SQLite. Black/white/gold site, working order and contact forms, WhatsApp buttons, secure admin dashboard at /admin.

## Run locally
1. Install Node.js 18+, then in this folder: `npm install`
2. Start: `ADMIN_PASSWORD="your-long-password" npm start` (Windows PowerShell: `$env:ADMIN_PASSWORD="..."; npm start`)
3. Site: http://localhost:3000  Admin: http://localhost:3000/admin (user `admin`)

Environment variables: ADMIN_PASSWORD (required, 10+ chars), ADMIN_USER, SESSION_SECRET (long random text), SITE_URL (e.g. https://misteralimultani.com.pk), NODE_ENV=production, DATA_DIR (where database and uploads live).

## Deploy
Use any Node host with a persistent disk (Render, Railway, Fly.io or a VPS). Set the variables above, build command `npm install`, start command `npm start`, and point DATA_DIR at the persistent disk. Always use HTTPS.

## Domain
You have not bought the domain yet. Register misteralimultani.com.pk (or misteralimultani.pk) with a PKNIC-accredited registrar (.pk registration may need CNIC or business documents). Then add the DNS records your host shows you (usually a CNAME for www and an A record or ALIAS for the root) and enable the host's free HTTPS certificate.

## Google Search Console
1. Go to search.google.com/search-console and add your domain property.
2. Verify with the DNS TXT record Google gives you, added at your registrar.
3. Submit https://misteralimultani.com.pk/sitemap.xml. Google Analytics: create a GA4 property and paste the G-XXXX ID in Admin, Settings, ga_id.
Indexing takes time and rankings are never guaranteed.

## Backup
Copy the whole DATA_DIR (site.db and uploads/) regularly, for example weekly, to a safe place off the server.

## Android app (future)
Options: a PWA/Trusted Web Activity wrapper of this site, or a native/Flutter app that reads the same JSON from /api/site. Create a Google Play Developer account (one-time fee), prepare a privacy policy and store listing, upload a signed app bundle (.aab) and submit for review. The website does not publish an app by itself.
