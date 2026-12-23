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
- `01b_design.html` is the design layer: colours, buttons, cards and the desktop layout. It loads after `01_head.html`, so change looks here.
- The home pictures are alive. `Sky` in `10_home.js` sets `data-sky` (dawn, day, dusk, night) from the clock and `data-wx` (cloud, rain, snow) from the weather on `<html>`; the colours and movement are in `01b_design.html`. Movement is off for people who choose reduced motion.
- The website is `envelora/index.html`, one page with its own styles. It uses the same pictures, and the app screenshots in `envelora/img/`. The screenshots are taken from the app with sample people; retake them after big design changes.
- Not in the build (kept aside): `10h_origami.js` (origami art idea), `09e_laser.js` (Camera Laser Tag, removed).
- The AI assistant is called ENVI (code module is still `Siya` in `10g_siya.js`).
- Still to do when wanted: run `supabase/update-3.sql` in Supabase, Cloudflare relay URL, Twilio OTP, Grievance Officer details.
