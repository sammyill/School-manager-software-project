# Mobile Client (`apps/mobile`, Kotlin Multiplatform — Android)

Kotlin Multiplatform mobile project starting with Android (`androidApp`) and a shared KMP module (`shared`) ready for future iOS targets. Consumes the same public HTTP contract as `apps/web` and `apps/admin`.

- **Contract:** [contracts/identity/openapi.yaml](../../contracts/identity/openapi.yaml) (`v0.2.0`)
- **Architecture:** [Architecture overview](../../docs/architecture/overview.md) · [Engineering guidelines](../../docs/architecture/engineering-guidelines.md)

## Structure

- `shared/` — KMP module (`androidTarget` + `jvm`, ready for iOS): `@Serializable` DTOs, Ktor `IdentityApiClient` (`Bearer` opaque session tokens), `TokenStore` interface, symmetrical Italian/English `MobileStrings`, `IdentityStateHolder` (`StateFlow`), and common unit tests.
- `androidApp/` — Jetpack Compose (Material 3) Android app with manual dependency injection (`AppContainer`) and `AndroidKeystoreTokenStore` (AES-256-GCM key held in `AndroidKeyStore`).

## Capabilities

- Sign in and open self-registration (`clientType = "mobile"`) returning a `Bearer` opaque token stored encrypted via Android Keystore.
- Institution switcher showing proper ITS institution names, local display aliases, assigned roles, and effective permissions (plus an informational platform-role banner if a `system_admin` signs in on mobile, without exposing platform administration controls).
- Browse public active ITS institutions, submit membership requests (`student`, `teacher`, `institution_admin`), track statuses, and cancel pending requests.
- Full Italian (`it`) and English (`en`) runtime language toggle and localized API error handling.

## Prerequisites & Commands

- **JDK 17** (set `JAVA_HOME`, e.g. `C:\Users\samue\.jdks\temurin-17.0.20.1`)
- **Android SDK 35** (set `ANDROID_HOME` or `apps/mobile/local.properties`, untracked by Git)
- Default emulator API URL: `http://10.0.2.2:4300/api/v1` (override with `-PAPI_BASE_URL=http://<host>:4300/api/v1`).

Run from `apps/mobile/`:

```powershell
.\gradlew.bat :shared:jvmTest
.\gradlew.bat :androidApp:assembleDebug
```
