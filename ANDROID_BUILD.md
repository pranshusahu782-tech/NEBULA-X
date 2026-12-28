# Android APK build

The Capacitor Android app packages the existing customer portal as its home
screen and includes the owner portal at `/owner/`. The source websites remain
in `customer/` and `owner/`; `npm run build:mobile` copies them into the
generated, ignored `www/` directory before Capacitor syncs them to Android.

The signed release workflow runs after a push to `main` and can also be started
manually from `main`. Open the repository's **Actions** tab and select the
successful **Build Android APK** run. Download the `NEBULA-X-release-apk`
artifact; it contains `app-release.apk`.

## Configure release signing secrets

Before the signed release workflow can build, configure the GitHub Environment
it uses:

1. In repository **Settings > Environments**, create an environment named
   `android-release`.
2. Set its deployment branch policy to allow only the `main` branch. This
   restriction protects the signing secrets even if a workflow is manually
   dispatched from another branch.
3. Add these four **environment secrets** to `android-release`:
   - `KEYSTORE_ENCRYPTED_B64`: base64-encoded encrypted release keystore.
   - `KEYSTORE_ENCRYPTION_PASSWORD`: password used to encrypt that keystore.
   - `KEYSTORE_PASSWORD`: keystore store password.
   - `KEY_PASSWORD`: password for the `nebula` key alias.
4. Remove any repository- or organization-level secrets with these same names
   so signing credentials are supplied only by the protected environment.

The workflow expects the existing encrypted keystore and decrypts it using
AES-256-CBC with PBKDF2 and 200,000 iterations. Do not generate a replacement
keystore; use the encrypted keystore associated with the existing Android
release key.

To build locally, install Node.js 24+, Java 21, and the Android SDK, then run:

```sh
npm ci
npm run android:debug
```
