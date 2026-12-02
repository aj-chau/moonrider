# Body tracking for Moon Rider

Open the game and click **Body tracking**, or open `?body=1&debugvr=true` directly (the older `?apollo=1` link also works). Start the camera in the panel. Stand comfortably, facing forward, with both shoulders, elbows and wrists visible. Click **Recenter** to use your current stance as the middle of the track. Use the mouse for **Begin**, song selection and **Play**. Classic mode starts selected. Hide the preview for more play space; tracking continues. **Off** reloads the normal game and releases the camera.

The preview offers **Cartoon**, **Camera**, and **Camera + cartoon**. They use identical mirrored camera coordinates, so the avatar does not jump when switching styles. The Full pose model runs locally on the GPU, with CPU fallback. Browser camera inference follows new video frames; the preview uses the same sampled frame. Missing body data clears game hands immediately; stale frames clear the preview and hands after a short timeout. Camera mode shows body landmarks without facial markers. These are display/input improvements; Moon Rider retains its game-specific collision mapping and scoring. Dance sequence scoring is not used here.

Wrists position the two Classic sabers. Forearm direction estimates blade angle. Shoulder movement controls lateral lean and ducking. The game uses a fixed hand depth and its existing blade collision and score system. Wrist roll and full 3D controller orientation are unavailable from this input. A missing wrist stops registering hits until tracking stabilizes. Use the standard game URL without the Apollo query for normal controls.

## Run on another Windows PC

With Node.js, Python and pip installed, run `./apollo/setup.ps1` from PowerShell in the repository. This downloads the pinned upstream game bundle, A-Frame, MediaPipe runtime, model and native webcam helper. Then run these commands in **two terminals** from the repository root.

```powershell
node apollo/tracker/server.mjs
```

```powershell
node apollo/serve.mjs
```

The game listens on localhost port 8423. The embedded tracker listens on 127.0.0.1 port 8422. Camera frames stay in the local tracker. The plugin checks the sending frame and origin before accepting landmarks. On Windows the native fallback selects the Dell Monitor RGB Webcam by name. Song downloads use Moon Rider's upstream services.
