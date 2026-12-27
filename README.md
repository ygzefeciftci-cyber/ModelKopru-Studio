# ModelKöprü Studio

ModelKöprü is a multi-provider AI routing studio with an approval-controlled coding agent and a Capacitor Android shell.

## Source

This repository is being populated from the v1.3.0 source package. The application root is `modelkopru-app/`.

## Android debug APK

The GitHub Actions workflow at `.github/workflows/android-apk.yml` runs syntax checks and tests, builds a debug APK, and uploads it as the `modelkopru-debug-apk` artifact. Open **Actions → Build ModelKopru Android APK → Run workflow** to start a build.

## Important

A successful CI build is not the same as device-installation verification. Install and launch the APK on a real Android device before treating the release as validated.
