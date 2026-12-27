# ModelKöprü Studio

ModelKöprü is a multi-provider AI routing studio with an approval-controlled coding agent and a Capacitor Android shell.

## Repository status

The repository scaffold and Android debug-build workflow are committed. The full v1.3.0 application source package has **not yet been transferred**; do not treat this repository as a runnable build until the application files are present.

## Android debug APK

After the full source is committed, the GitHub Actions workflow at `.github/workflows/android-apk.yml` can run syntax checks and tests, build a debug APK, and upload it as the `modelkopru-debug-apk` artifact. Open **Actions → Build ModelKopru Android APK → Run workflow** to start a build.

## Validation

A successful CI build is not the same as device-installation verification. Install and launch the APK on a real Android device before treating the release as validated.
