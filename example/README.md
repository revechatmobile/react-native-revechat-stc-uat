# react-native-revechat example

Sample app for the `react-native-revechat` package, on React Native 0.86.2 (New Architecture, Hermes).
It asks for account ID, name, email and phone, and passes them to the native ReveChat SDK on Android and iOS.
It uses the package from the parent folder (`"react-native-revechat": "file:.."`).

```sh
npm install
npm start                # Metro
npm run android          # needs JDK 21 and the Android SDK
cd ios && bundle install && bundle exec pod install && cd .. && npm run ios   # needs a Mac
```

- Android: compile/target SDK 36, min SDK 24, Kotlin 2.1.20, NDK 28.2. SDK version override:
  `-PReveChat_sdkVersion=3.4.13_stc` (Jetifier in `gradle.properties` is only needed for 3.4.0).
- iOS: deployment target 15.1, static frameworks (`USE_FRAMEWORKS=dynamic` to compare), ReveChatSDK `3.1.5-stc`
  from the hosted podspec named in `ios/Podfile` (one line; no hooks or ENV flags). Runs on the simulator.
- The "Chat language" dropdown (System, English, Arabic) is passed to the SDK as `language`; the host app itself stays left-to-right.
- The "Chat background" dropdown (System, Light, Dark) and the optional exact colour field are passed as `backgroundTheme` and `backgroundColor`. Light is the default and leaves the chat as it was.
- The "Custom font (Xarrovv)" switch passes `fonts/Xarrovv.otf` to the SDK. The font file is in `android/app/src/main/assets/fonts/` (Android) and in the iOS app target's *Copy Bundle Resources* (iOS), the two steps every app needs; see "Custom font" in `docs/INTEGRATION.md`.
- The form (account ID, name, email, phone, language, background, font) is remembered between launches.
