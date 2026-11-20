Put an MP4 publicity video in this directory, for example `hospital.mp4`.

Add `NEXT_PUBLIC_MEDIA_VIDEO_URL=/media/hospital.mp4` to your `.env.local`,
then restart the Next.js dev server or rebuild the production image.

The dashboard automatically displays a rotating healthcare welcome screen if
the video is absent or cannot be played.
