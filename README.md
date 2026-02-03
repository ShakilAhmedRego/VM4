# VerifiedMeasure - Deployment Guide

## 3 Simple Steps

### Step 1: GitHub
1. Go to github.com → New Repository → name it `verifiedmeasure`
2. Upload all files from this folder

### Step 2: Supabase
1. Go to supabase.com → New Project → name it `verifiedmeasure`
2. Go to SQL Editor → New Query
3. Copy ALL of `DATABASE_SETUP.sql` and paste it
4. Click Run (you'll see "Success. No rows returned" - that's correct!)
5. Go to Settings → API and copy:
   - Project URL
   - anon public key

### Step 3: Vercel
1. Go to vercel.com → Import your GitHub repo
2. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = (your Project URL)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = (your anon key)
3. Click Deploy

## Make Yourself Admin

1. Go to your deployed site → Sign up with work email
2. Check email → click verification link
3. Go back to Supabase → SQL Editor → New Query
4. Run this (replace with YOUR email):

```sql
UPDATE user_profiles 
SET role = 'admin', credits = 999999 
WHERE email = 'your@email.com';
```

5. Refresh your site → you're now admin!

## CSV Format for Uploading Leads

```csv
company_name,contact_name,email,phone,industry,location,company_size,revenue_range,capital_need
Acme Corp,John Doe,john@acme.com,555-1234,SaaS,CA,50-100,$5M-$10M,$500K-$1M
```

## Features
- ✅ Token/Credit system
- ✅ CSV upload for leads
- ✅ Free re-downloads
- ✅ Admin credit management
- ✅ Work email validation

Built with Next.js 14 + Supabase
