# GraceCast

GraceCast is a Windows app for running a church service on a projector. The operator works on one screen. The congregation sees a second window: lyrics, scripture, announcements, images, or video.

## What it does

- Build a schedule and send the preview live, or clear the screen to black, a logo, or nothing.
- Edit songs with section markers. A blank line starts a new slide. The word “Title” stays in the editor. On the screen, that line is shown in yellow.
- Look up scripture offline. The King James Version and the American Standard Version are included. Use + on the Scriptures tab to add another Bible from a free download or a local XML or JSON file. Download any Bible version from [Bible List](https://biblelist.netlify.app/), then import the XML file. Pick verses and add them to the schedule.
- Keep images and videos in a media library, with a preview for each file. Click the import square or drag files onto it to add them.
- Style slides with themes. The dark theme is named Night.
- Move between slides with fades, wipes, a circle reveal, and lyric pans.
- Show alerts and a countdown or count-up timer on the live screen.
- Save a schedule as a `.gc` file. Older `.json` schedules still open.
- Hold the pointer on a button for two seconds to see a hint beside it. The hint goes away when the pointer leaves the button.
- Feedback, in the title bar, opens a public issue on this GitHub repository for a bug report or a feature suggestion.

## Run it

```bash
npm install
npm run dev
```

A Windows setup is built with:

```bash
npm run pack
```

That produces `GraceCast Setup 1.3.0.exe`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for new features, changes, and bug fixes in each version.
