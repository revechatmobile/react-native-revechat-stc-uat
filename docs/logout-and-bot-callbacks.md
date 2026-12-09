# Logout and bot callbacks

How a host app logs a visitor out, and how it learns about the bot conversation (to log the customer in to the bot).
Covers the Android SDK, the iOS SDK and the React Native wrapper.

- [1. Logout](#1-logout)
- [2. Bot callbacks](#2-bot-callbacks)
- [3. Chat screen events](#3-chat-screen-events-opened-closed-unread-count-chat-state)
- [4. Telling the bot who the customer is](#4-telling-the-bot-who-the-customer-is)
- [5. The bot's language](#5-the-bots-language)
- [6. Notes](#6-notes)

---

## 1. Logout

Call it when the user of your app logs out, so the next person who uses the phone starts a new chat and cannot see the
previous person's messages.

### What it does

| | |
|---|---|
| Closes | the open chat screen, a running call, and the connection to the chat server |
| Deletes | the chat history, the visitor ID, the tab ID and the visitor session ID, the visitor's saved name, email and phone, and the saved session state |
| Keeps | the account ID, the push token and the chat sound setting. Set the widget ID, language, background and font in code as you do before each chat. |

The next time the chat opens, the SDK logs in without a visitor ID and the server answers with a new one, so the visitor
is a new visitor. A new tab ID and visitor session ID are generated as well.

### Android

```java
// when your app's user logs out
ReveChat.logout();

// before the next user opens the chat, set their details again
ReveChat.setVisitorInfo(nextVisitorInfo);
```

```kotlin
ReveChat.logout()
```

- It also clears the visitor details that were saved, so call `setVisitorInfo(...)` again for the next user.
- It also deletes the files the SDK itself left in the app's private storage: copies of files the visitor picked to
  send, captured photos and videos, resized images, the temporary send folder and the files the visitor downloaded
  from the agent (in the app's own media folder). Files saved in the phone's shared
  Downloads or Pictures folders belong to the user and are not deleted.
- In the STC build, `logout()` clears the environment now selected (UAT or production). The other environment's data is
  left alone. `ReveChat.clearDataForAccount(accountId)` clears both.

### iOS

```objc
[ReveChatManager logout];
```

```swift
ReveChatManager.logout()
```

- It stops the chat and deletes the chat history, the visitor, tab and session IDs, and the files the SDK stored for the
  account in use.
- In the STC build it clears the selected environment only. `[ReveChatManager clearDataForAccount:accountId]` clears
  one account in both environments (and works for the account in use too).
- It does nothing when no account has been set yet.

### React Native

```ts
import { logout } from 'react-native-revechat';

await logout();
```

- Android calls `ReveChat.logout()`. iOS calls `+[ReveChatManager logout]`; with an iOS SDK that does not have it, it
  clears the account the app last started a chat on.
- It rejects with `E_UNSUPPORTED` when the native SDK is too old to have a logout.
- Then pass the next user's details to `startChat`.

### Suggested app flow

1. The user taps Log out in your app.
2. Call `logout()` (ReveChat), then clear your own session as usual.
3. A different user logs in and opens the chat: `startChat` / `setVisitorInfo` with their details. The chat starts as a
   new visitor.

---

## 2. Bot callbacks

Three events tell the app about the bot conversation. They are the same on Android, iOS and React Native.

| Event | When | Data |
|---|---|---|
| Bot start | A bot conversation was created or is running | the bot ID and a session ID |
| Webhook | The server asked the app to run a script, which is how the web chat starts the customer login | the script text |
| Finished | The chat ended | none |

### Android

Implement `REVEChatEventListener` and register it. `registerListener` sets your app's main listener (a second call
replaces it, and `unregisterListener()` clears it). To listen from a second place, for example a library, use
`REVEChatEventManager.INSTANCE.addListener(...)` and `removeListener(...)`: every registered listener gets every event
and none replaces another. (`addListener` needs Android SDK 3.4.7 or later.)

```java
public class MainActivity extends AppCompatActivity implements REVEChatEventListener {

    @Override protected void onStart() {
        super.onStart();
        REVEChatEventManager.INSTANCE.registerListener(this);
    }

    @Override protected void onStop() {
        REVEChatEventManager.INSTANCE.unregisterListener();
        super.onStop();
    }

    @Override public void onBotStart(@NonNull String botId, @NonNull String sessionId) {
        // a bot conversation started or is running
    }

    @Override public void onWebHookEvent(String scriptInfo) {
        // scriptInfo looks like: functionName({"chatbot_id":"...","session_id":"..."});
    }

    @Override public void onBotConversationFinished() {
        // the chat ended
    }
}
```

- `onBotStart` is called for each bot packet that reports the conversation as created or running, so it can repeat with
  the same IDs. Handle it more than once.
- `onBotConversationFinished` is called when a chat ends, bot chat or live agent chat. It can be reported more than
  once for one conversation.
- The listener is always called on the main thread, so you can update your UI from it.

### iOS

The SDK posts three `NSNotification`s. They are posted by name, so no header is needed.

| Notification name | `userInfo` |
|---|---|
| `ReveChatBotStartNotification` | `botId`, `sessionId` |
| `ReveChatWebHookNotification` | `script` |
| `ReveChatBotFinishedNotification` | none |

```swift
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatBotStartNotification"),
                                       object: nil, queue: .main) { note in
    let botId = note.userInfo?["botId"] as? String
    let sessionId = note.userInfo?["sessionId"] as? String
}
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatWebHookNotification"),
                                       object: nil, queue: .main) { note in
    let script = note.userInfo?["script"] as? String ?? ""
}
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatBotFinishedNotification"),
                                       object: nil, queue: .main) { _ in
}
```

```objc
[[NSNotificationCenter defaultCenter] addObserverForName:@"ReveChatWebHookNotification" object:nil queue:NSOperationQueue.mainQueue
                                              usingBlock:^(NSNotification *note) {
    NSString *script = note.userInfo[@"script"];
}];
```

- Bot start is posted when the bot reports the conversation as created, and when it reports it as running with new IDs
  (the same IDs are not posted twice in a row).
- The webhook notification is posted for every script, whether or not the script can be read.
- Finished is posted once per conversation. It is armed again when a new bot conversation or a live chat starts.
- Observe with `queue: .main` as above. Some notifications can arrive on a background thread.

### React Native

```ts
import { addChatListener } from 'react-native-revechat';

const stopStart = addChatListener('botStart', ({ botId, sessionId }) => { /* ... */ });
const stopHook = addChatListener('webHook', ({ script }) => { /* ... */ });
const stopEnd = addChatListener('botFinished', () => { /* ... */ });

// later, for example when the screen unmounts
stopStart(); stopHook(); stopEnd();
```

- `addChatListener` returns a function that removes the listener.
- On Android the wrapper attaches its SDK listener as soon as JavaScript uses the module, so events are delivered even
  before the first `startChat`. If your app also registers its own native `REVEChatEventListener`, both receive every
  event with an SDK that has `addListener`; with an older SDK (one listener) the last one registered receives them.
- It needs an SDK build that has the events. An older SDK sends none.

---

## 3. Chat screen events (opened, closed, unread count, chat state)

For a badge on your own chat button and to know when the chat is on screen. The same three events exist on Android,
iOS and React Native.

| Event | When |
|---|---|
| Opened | The chat screen came to the front. The unread count is already 0 |
| Closed | The chat screen left the front: closed, or the app went to the background. A picker or camera shown over the chat does not count |
| Unread count | The number of messages from the agent or bot that arrived while the chat screen was not open changed |

The count is kept on the phone, so it survives the app being closed. Opening the chat resets it, and logout deletes it.
All events are delivered on the main thread.

### Android

```java
REVEChatEventManager.INSTANCE.addWindowListener(new REVEChatWindowListener() {
    @Override public void onChatOpened() { }
    @Override public void onChatClosed() { }
    @Override public void onUnreadCountChanged(int count) { badge.setCount(count); }
});
int unread = ReveChat.getUnreadCount();
```

### iOS

```swift
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatOpenedNotification"), object: nil, queue: .main) { _ in }
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatClosedNotification"), object: nil, queue: .main) { _ in }
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatUnreadCountNotification"), object: nil, queue: .main) { note in
    let count = note.userInfo?["count"] as? Int ?? 0
}
let unread = ReveChatManager.unreadMessageCount()
```

### React Native

```ts
import { addChatListener, getUnreadCount } from 'react-native-revechat';

const stopOpen = addChatListener('chatOpened', () => {});
const stopClose = addChatListener('chatClosed', () => {});
const stopCount = addChatListener('unreadCount', ({ count }) => setBadge(count));
const unread = await getUnreadCount();
```

Needs Android SDK 3.4.8 or later and an iOS SDK with `unreadMessageCount`; an older SDK sends no events and
`getUnreadCount()` resolves 0.

### Chat state: is a chat running?

Use it to show your own "open chat" button only while there is a chat to go back to. A chat is **active** during a
bot, AI agent or live agent conversation, including waiting in the queue or for a transfer to an agent. Opening the
chat screen alone does not make it active.

There are two ways to use it, and an app normally uses both:

- **Ask at any time:** `ReveChat.isChatActive()` on Android, `[[ReveChatManager sharedManager] isChatActive]` on iOS,
  `getChatState()` in React Native. Ask when the app starts and when it comes back to the foreground.
- **Hear about changes:** the chat state event, sent only when the state changes. The chat closed event also carries
  the current state.

What the app sees in each case:

| Case | Ask | Events |
|---|---|---|
| The visitor starts a chat (bot, AI agent or live agent) | active | chat state: active |
| Waiting in the queue or for a transfer to an agent | active | none (already active) |
| The visitor leaves the chat screen while the chat runs | active | chat closed, state active |
| The chat ends (visitor, agent, bot, timeout) | inactive | chat state: inactive |
| The app opens the chat screen after the last chat ended, and no new chat is started | inactive | chat opened, then chat closed with state inactive; no chat state event |
| Logout | inactive | chat state: inactive (when a chat was active) |
| The app was closed and started again | the last known state | chat state when the SDK connects again and the state is different |

After a restart the SDK only knows the last state it saw. A chat that ended while the app was closed is reported when
the chat screen next connects. Events are delivered on the main thread.

#### Android

```java
// 1. Ask: in onResume of the screen with your chat button. The Context lets the SDK read the saved state even
//    before the chat was opened since the app started.
chatButton.setVisibility(ReveChat.isChatActive(this) ? View.VISIBLE : View.GONE);

// 2. Hear about changes (only when the state changes, on the main thread).
REVEChatStateListener stateListener = active -> chatButton.setVisibility(active ? View.VISIBLE : View.GONE);
REVEChatEventManager.INSTANCE.addChatStateListener(stateListener);

// 3. When the chat screen closes, decide from the current state.
REVEChatEventManager.INSTANCE.addWindowListener(new REVEChatWindowListener() {
    @Override public void onChatOpened() { }
    @Override public void onChatClosed() {
        chatButton.setVisibility(ReveChat.isChatActive() ? View.VISIBLE : View.GONE);
    }
    @Override public void onUnreadCountChanged(int count) { }
});

// 4. Logout: the state becomes inactive and stateListener is called with false.
ReveChat.logout();

// When the screen goes away:
REVEChatEventManager.INSTANCE.removeChatStateListener(stateListener);
```

Kotlin:

```kotlin
chatButton.isVisible = ReveChat.isChatActive(this)
val stateListener = REVEChatStateListener { active -> chatButton.isVisible = active }
REVEChatEventManager.addChatStateListener(stateListener)
// ...
REVEChatEventManager.removeChatStateListener(stateListener)
```

#### iOS

```swift
// 1. Ask: when the screen appears and when the app returns to the foreground.
func refreshChatButton() {
    chatButton.isHidden = !ReveChatManager.isChatActive()
}
refreshChatButton()
NotificationCenter.default.addObserver(forName: UIApplication.willEnterForegroundNotification,
                                       object: nil, queue: .main) { _ in refreshChatButton() }

// 2. Hear about changes (only when the state changes, on the main thread).
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatStateNotification"),
                                       object: nil, queue: .main) { note in
    let active = note.userInfo?["active"] as? Bool ?? false
    chatButton.isHidden = !active
}

// 3. When the chat screen closes, decide from the current state.
NotificationCenter.default.addObserver(forName: Notification.Name("ReveChatClosedNotification"),
                                       object: nil, queue: .main) { _ in refreshChatButton() }

// 4. Logout: the state becomes inactive and ReveChatStateNotification is posted with active = false.
ReveChatManager.sharedManager().logout()
```

Objective-C:

```objc
self.chatButton.hidden = ![ReveChatManager isChatActive];
[[NSNotificationCenter defaultCenter] addObserverForName:@"ReveChatStateNotification" object:nil
                                                   queue:NSOperationQueue.mainQueue
                                              usingBlock:^(NSNotification *note) {
    self.chatButton.hidden = ![note.userInfo[@"active"] boolValue];
}];
```

#### React Native

A hook that keeps the state up to date, and a screen that uses it:

```tsx
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { addChatListener, getChatState, logout, startChat, type ChatState } from 'react-native-revechat';

export function useChatState(): ChatState {
  const [state, setState] = useState<ChatState>('inactive');
  useEffect(() => {
    // 1. Ask when the app starts and whenever it comes back to the foreground.
    const refresh = () => getChatState().then(setState).catch(() => {});
    refresh();
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        refresh();
      }
    });
    // 2. Hear about changes (only when the state changes).
    const stopState = addChatListener('chatState', ({ state }) => setState(state));
    // 3. The state at the moment the chat screen closes.
    const stopClose = addChatListener('chatClosed', ({ state }) => {
      if (state) {
        setState(state);
      }
    });
    return () => {
      appState.remove();
      stopState();
      stopClose();
    };
  }, []);
  return state;
}

function HomeScreen() {
  const chatState = useChatState();
  return (
    <View style={{ flex: 1 }}>
      {/* ...your screen... */}
      {chatState === 'active' && <ChatButton onPress={() => startChat({ accountId: ACCOUNT_ID })} />}
    </View>
  );
}

// 4. Logout: the state becomes 'inactive' and the 'chatState' listener gets { state: 'inactive' }.
await logout();
```

Each case on its own:

```ts
// Ask once, for example before showing the home screen.
const state = await getChatState();                       // 'active' | 'inactive'

// Changes only.
const stop = addChatListener('chatState', ({ state }) => console.log('chat is', state));
stop();                                                    // stop listening

// When the chat screen closes: why, and whether a chat still runs.
addChatListener('chatClosed', ({ reason, state }) => {
  // reason: 'dismissed' (closed) or 'background' (the app went to the background)
  // state:  'active' (show your chat button) or 'inactive' (hide it)
});
```

Needs an SDK build with chat state; older builds send no chat state event, give no state in chat closed, and report
inactive when asked.

---

## 4. Telling the bot who the customer is

The SDK does not carry your login token. The web chat works like this, and the app follows the same steps:

1. Start the chat for the right bot with the widget ID: `ReveChat.setWidgetId(...)` on Android, the `widgetId`
   property on `ReveChatManager` on iOS, and the `widgetId` option of `startChat` in React Native.
2. The bot conversation starts. The app gets the bot start event with the bot ID and session ID.
3. The server sends the script. The app gets the webhook event with text like
   `functionName({"chatbot_id":"...","session_id":"..."});`.
4. Your app reads `chatbot_id` and `session_id` from the script and calls **your own login webhook** on your server,
   with the customer's login token and those two IDs. Your server tells ReveChat that this session belongs to that
   verified customer.
5. The bot continues knowing who the customer is.

Reading the IDs on Android:

```java
@Override public void onWebHookEvent(String scriptInfo) {
    try {
        int open = scriptInfo.indexOf('(');
        int close = scriptInfo.lastIndexOf(')');
        JSONObject args = new JSONObject(scriptInfo.substring(open + 1, close));
        String chatbotId = args.getString("chatbot_id");
        String sessionId = args.getString("session_id");
        // call your login webhook with the customer's token, chatbotId and sessionId
    } catch (Exception e) {
        // not a login script
    }
}
```

The customer's token never goes through the ReveChat SDK. The name and phone number passed in `setVisitorInfo` are
plain details, not proof of identity.

### STC: the SDK calls the bot's login webhook

In the STC build the SDK calls the bot's login webhook on the chat server itself. The chatbot keeps, for each bot
session, whether the customer is logged in, so the app reports its own login and logout and the SDK updates the bot.
Give the SDK the token from the chatbot's webhook configuration on the dashboard once:

| | Token | Customer logs in | Customer logs out |
|---|---|---|---|
| Android | `ReveChat.setBotWebhookToken(token)` | `ReveChat.onAppLogin(name, phone, subscriberNumber)` | `ReveChat.onAppLogout()` |
| iOS | `ReveChatManager.sharedManager.botWebhookToken` | `[ReveChatManager.sharedManager onAppLoginWithName:phone:subscriberNumber:]` | `[ReveChatManager.sharedManager onAppLogout]` |
| React Native | `startChat({ ..., botWebhookToken })` | `setLoggedIn(true, { name, phone, subscriberNumber })` | `setLoggedIn(false)` |

Call the login method again when the app starts with a customer already logged in; the SDK keeps the state in memory
only. The SDK calls the webhook:

- right away when the customer logs in or out while a bot conversation is open;
- whenever the bot asks with `loginToChatbot({"chatbot_id":"...","session_id":"..."})` (step 3). This is how a login
  made while no conversation was open (for example before the first chat) reaches the bot: the bot asks once its
  session exists. The SDK makes no call of its own when a bot conversation starts or resumes: every call the server
  accepts makes the bot send its welcome again, so a login change made while the app was closed reaches the bot in its
  next conversation;
- not when the server already has the same state for that conversation, and not for a logged-out customer whose
  session has had no call (the server treats it as logged out).

It posts to `https://<server>/chat-websocket/api/webhook/v1/chatbot/<botId>/login` (`<server>` follows the selected
environment) with `Authorization: Bearer <token>`, and the IDs of the bot start event:

```json
{
  "sessionId": "<bot start sessionId>",
  "botId": "<bot start botId>",
  "data": { "isLoggedIn": true, "name": "...", "phone": "...", "subscriberNumber": "..." }
}
```

A logout is sent with an empty `name` and `phone` and no `subscriberNumber`. `name` and `phone` not given at login come
from the visitor info. What the server last accepted is saved per account, so an app restart does not send it again.
Nothing is called without a token. The webhook event still reaches the app. Logout (`logout()`) forgets the login
without a call, as the next chat is a new visitor; it keeps the token and the app id. On Android, call
`ReveChat.logout(context)` so that the chat data is also cleared before the chat was opened since the app started.

#### Extra fields

The app can add its own fields to `data`, next to the four above, for example the customer's `authCode`. They are optional:
without them the webhook is the same as before.

| | Set the extra fields |
|---|---|
| Android | `ReveChat.setBotWebhookExtraData(map)` (a `Map<String, String>`) |
| iOS | `ReveChatManager.sharedManager.botWebhookExtraData = @{ ... }` (an `NSDictionary<NSString *, NSString *>`) |
| React Native | `setLoggedIn(true, { ..., extraData })`, `startChat({ ..., botWebhookExtraData })` or `setBotWebhookExtraData(...)` |

```java
Map<String, String> extra = new HashMap<>();
extra.put("authCode", authCode);
ReveChat.setBotWebhookExtraData(extra);
ReveChat.onAppLogin(name, phone, subscriberNumber);
```

```objc
[ReveChatManager sharedManager].botWebhookExtraData = @{ @"authCode" : authCode };
[[ReveChatManager sharedManager] onAppLoginWithName:name phone:phone subscriberNumber:subscriberNumber];
```

```ts
await setLoggedIn(true, { name, phone, subscriberNumber, extraData: { authCode } });
```

```json
"data": { "isLoggedIn": true, "name": "...", "phone": "...", "subscriberNumber": "...", "authCode": "..." }
```

- They are sent only while the customer is logged in, with the next call the SDK makes (it does not make a call of its
  own when they are set). Set them before or together with the login.
- Keys named `isLoggedIn`, `name`, `phone` or `subscriberNumber`, empty keys and values that are not text are left
  out: the standard fields are never replaced.
- Logging out (`onAppLogout`, `setLoggedIn(false)`) and `logout()` clear them. Passing `null` (an empty object in
  React Native) clears them too.
- The SDK writes only the field names to its log, never their values.
- They are kept in memory only: set them again when the app starts with a customer already logged in.

---

## 5. The bot's language

The bot answers in the language of the chat, as on the website: the web chat tells the bot the page's language, and the
SDK does the same. When the chat connects, the SDK sends the visitor attribute `language` to the chat server, `"ar"`
when the chat screens are in Arabic and `"en"` otherwise. The bot then sends its welcome and its menus in that language.

Set the chat language as before; nothing else is needed:

| | Chat language |
|---|---|
| Android | `ReveChat.setLanguage("ar")` |
| iOS | `ReveChatManager.sharedManager.language = @"ar"` |
| React Native | `startChat({ ..., language: 'ar' })` |

- Without a language the chat follows the device language: an Arabic device gets `"ar"`, any other `"en"`.
- The language is sent on every connection, before the bot starts, so a new bot conversation starts in that language.
- Changing the language while the chat is connected sends the new one at once. A bot conversation already open may
  keep its current language until its next message or the next conversation, as on the website.

---

## 6. Notes

- **Event order** is: bot start, then the webhook script, and later finished.
- On iOS, observe with `queue: .main` as shown above. On Android the listener is already called on the main thread.
