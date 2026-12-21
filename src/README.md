# ENVELORA app source

The live app `envelora/app.html` is built from the files in `parts/`.

## Build
    sh src/build.sh            # writes src/envelora-app.html
    cp src/envelora-app.html envelora/app.html

## Publish
1. Commit and push the branch and `main`.
2. Update `gh-pages` with the new `envelora/` folder; it serves
   https://alokmeher098.github.io/Travel/envelora/app.html

## Notes
- The order of files in `build.sh` matters.
- Not in the build (kept aside): `10h_origami.js` (origami art idea), `09e_laser.js` (Camera Laser Tag, removed).
- The AI assistant is called ENVI (code module is still `Siya` in `10g_siya.js`).
- Still to do when wanted: run `supabase/update-3.sql` in Supabase, Cloudflare relay URL, Twilio OTP, Grievance Officer details.
