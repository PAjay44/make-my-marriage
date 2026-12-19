# Cloudflare R2 development setup

## 1. Open R2

1. Sign in at https://dash.cloudflare.com/.
2. Open **Storage & databases → R2 → Overview**.
3. If prompted, review the subscription and pricing before enabling R2. Usage can incur charges. Set billing alerts in your account if available.

## 2. Create a private development bucket

1. Select **Create bucket**.
2. Name it `make-my-marriage-dev-photos`.
3. Choose an appropriate location hint or automatic placement and create the bucket.
4. Keep public access, the r2.dev URL and custom public domains disabled.

## 3. Create scoped S3 credentials

1. Return to **R2 → Overview → Manage** next to API Tokens.
2. Create an Account API token for the application.
3. Choose **Object Read & Write** and restrict it to the development bucket only.
4. Create the token and copy the Access Key ID and Secret Access Key into your local secret store. The secret is shown once.
5. Copy the account ID from the S3 endpoint `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.

## 4. Configure local environment

Add these entries to `.env.local` and replace the placeholders. Never commit the file or send the secret in chat.

```dotenv
R2_ACCOUNT_ID=your-account-id
R2_BUCKET_NAME=make-my-marriage-dev-photos
R2_ACCESS_KEY_ID=your-access-key-id
R2_SECRET_ACCESS_KEY=your-secret-access-key
```

Use separate credentials and buckets for production. For deployed environments, add the variables in the hosting project's environment settings, selecting the intended environment.

## 5. Configure browser CORS

1. Open the bucket's **Settings → CORS policy**.
2. Add the following policy, adjusting the origin if your local dev server uses a different port.

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3600
  }
]
```

For a deployed app, add its exact HTTPS origin to the corresponding bucket policy. CORS permits browser requests and does not make the bucket public.

## 6. Test

1. Restart `npm run dev`.
2. Sign in as a wedding admin and open **Photo Albums**.
3. Create an album linked to an existing event.
4. Upload a JPEG, PNG or WebP under 25 MB and open it in the viewer.
5. Open an invited guest's RSVP link and select **View and share event photos**. Verify that the guest only sees that event's album.
6. Check the R2 bucket for private objects under `photos/`. Temporary uploads use `pending/`.

## 7. Cleanup and launch checks

Set an R2 lifecycle rule for the `pending/` prefix to expire abandoned temporary objects after one day. Review storage costs and quotas before launch. Rotate or revoke leaked tokens immediately. Pending database records and failed uploads still need a scheduled cleanup job before production.

Official references

- https://developers.cloudflare.com/r2/get-started/s3/
- https://developers.cloudflare.com/r2/buckets/cors/
- https://developers.cloudflare.com/r2/api/s3/presigned-urls/
