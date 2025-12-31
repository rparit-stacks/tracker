# Vercel Deployment Guide

## Quick Deploy Steps

After running `vercel` command, when prompted:

1. **Set up and deploy?** → `yes` ✅ (You already did this)

2. **Which scope?** → Select your scope ✅ (You already did this)

3. **Link to existing project?** → `no` ✅ (You already did this)

4. **Project name?** → `tracker-backend` ✅ (You already did this)

5. **Code directory?** → `./` ✅ (You already did this)

6. **Next prompts:**
   - **Override settings?** → `No` (or press Enter)
   - **Build Command?** → Press Enter (uses `npm run build` from vercel.json)
   - **Output Directory?** → Press Enter (not needed, using API routes)
   - **Install Command?** → Press Enter (uses `npm install`)

7. **Environment Variables** - You'll need to add these:
   - `SUPABASE_URL` - Your Supabase project URL
   - `SUPABASE_KEY` - Your Supabase anon key
   - `DATABASE_URL` - Your PostgreSQL connection string (if using)
   - `PORT` - Optional (Vercel sets this automatically)
   - `NODE_ENV` - Set to `production`

## Adding Environment Variables

After initial deployment, add environment variables:

```bash
vercel env add SUPABASE_URL
vercel env add SUPABASE_KEY
vercel env add DATABASE_URL
```

Or add them in Vercel Dashboard → Project → Settings → Environment Variables

## Deploy Command

```bash
# Deploy to production
vercel --prod

# Or just deploy (preview)
vercel
```

## Project Structure for Vercel

```
user-app/
├── api/
│   └── index.ts          # Vercel serverless function
├── src/                  # Your source code
├── vercel.json           # Vercel configuration
├── package.json
└── tsconfig.json
```

## Important Notes

- Vercel will automatically detect the `api/` folder
- The Express app runs as a serverless function
- All routes are accessible via the Vercel URL
- Database initialization happens on cold start
- File uploads up to 200MB are supported

## Testing After Deployment

Visit: `https://your-project.vercel.app/health`

You should see:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "..."
}
```

