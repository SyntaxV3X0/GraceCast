# Changelog

All notable changes to GraceCast are listed here.

## 1.3.0 - 2026-12-28

### New features

- Import scripture includes a link to [Bible List](https://biblelist.netlify.app/). Download any Bible version there, then import the XML file.
- While the logo is on screen, selecting a schedule item shows a Live button next to Clear. Live fades that item onto the output at the slowest speed.
- Double-click a schedule item to send it to the output.
- Right-click a song in the schedule to update it or change its background.
- Right-click a preview slide to delete it, or press Delete to remove the selected preview slide.
- New opens the song editor on the new song. The lyrics start with Title and Verse 1.

### Changes

- Version is now 1.3.0.
- The Windows setup is `GraceCast Setup 1.3.0.exe`.
- Animations keeps None, Fade, Dissolve, Slide, Slide up, Slide down, and Zoom. Pan up, Pan down, Push, Horizontal wipe, Vertical wipe, and Circle reveal are removed. A saved choice of a removed style falls back to Fade.
- The live-column adjuster now runs from the workspace down to the bottom of the window. The live preview stays centered, and the volume slider stays visible.
- Question-mark hints and the Hide hints button are gone. Hold the pointer on a button for two seconds to see its hint, then move away to hide it.
- The Media tab uses a square import target. Click it to open File Explorer, or drag files onto it to import them.
- Light mode uses softer gray surfaces instead of pure white.
- Output opens the projector window. Click Output again to close it.
- Switching between Go Live, Logo, Black, and Clear uses the slowest fade.
- Preview slides are a labeled grid. The separate Preview output is gone; the live preview is the one on-screen view.
- Theme background media choices show a preview of each image or video.
- Slide and song background choices show a preview of each image or video.
- Scripture verses have no checkboxes. Click a verse to select it. Ctrl+click to select more. Double-click a verse to add it to the schedule.
- Enter in the song editor keeps the cursor in place. A blank line starts a new slide, and a section name plus Enter starts that section.
- Preview slides and their text resize with the Preview tab.
- The live slide list shows a song part name once, then only the lyrics until the next part.
- In dark mode, every screen in the projector display list stays readable.
- Preview chorus slides use the same red as Chorus in the song editor.
- Scripture titles show the verse. The Bible version stays under the passage, and Themes → Scriptures sets the title size, font, and color for that verse title and version.

### Bugs fixed

- Leaving the logo for a schedule item now fades in the whole slide, background and text together.
- Switching to another schedule item keeps the output full screen and fades to the new item at the slowest speed.
- Videos load in byte ranges and play continuously. The operator and output screens refresh at the display rate.
- Output fills an ultra-wide screen. Backgrounds and the logo cover the side areas that used to stay black.
- Double-clicking a Bible verse on the schedule no longer opens an edit field. Scripture text stays as added.

## 1.2.0 - 2026-12-22

### New features

- Right-click a slide in the Preview tab to edit that slide's text or change its background.
- The song and presentation editors show an **Update** button after any change. Update saves the item and refreshes it in the schedule, without adding it again.
- Drag a media file onto a preview slide. A message asks whether to use that file as the background for that slide.
- Feedback, next to Hide hints and Show hints, opens a form to report a bug or suggest a feature. Send opens a public issue on the GraceCast GitHub repository, where the community can discuss it.

### Changes

- Themes has only two choices: Songs and Scriptures.
- Hide hints and Show hints are in the top title bar.
- The operator window uses a quieter control style: neutral surfaces, compact buttons, and tighter corners. The schedule, preview, live, and library layout stays the same, and the projector slides are unchanged.
- The schedule header no longer has a service dropdown.
- The schedule name is a visible text box, including when it is empty. The placeholder is `Schedule name`.
- Version is now 1.2.0.
- The Windows setup is `GraceCast Setup 1.2.0.exe`.

### Bugs fixed

- Duplicate themes could not be deleted. Extra theme copies are removed, and only the Songs and Scriptures themes remain.

## 1.1.0 - 2026-12-20

### New features

- Scriptures tab has a **+** button to add another Bible.
- Import a Bible from a free online list, including public-domain and freely licensed versions.
- Import a local Bible file in XML (Zefania, OSIS, EasyWorship XML, OpenSong) or JSON (GraceCast, FreeShow).
- Imported Bibles stay on this computer, can be selected for lookup, and can be removed.

### Changes

- Version is now 1.1.0.
- Scripture version buttons share the same width, including imported Bibles.
- The Windows setup is `GraceCast Setup 1.1.0.exe`.

### Bugs fixed

- The title-bar logo showed as a broken image in the packaged desktop app.
- Closing the operator window left the live output window running in the background. Closing GraceCast now also closes the live window and quits the app.
- Imported Bible files that start at a later chapter, such as John 3, now keep the correct chapter and verse numbers.

## 1.0.0 - 2026-12-18

### New features

- First GraceCast release for Windows.
- Operator screen and separate live output window for lyrics, scripture, announcements, images, and video.
- Offline King James Version and American Standard Version lookup.
- Songs, media library, themes, slide animations, alerts, timers, and `.gc` schedule files.
