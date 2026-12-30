## 0.1.11

* **Fixed (Android):** with `org.gradle.configureondemand=true` the build failed with *Cannot mutate content repository
  descriptor 'Google' after repository has been used*. The wrapper no longer uses `exclusiveContent`. It adds the
  package's `android/maven` folder first in each project's repositories, with a filter so the folder only answers for
  the ReveChat SDK, WebRTC, ccp and Android-Wave-Recorder. Gradle still finds them there before it asks any other
  repository, also when an old ReveChat repository is still declared in your app.
* With `configureondemand`, keep declaring the folder in your own `android/build.gradle`; see
  [Maven repository](README.md#maven-repository).
* The SDKs and bundled libraries are unchanged: Android `3.4.15_stc`, iOS `3.1.9-stc`. No code changes are needed.

## 0.1.10

* **Android builds no longer need the `jfrog-artifact.revechat.com` Maven server, JitPack or any other ReveChat server.**
  The package now carries the Android SDK `3.4.15_stc` and the libraries it needs that are not on Google or Maven
  Central: `com.revesoft.webrtc:libwebrtc:1.0.2`, `com.revesoft.ccp:ccp:2.6.2` and
  `com.github.squti:Android-Wave-Recorder:2.0.1` (in `android/maven`, about 55 MB).
* Gradle looks up these libraries only in the package's folder, so a ReveChat server outage, or a ReveChat repository
  still declared in your app, can no longer break your build or the lookup of unrelated libraries such as
  `androidx.annotation`.
* Android: remove the `jfrog-artifact.revechat.com` repository from `android/build.gradle`. See
  [Upgrading from 0.1.9](README.md#upgrading-from-019).
* The SDKs are unchanged: Android `3.4.15_stc`, iOS `3.1.9-stc`. No code changes are needed.

## 0.1.9

* iOS SDK `3.1.9-stc`. The Android SDK stays at `3.4.15_stc`.
* iOS: change the `ReveChatSDK` line in `ios/Podfile` to
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.9-stc/ReveChatSDK.podspec.json'`.
* **Fixed (iOS):** with `3.1.8-stc` the chat did not connect and showed *Something went wrong* after about 25 seconds.
  The chat now connects when it opens.
* **Fixed (iOS):** the Back button closes the chat after a failed connection.
* **Fixed (iOS):** when the server does not answer, the message and the Back button appear after about 25 seconds instead
  of an endless loading screen.
* No code changes are needed.

## 0.1.8

* Android SDK `3.4.15_stc` and iOS SDK `3.1.8-stc`.
* iOS: change the `ReveChatSDK` line in `ios/Podfile` to
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.8-stc/ReveChatSDK.podspec.json'`.
* **Breaking:** `setEnvironment` and the `ReveChatEnvironment` type are removed. The SDK connects to STC production only
  and no longer contains the UAT address. Remove the calls from your app.
* Logging is off. On Android the app can turn it on with `setLogEnabled(true)`; tokens, passwords and the subscriber
  number are masked.
  The Android SDK no longer writes a log file or offers *Share Log File*.
* The SDKs no longer contain TURN logins, test or development addresses, test identities or unused files.
* The SDKs no longer contact Google to check the internet connection; the phone's own network status is used.
* Android: other apps can no longer start the chat screen or the SDK's services, and the SDK's chat data is excluded
  from backups.
* iOS: the SDK no longer allows insecure (HTTP) connections in its own settings.

## 0.1.7

* Android SDK `3.4.14_stc` and iOS SDK `3.1.6-stc`.
* iOS: change the `ReveChatSDK` line in `ios/Podfile` to
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.6-stc/ReveChatSDK.podspec.json'`.
* Attachments go to STC's secured file service, sent with the customer's chat login. Only file types the chat server
  accepts can be attached: images (JPG, PNG, GIF, WebP; HEIC photos are sent as JPG), PDF, Word, Excel and PowerPoint
  files, ZIP, text and CSV, audio and video. Other files are refused with a message, and a file whose content does
  not match its type is not sent. No code changes are needed.

## 0.1.6

* Android SDK `3.4.13_stc` and iOS SDK `3.1.5-stc`.
* iOS: change the `ReveChatSDK` line in `ios/Podfile` to
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.5-stc/ReveChatSDK.podspec.json'`.
* The chatbot answers in the chat's language (Arabic or English), as on the website. It uses the `language` you
  already pass to `startChat`; no code changes are needed.
* Extra fields for the chatbot login webhook (optional), for example the customer's `authCode`:
  `setLoggedIn(true, { ..., extraData: { authCode } })`, `botWebhookExtraData` in `startChat`, or
  `setBotWebhookExtraData()`. They are sent inside `data` while the customer is logged in; logging out clears them.

## 0.1.5

* Android SDK `3.4.12_stc` and iOS SDK `3.1.4-stc`.
* iOS: change the `ReveChatSDK` line in `ios/Podfile` to
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.4-stc/ReveChatSDK.podspec.json'`.
* Fixed: the chatbot's welcome message could appear twice in the app's chat. It now appears once (Android and iOS).
* `missedCloseMessage` option for `startChat` (off by default): a **Chat closed** line when the chat ended while the
  app was offline, in the background or closed.
* `closeChatOnAppLink` option for `startChat` (Android, off by default): a link in the chat that opens your own app
  closes the chat screen, so the screen your app opens for the link is shown instead of staying under the chat.

## 0.1.4

* Android SDK `3.4.11_stc` and iOS SDK `3.1.3-stc`.
* iOS: change the `ReveChatSDK` line in `ios/Podfile` to
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.3-stc/ReveChatSDK.podspec.json'`.
* Chatbot login (`setLoggedIn`): the SDK no longer calls the login webhook when a bot conversation starts or resumes.
  The chatbot sends its welcome again for every login call it accepts, so with 0.1.3 a customer who logged in before
  the chat could see the welcome twice. A login made before the chat now reaches the bot when the bot asks for it
  (`loginToChatbot`) at the start of the conversation. A login or logout while a bot conversation is open is still
  sent right away; a login change made while the app was closed reaches the bot in its next conversation.
* The same login state is not sent twice, also while a call is still under way.
* iOS: fixes a crash in the bot chat when the bot starts typing right after the chat list reloads.
* Android and iOS: an error in a login webhook call (address, token or response) no longer crashes the app.

## 0.1.3

* Android SDK `3.4.10_stc` and iOS SDK `3.1.2-stc`.
* iOS: change the `ReveChatSDK` line in `ios/Podfile` to
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.2-stc/ReveChatSDK.podspec.json'`.
* `setLoggedIn(loggedIn, { name, phone, subscriberNumber })`: your app tells the SDK when the customer logs in or out,
  and the SDK updates the chatbot through its login webhook: right away while a bot conversation is open, otherwise
  about 2 seconds after the next one starts. The same state is not sent twice for the same bot conversation.
* `botWebhookToken` option for `startChat`: the token of the chatbot's login webhook. `isLoggedIn` is still accepted.
* `getChatState()` and the `chatState` event: `'active'` while a bot, AI agent or live agent chat runs (also while
  waiting for an agent), `'inactive'` otherwise, to show your own chat button only during a chat. `chatClosed` also
  gives `state`.
* `appBundleId` option for `startChat`: the app id the chat server sees as `app_bundle_name`.
* `botWebhookToken`, `appBundleId`, `subscriberNumber` and `isLoggedIn` are kept when a `startChat` call leaves them
  out; `logout()` keeps the token and the app id. Pass `''` to clear them.
* Android: `logout()` and `clearAccountData()` also work when the chat screen has not been opened since the app started.
* iOS: the chat screen closes when the app reloads its JavaScript (for example to switch language); before, it stayed
  on top of the reloaded app.

## 0.1.2

* Android SDK `3.4.9_stc` and iOS SDK `3.1.1-stc`.
* iOS: add one line to your app target in `ios/Podfile`:
  `pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.1-stc/ReveChatSDK.podspec.json'`
* New chat header design.
* `subscriberNumber` option for `startChat`: the customer's subscriber number, sent with the chat login as
  `subscriber_number` only when given.
* `hideHeaderMenu` and `closeWindowOnChatClose` options for `startChat`, both on by default: the header has a close (X)
  button instead of the menu button, and the chat screen closes when the user closes the chat (unless there is a
  post-chat form or rating).
* `headerCloseButton` option for `startChat`: a close (X) button next to the menu button.
* `chatClosed` now has a `reason`: `'dismissed'` or `'background'`.
* Android: an open chat is no longer lost when an app with a `singleTask` main screen is reopened from its icon, and a
  language or background change applies to the chat.

## 0.1.1

* Example app and docs use Android SDK `3.4.8_stc` (STC build with the UAT / production switch, from the ReveChat Maven repository). Android SDK 3.4.8 adds several event listeners, main-thread events, file cleanup on logout, no storage permissions, and a clean connection when the server is switched.

* `logout()`: clears the local chat data and the visitor id so the next chat starts as a new visitor.
* `addChatListener('botStart' | 'webHook' | 'botFinished', listener)`: bot conversation callbacks, as the native SDKs' event listeners.
* `widgetId` option for `startChat`.
* `addChatListener('chatOpened' | 'chatClosed' | 'unreadCount', listener)` and `getUnreadCount()`: the chat screen events and the unread message count, on Android and iOS.
* `setEnvironment('production' | 'uat')` for the STC SDK builds.
* iOS: `addChatListener('notificationTap', listener)`: a tap on a notification, passed on by the app's notification
  delegate (post `ReveChatNotificationTapped` with the `UNNotificationResponse`), including the tap that launched the
  app. README and integration guide show the `AppDelegate` code that also shows ReveChat banners while the app is open.
  A tap is kept until a `notificationTap` listener takes it, even when other chat listeners were added first.
* iOS SDK: the `3.1.0-stc-uat` zip was replaced on 26 Nov 2026 under the same version with the STC build that has the
  production / UAT switch (production by default), logout, bot events and the notification fixes. Apps that installed
  it before must run `pod cache clean ReveChatSDK --all`, delete `ios/Pods/ReveChatSDK` and `pod install` again.

## 0.1.0

* First release. `startChat`, `setDeviceToken`, `handlePushMessage`, `setLogEnabled`, `setServiceNotification`.
* Android: tested with React Native 0.88.1 and ReveChat SDK 3.4.5 on a physical device (debug and release builds).
* iOS: depends on the `ReveChatSDK` pod, default `3.1.0-stc-uat` (STC UAT build; XCFramework, simulator supported, no
  Podfile hooks needed). Tested with React Native 0.86.2 on the iOS simulator, static frameworks.
