# Going live: storage and real face matching

Enter every key yourself in Render (Environment tab of the web service). Never put keys in the code or in a chat.

## 1. Supabase (weddings, RSVPs, photo list)

1. Create a project at https://supabase.com/dashboard, region **Mumbai (ap-south-1)**.
2. Open **SQL Editor**, paste all of `supabase/schema.sql` and press **Run**.
3. Open **Settings > API Keys** and create a **secret key** (`sb_secret_…`). Supabase is retiring the older `service_role` key in early 2027.
4. In Render add:
   - `SUPABASE_URL` = `https://<project ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = the secret key

Free projects are paused after about a week of low activity, so check the project before a wedding.

## 2. Cloudflare R2 (photo files)

1. In https://dash.cloudflare.com open **R2 object storage** and activate it.
2. **Create bucket**, for example `wedding-photos`. Keep it private and don't choose a jurisdiction.
3. On the R2 overview, next to **API Tokens**, choose **Manage**, then create a token with **Object Read & Write** for that bucket only.
4. Copy the keys straight away; the secret is shown once. In Render add:
   - `R2_ACCOUNT_ID` = the account ID in the endpoint `https://<account id>.r2.cloudflarestorage.com`
   - `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET` = the bucket name

The first 10 GB are free and downloads are free. A wedding of 2,000 photos at 10 MB is about 20 GB.

## 3. AWS Rekognition (face matching)

1. In the AWS console open **IAM > Policies > Create policy > JSON** and paste:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "rekognition:CreateCollection",
           "rekognition:DeleteCollection",
           "rekognition:IndexFaces",
           "rekognition:SearchFaces",
           "rekognition:ListFaces",
           "rekognition:DeleteFaces"
         ],
         "Resource": "arn:aws:rekognition:ap-south-1:*:collection/wis-*"
       }
     ]
   }
   ```

2. **IAM > Users > Create user**, without console access, and attach that policy.
3. Open the user, **Security credentials > Create access key**.
4. In Render add `AWS_REGION` = `ap-south-1`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and change `FACE_MATCHER` to `rekognition`.

Set a budget alert under **Billing > Budgets**. Each photo costs one indexing call plus one search for every face in it.

## 4. Check it

Set `SEED_DEMO=false`, save, and let Render redeploy. In the dashboard open a wedding's **Share** tab. It should say:

> Running on: data supabase, files r2, face matching rekognition.

Weddings made before this were on temporary disk and do not move across.

## 5. Daily face data cleanup

Selfies and face data are deleted 90 days after a wedding's last function (`FACE_DATA_RETENTION_DAYS` changes this). The cleanup runs when somebody uses the site. A daily call covers the days when nobody does. In Supabase, enable the `pg_cron` and `pg_net` extensions, then run:

```sql
select cron.schedule(
  'face-data-cleanup',
  '30 21 * * *', -- 03:00 India time
  $$ select net.http_get(
       url := 'https://wedding-invite-studio.onrender.com/api/maintenance/cleanup',
       timeout_milliseconds := 120000
     ) $$
);
```
