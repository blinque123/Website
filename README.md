# iTechCare website

The public website is a static Cloudflare Pages site. Its CSS and JavaScript are in
`assets/css/` and `assets/js/`. The private editor is not linked from the public
site; manually visit `/dashboard/` to be redirected to sign-in or the editor.
Page content, the admin account, and sessions are stored in Cloudflare D1. Images
remain in their current static locations or can be supplied as HTTPS image URLs.

## Configure and deploy Cloudflare Pages

This is a **Pages** project, not a Workers script. Deploy it with
`wrangler pages deploy`, not `wrangler deploy`; do not add a Worker `main`
entry point or `[assets]` section.

1. Authenticate with Wrangler: `npx wrangler login`.
2. Ensure the Pages project `itechcare-website` exists. If it does not, create
   it with `npx wrangler pages project create itechcare-website`.
3. Confirm `wrangler.toml` has the D1 database ID for `itechcare-content` and
   the `DB` binding. Apply the schema to that remote database:
   `npx wrangler d1 migrations apply itechcare-content --remote`.
4. Create an admin account locally with
   `node scripts/create-admin.mjs admin`. Enter a password of at least 12
   characters. The script prints a SQL upsert containing only the salted
   PBKDF2 hash; run that SQL in the D1 console or with
   `npx wrangler d1 execute itechcare-content --remote --command "<generated SQL>"`.
5. From this project directory, deploy with:
   `npx wrangler pages deploy . --project-name=itechcare-website`.
   The `pages_build_output_dir` and Pages Functions/D1 binding are configured
   in `wrangler.toml`.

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
"# Website" 
