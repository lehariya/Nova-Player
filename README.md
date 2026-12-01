# Nova Player — Custom HTML5 Video Player

A front-end video player built with **HTML5, CSS3 and vanilla JavaScript**. It uses the native `<video>` element for decoding, but replaces the browser's default controls with a custom interface.

## 1. Requirements

- A modern version of Chrome, Edge, Firefox or Safari.
- No Node.js, database, API key or installation is required.
- Local video files in a format supported by your browser (MP4/H.264 is a good choice).

## 2. Run the project

### Easiest method
1. Extract `custom-html5-video-player.zip`.
2. Open the extracted `custom-html5-video-player` folder.
3. Double-click `index.html` (or right-click → Open with Chrome/Edge).
4. Click **Add videos** and select one or more video files.
5. Select a playlist item to play it.

### Optional: run with a local server
If your browser restricts some media features on `file://`, open a terminal in this folder and run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## 3. Features implemented

- Custom play/pause, volume slider, mute and playback speed.
- Seek backward/forward 10 seconds using player buttons.
- Theater mode and Fullscreen API.
- Picture-in-Picture API where supported.
- Text-track subtitle toggle for videos containing subtitle tracks.
- Current time, duration, remaining time, buffered progress and resolution.
- Loading spinner and center seek feedback.
- Playlist with automatic next-video countdown and cancel option.
- Playback position saved to `localStorage`, restored on reload, and saved periodically.
- Completion status at a configurable threshold (`completionThreshold` in `app.js`, default 90%).
- One active video element, so two playlist videos cannot play simultaneously.
- Keyboard shortcuts and auto-hiding controls.
- Hover frame preview decoded by a separate muted video element, so preview seeking does not move the main playback head.

## 4. Keyboard shortcuts

| Key | Action |
|---|---|
| Space | Play / pause |
| Left / Right | Seek 5 seconds |
| Shift + Left / Right | Seek 10 seconds |
| Up / Down | Volume up / down |
| M | Mute / unmute |
| [ / ] | Decrease / increase playback speed |
| P | Picture-in-Picture |
| T | Theater mode |
| C | Toggle captions if available |
| F | Fullscreen |
| N | Next video |
| 0–9 | Jump to 0–90% |

## 5. Subtitles

The player can toggle subtitle tracks exposed through `video.textTracks`. To test captions, use a video file that contains an embedded text subtitle track, or add a `<track>` element to the video in `index.html` pointing to a WebVTT (`.vtt`) file. Example:

```html
<track kind="captions" src="captions.vtt" srclang="en" label="English">
```

Browsers cannot reliably attach an arbitrary separate subtitle file selected by the user without additional UI/code; this starter project supports tracks already attached to the video element.

## 6. Important browser limitations

- Picture-in-Picture and Fullscreen require browser support and may require a secure context (`localhost` or HTTPS).
- Browser support for PiP differs, especially on mobile and Safari.
- A browser can only play codecs it supports. If a video does not play, convert it to a supported MP4/H.264 format.
- Resolution shown is the decoded video dimensions. This project does not implement adaptive streaming or a quality selector because local files generally have one encoded quality.
- Resume progress is stored in the same browser and device using `localStorage`; clearing browser data removes it.
- Local file object URLs are temporary. Re-select the files after closing/reloading the page; saved progress is restored when the same file is selected again.
- Autoplay with sound can be blocked by browser autoplay policies. The next video is started after the user has already interacted with the player, but the browser may still block playback.

## 7. Project structure

```text
custom-html5-video-player/
├── index.html
├── styles.css
├── app.js
└── README.md
```

## 8. Main implementation flow

1. User selects video files through the file input.
2. JavaScript creates temporary object URLs with `URL.createObjectURL(file)`.
3. The selected source is assigned to the single HTML5 video element.
4. Custom controls call the video element's methods and properties (`play()`, `pause()`, `currentTime`, `volume`, `playbackRate`).
5. Media events (`loadedmetadata`, `timeupdate`, `progress`, `waiting`, `playing`, `ended`) update the interface.
6. `localStorage` saves watch position and completion state.
7. The playlist loads the next source into the same video element, preventing simultaneous playback.

## 9. Completion threshold

Open `app.js` and change:

```js
completionThreshold: 90
```

For example, use `80` to mark a video completed after 80% watched.

## 10. Suggested future enhancements

- Backend accounts and cloud-synced watch history.
- Server-side media library and persistent video uploads.
- Adaptive streaming (HLS/DASH) with a real quality selector.
- User-selectable external subtitle files.
- Thumbnail sprite generation for smoother hover previews.
- Automated unit and browser tests.
