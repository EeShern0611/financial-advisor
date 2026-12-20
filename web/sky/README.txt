Your own sky background (optional)
==================================

By default the page draws its own animated sky and does not look in this folder.
To use your own file instead:
  1. Drop ONE or TWO files into this folder (web/sky/), named as below.
  2. In web/index.html, change   <div class="sky-bg" aria-hidden="true">
                         to     <div class="sky-bg" aria-hidden="true" data-sky-media>
     (this switch keeps the browser console clean when no file is here).
Nothing else needs changing. If the file is missing or broken, the built-in sky is used.

Video (moving clouds)
  File name:  sky.mp4   (H.264)   or   sky.webm
  Size:       1920 x 1080 or wider
  Length:     20 to 60 seconds, a seamless loop (the last frame flows into the first)
  File size:  under 8 MB
  No sound needed (it always plays muted).

Photo (still clouds; the page pans and zooms it very slowly)
  File name:  sky.jpg   or   sky.webp
  Size:       about 2400 px wide
  File size:  under 500 KB
  If you add a video too, the photo is shown while the video loads.

Licence
  Use only your own photos/videos or files that are free to use (for example CC0 / public domain).
  Do not use images or clips copied from other websites without permission.

What happens automatically
  - The 10-minute sunrise / day / sunset / night cycle is still applied on top of your file
    as a colour tint, so a daytime blue-sky clip works best.
  - The video pauses when the tab is hidden, and stays still for people who turn on
    "reduce motion" in their system settings.
  - To remove it, delete the file.
