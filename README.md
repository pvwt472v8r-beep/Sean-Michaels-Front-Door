# Sean-Michaels-Front-Door
Landing Page for Sean Michael (Real Estate Broker)

## Homepage video

The hero uses the silent, web-optimized `video/Home1-web.mp4` (720p, approximately 3 MB), derived from the supplied `video/Home1.mp4`. The existing photo remains the fallback when JavaScript is unavailable or playback fails. The video loads only when the hero is visible and motion and data-saving preferences allow it; visitors can pause or explicitly play it. It pauses outside the viewport or in a hidden tab.

Check the crop, text contrast, and loading on real mobile devices when replacing the video. To regenerate the web version with FFmpeg: `ffmpeg -i video/Home1.mp4 -an -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart video/Home1-web.mp4`.

Run `node --test tests/*.test.cjs` for the homepage video checks.

## Contact form

The inquiry form posts to FormSubmit for delivery to Sean-Michael's email and requires the visitor's name, email, phone number, and message. It uses native browser validation, FormSubmit's CAPTCHA and confirmation page, and a honeypot for spam prevention. FormSubmit is configured to send a thank-you autoresponse to the visitor's required email address. FormSubmit's autoresponse requires CAPTCHA to remain enabled and does not work with AJAX submissions. Visitors should not send sensitive personal information through the form.

After deployment, submit a test inquiry from the live site. Sean-Michael must open the activation email from FormSubmit and confirm the address before delivery is enabled; check the spam folder if it does not arrive. Then submit another test using an address the tester can access, and confirm Sean receives the inquiry, reply-to works, and the tester receives the autoresponse (checking spam if needed). Changing the recipient address requires reactivation. Do not claim the form or autoresponse is working until this test succeeds.
