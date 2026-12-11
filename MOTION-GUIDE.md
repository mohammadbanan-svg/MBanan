# MBanan Motion Studio — publishing workflow

Public site: https://mohammadbanan-svg.github.io/MBanan/

This repository is public. Do not upload personal files, credentials, private download links, licensed media without permission, or unpublished client/project models.

## Banan AI Dot
Use a GitHub connection authorized by the repository owner for mohammadbanan-svg/MBanan. Verify read access to motion-catalog.json first. Prefer a feature branch and pull request; owner reviews before public publishing. Do not embed credentials in site code.

## Adding an approved clip
Use a direct HTTPS video URL that supports playback in a browser, or an approved MP4 file under media/. For larger videos use suitable external hosting. A file-download landing page is not necessarily a direct MP4 URL.

Add an object to the videos array in motion-catalog.json:
```json
{
  "title": "نام موشن",
  "subtitle": "MBANAN MOTION",
  "url": "./media/approved-clip.mp4",
  "approved": true
}
```

The filename above is an example only, not an existing file. Only entries with approved:true and valid URLs appear. Verify ownership, music licensing, privacy, and public-release approval before setting approved:true. Test muted playback, sound controls, Android/iOS playback, and fallback link. Update service-worker cache version if required. Original built-in animations are schematic teaching illustrations, not engineering simulation.

