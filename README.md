# iTechCare website

The public website is a static Cloudflare Pages site. Its CSS and JavaScript are in
`assets/css/` and `assets/js/`. The private editor is not linked from the public
site; manually visit `/dashboard/` to be redirected to sign-in or the editor.
Page content, the admin account, and sessions are stored in Cloudflare D1. Images
remain in their current static locations or can be supplied as HTTPS image URLs.

## Configure Cloudflare Pages and D1

1. Install or run Wrangler (`npx wrangler`) and authenticate with
   `npx wrangler login`.
2. Create the database: `npx wrangler d1 create itechcare-content`.
3. Copy the returned database ID into `wrangler.toml`, replacing
   `REPLACE_WITH_YOUR_D1_DATABASE_ID`. Keep the `DB` binding and database name
   consistent with the D1 configuration in Cloudflare Pages.
4. Apply the schema to the remote database:
   `npx wrangler d1 migrations apply itechcare-content --remote`.
5. Create an admin account locally with
   `node scripts/create-admin.mjs admin`. Enter a password of at least 12
   characters. The script prints a SQL upsert containing only the salted
   PBKDF2 hash; run that SQL in the D1 console or with
   `npx wrangler d1 execute itechcare-content --remote --command "<generated SQL>"`.
6. Deploy this folder as the Cloudflare Pages output directory. The checked-in
   `wrangler.toml` sets the output directory to `.` and enables the D1 Pages
   Functions binding.

For local development, create a local D1 database with Wrangler, apply the
migrations with `--local`, add a local admin using the generated SQL with
`--local`, then run `npx wrangler pages dev .`. The login and editor APIs require
Pages Functions and will not work when opening `index.html` directly from disk
or serving it with a static-only preview server.

## Edit the website

Open `/dashboard/` on the deployed site and sign in. The editor updates
the marked page copy, search title/description, contact links, service images,
company logo, and favicon. Image inputs accept HTTPS URLs and relative paths.
Cloudflare Image Resizing URLs can be pasted directly when Image Resizing is
enabled for the zone. Saved content is applied to the public page at load time;
no rebuild is needed.

The admin session uses a Secure, HttpOnly, SameSite cookie and expires after
eight hours. Passwords are stored as salted PBKDF2 hashes; D1 stores only
hashed session tokens. Sign-in is temporarily rate-limited after repeated
failed attempts. Do not publish the generated admin SQL or password.
