<<<<<<< HEAD
# MALLA B Premier League – Season 2

1. `npm install`
2. `cp .env.example .env.local` and fill in: MONGODB_URI, MONGODB_DB, JWT_SECRET, AWS_S3_STUDENT_PHOTO_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
3. Create the first committee admin: `npm run create-admin -- "Name" you@example.com StrongPassword` (Node 20.6+)
4. `npm run dev` → site at http://localhost:3000, committee login at /admin/login

The S3 bucket can stay private: photos are shown to admins through 1-hour signed URLs.
The IAM user needs s3:PutObject, s3:GetObject, s3:DeleteObject on the bucket.

## Approved players PDF (admin only)

On the committee dashboard, select **Download approved players PDF**. The complete approved-player list opens in a new tab, regardless of dashboard filters or pagination. Choose **Save as PDF** in the print dialog and disable browser headers and footers. The list includes registration IDs, names, mobile numbers, roles, and villages, with **Developed by Jakeer sasanoor** at the top-right of each page. This uses browser PDF printing without extra dependencies.
=======
"# mplseason" 
"# mplseason" 
>>>>>>> ca5b67befc90c813679c0ea17fc144a5d9b22c59
