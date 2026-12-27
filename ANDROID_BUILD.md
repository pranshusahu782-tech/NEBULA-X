# Android APK build

The Capacitor Android app packages the existing customer portal as its home
screen and includes the owner portal at `/owner/`. The source websites remain
in `customer/` and `owner/`; `npm run build:mobile` copies them into the
generated, ignored `www/` directory before Capacitor syncs them to Android.

After a push to `main`, open the repository's **Actions** tab and select the
successful **Build Android APK** run. Download the
`NEBULA-X-debug-apk` artifact; it contains `app-debug.apk`. The workflow can
also be started manually with **Run workflow**.

To build locally, install Node.js 24+, Java 21, and the Android SDK, then run:

```sh
npm ci
npm run android:debug
```
