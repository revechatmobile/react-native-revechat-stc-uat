import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  AppState,
  I18nManager,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  addChatListener,
  getChatState,
  logout,
  setEnvironment,
  setLoggedIn as reportAppLogin,
  startChat,
  type ChatState,
} from 'react-native-revechat';

const ORANGE = '#EF6C00';
const STORAGE_KEY = 'revechat_example_form';

// The host app stays left-to-right; this only chooses the language of the chat screens.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

type BackgroundChoice = 'light' | 'dark' | 'system';
const BACKGROUNDS: { value: BackgroundChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type LanguageChoice = 'system' | 'en' | 'ar';
const LANGUAGES: { value: LanguageChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'Arabic' },
];


export default function App() {
  return (
    <SafeAreaProvider>
      <Home />
    </SafeAreaProvider>
  );
}

function Home() {
  const insets = useSafeAreaInsets();
  const [accountId, setAccountId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subscriberNumber, setSubscriberNumber] = useState('');
  // Bot login webhook: the token from the chatbot's webhook configuration, and whether the customer is logged in.
  const [webhookToken, setWebhookToken] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  // Optional app id sent as app_bundle_name; empty sends the app's own package name / bundle identifier.
  const [appBundleId, setAppBundleId] = useState('');
  const [busy, setBusy] = useState(false);
  const [customFont, setCustomFont] = useState(false);
  const [language, setLanguage] = useState<LanguageChoice>('system');
  const [languageOpen, setLanguageOpen] = useState(false);
  const [background, setBackground] = useState<BackgroundChoice>('light');
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState('');
  const [restored, setRestored] = useState(false);
  // The last bot events the SDK reported (bot start, webhook script, chat finished), newest first.
  const [events, setEvents] = useState<string[]>([]);
  // STC SDK: false = production (the default), true = UAT.
  const [uat, setUat] = useState(false);
  // Whether a chat is running: the floating OPEN CHAT button is shown only while it is 'active'.
  const [chatState, setChatState] = useState<ChatState>('inactive');

  // Read the state when the app starts and whenever it comes back to the foreground; chatState events update it.
  useEffect(() => {
    const refresh = () => getChatState().then(setChatState).catch(() => {});
    refresh();
    const stopState = addChatListener('chatState', e => setChatState(e.state));
    const appState = AppState.addEventListener('change', next => {
      if (next === 'active') {
        refresh();
      }
    });
    return () => {
      stopState();
      appState.remove();
    };
  }, []);

  // Bot callbacks: shown on screen and logged, so they can be checked while a bot chat runs.
  useEffect(() => {
    const add = (line: string) => {
      console.log('[ReveChat event]', line);
      setEvents(list => [`${new Date().toLocaleTimeString()}  ${line}`, ...list].slice(0, 8));
    };
    const stopStart = addChatListener('botStart', e => add(`botStart  bot=${e.botId}  session=${e.sessionId}`));
    const stopHook = addChatListener('webHook', e => add(`webHook  ${e.script}`));
    const stopEnd = addChatListener('botFinished', () => add('botFinished'));
    const stopOpen = addChatListener('chatOpened', () => add('chatOpened'));
    const stopClose = addChatListener('chatClosed', e => add(`chatClosed  reason=${e.reason}  state=${e.state}`));
    const stopState = addChatListener('chatState', e => add(`chatState  ${e.state}`));
    return () => {
      stopStart();
      stopHook();
      stopEnd();
      stopOpen();
      stopClose();
      stopState();
    };
  }, []);

  // The customer logs in to the host app: the SDK tells the chatbot (login webhook). The state is saved with the form.
  const onLogin = () => {
    setLoggedIn(true);
    reportAppLogin(true, {
      name: name.trim() || undefined,
      phone: phone.trim() || undefined,
      subscriberNumber: subscriberNumber.trim() || undefined,
    }).catch(() => {});
  };

  // Remember the form between launches.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (raw) {
          const saved = JSON.parse(raw);
          setAccountId(saved.accountId ?? '');
          setName(saved.name ?? '');
          setEmail(saved.email ?? '');
          setPhone(saved.phone ?? '');
          setSubscriberNumber(saved.subscriberNumber ?? '');
          setWebhookToken(saved.webhookToken ?? '');
          setLoggedIn(!!saved.loggedIn);
          // The app starts with the customer still logged in: report it again (the SDK keeps it in memory only).
          if (saved.loggedIn) {
            reportAppLogin(true, {
              name: saved.name || undefined,
              phone: saved.phone || undefined,
              subscriberNumber: saved.subscriberNumber || undefined,
            }).catch(() => {});
          }
          setAppBundleId(saved.appBundleId ?? '');
          setCustomFont(!!saved.customFont);
          if (BACKGROUNDS.some(b => b.value === saved.background)) {
            setBackground(saved.background);
          }
          setBackgroundColor(saved.backgroundColor ?? '');
          setUat(!!saved.uat);
          if (LANGUAGES.some(l => l.value === saved.language)) {
            setLanguage(saved.language);
          }
        }
      })
      .catch(() => {})
      .finally(() => setRestored(true));
  }, []);

  useEffect(() => {
    if (restored) {
      AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          accountId, name, email, phone, subscriberNumber, webhookToken, loggedIn, appBundleId,
          customFont, language, background, backgroundColor, uat,
        }),
      ).catch(() => {});
    }
  }, [
    restored, accountId, name, email, phone, subscriberNumber, webhookToken, loggedIn, appBundleId,
    customFont, language, background, backgroundColor, uat,
  ]);

  const onStartChat = async () => {
    if (!accountId.trim()) {
      Alert.alert('ReveChat', 'Please enter the account ID.');
      return;
    }
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert('ReveChat', 'Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      try {
        // Picks the STC server (production or UAT) before the chat starts. Builds without the switch reject; ignored.
        await setEnvironment(uat ? 'uat' : 'production');
      } catch (e) {
        if (!(e instanceof Error && /E_UNSUPPORTED|no environment switch/.test(e.message + String((e as {code?: string}).code)))) {
          throw e;
        }
      }
      // The values are passed straight to the native Android / iOS SDK.
      await startChat({
        headerCloseButton: true,
        accountId: accountId.trim(),
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subscriberNumber: subscriberNumber.trim() || undefined,
        // The token for the bot's login webhook; the login state itself comes from the "Logged in" switch.
        botWebhookToken: webhookToken.trim() || undefined,
        appBundleId: appBundleId.trim() || undefined,
        // The language of the chat screens only; the host app itself is not changed. System follows the phone.
        language: language === 'system' ? undefined : language,
        // Background of the chat screens chosen by this host app; the exact colour wins over the theme.
        backgroundTheme: background,
        backgroundColor: backgroundColor.trim() || undefined,
        font: customFont
          ? {
              regular: 'fonts/Xarrovv.otf',
            }
          : undefined,
      });
    } catch (e) {
      Alert.alert('ReveChat', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  // iOS: a tap on a ReveChat notification opens the chat with the saved form (AppDelegate.swift passes taps on).
  // startChat does nothing if the chat is already on screen.
  const startChatRef = useRef(onStartChat);
  startChatRef.current = onStartChat;
  useEffect(() => {
    if (!restored) {
      return; // wait for the saved account ID, or a tap that launched the app would find an empty form
    }
    return addChatListener('notificationTap', tap => {
      if (tap.kind !== 'other') {
        startChatRef.current();
      }
    });
  }, [restored]);

  const onLogout = async () => {
    setBusy(true);
    try {
      // The customer logs out of the app: tell the chatbot (if it was told they are logged in), then clear the local
      // chat data and the visitor id, so the next CHAT WITH US starts as a new visitor.
      setLoggedIn(false);
      await reportAppLogin(false).catch(() => {});
      await logout();
      Alert.alert('ReveChat', 'Logged out. The next chat starts as a new visitor.');
    } catch (e) {
      Alert.alert('ReveChat', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.safe, { paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="light-content" />
      <Text style={[styles.toolbar, { paddingTop: 16 + insets.top }]}>
        ReveChat Example
      </Text>
      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.welcome}>
          Fill in the details to start a chat.
        </Text>
        <TextInput
          style={styles.input}
          placeholderTextColor="#999"
          placeholder="Account ID"
          keyboardType="number-pad"
          value={accountId}
          onChangeText={setAccountId}
        />
        <TextInput
          style={styles.input}
          placeholderTextColor="#999"
          placeholder="Name"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholderTextColor="#999"
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholderTextColor="#999"
          placeholder="Phone"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
        <TextInput
          style={styles.input}
          placeholderTextColor="#999"
          placeholder="Subscriber number (optional)"
          keyboardType="phone-pad"
          value={subscriberNumber}
          onChangeText={setSubscriberNumber}
        />
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Logged in to the app</Text>
          {/* Shows the state only: LOG IN / LOG OUT below change it. */}
          <Switch value={loggedIn} disabled />
        </View>
        <TextInput
          style={[styles.input, { marginTop: 12 }]}
          placeholderTextColor="#999"
          placeholder="Bot webhook token (optional)"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          value={webhookToken}
          onChangeText={setWebhookToken}
        />
        <TextInput
          style={styles.input}
          placeholderTextColor="#999"
          placeholder="App bundle ID (optional)"
          autoCapitalize="none"
          autoCorrect={false}
          value={appBundleId}
          onChangeText={setAppBundleId}
        />
        <TouchableOpacity
          style={[styles.button, busy && styles.buttonDisabled]}
          disabled={busy}
          onPress={onStartChat}>
          <Text style={styles.buttonText}>CHAT WITH US</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.logoutButton, busy && styles.buttonDisabled]}
          disabled={busy}
          onPress={loggedIn ? onLogout : onLogin}>
          <Text style={styles.logoutButtonText}>{loggedIn ? 'LOG OUT' : 'LOG IN'}</Text>
        </TouchableOpacity>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Chat language</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setLanguageOpen(open => !open)}>
            <Text style={styles.dropdownText}>
              {LANGUAGES.find(l => l.value === language)?.label} {languageOpen ? '\u25B4' : '\u25BE'}
            </Text>
          </TouchableOpacity>
        </View>
        {languageOpen && (
          <View style={styles.dropdownList}>
            {LANGUAGES.map(l => (
              <TouchableOpacity
                key={l.value}
                style={styles.dropdownItem}
                onPress={() => {
                  setLanguage(l.value);
                  setLanguageOpen(false);
                }}>
                <Text
                  style={[
                    styles.dropdownText,
                    l.value === language && styles.dropdownSelected,
                  ]}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Chat background</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setBackgroundOpen(open => !open)}>
            <Text style={styles.dropdownText}>
              {BACKGROUNDS.find(b => b.value === background)?.label} {backgroundOpen ? '\u25B4' : '\u25BE'}
            </Text>
          </TouchableOpacity>
        </View>
        {backgroundOpen && (
          <View style={styles.dropdownList}>
            {BACKGROUNDS.map(b => (
              <TouchableOpacity
                key={b.value}
                style={styles.dropdownItem}
                onPress={() => {
                  setBackground(b.value);
                  setBackgroundOpen(false);
                }}>
                <Text
                  style={[
                    styles.dropdownText,
                    b.value === background && styles.dropdownSelected,
                  ]}>
                  {b.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <TextInput
          style={[styles.input, { marginTop: 12 }]}
          placeholder="Exact colour, e.g. #101820 (optional)"
          placeholderTextColor="#888"
          autoCapitalize="none"
          value={backgroundColor}
          onChangeText={setBackgroundColor}
        />
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Custom font (Xarrovv)</Text>
          <Switch value={customFont} onValueChange={setCustomFont} />
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Server: {uat ? 'STC UAT' : 'STC production'}</Text>
          <Switch value={uat} onValueChange={setUat} />
        </View>
        <Text style={styles.eventsTitle}>Chat state: {chatState}</Text>
        <Text style={styles.eventsTitle}>Chat events</Text>
        {events.length === 0 ? (
          <Text style={styles.eventLine}>None yet</Text>
        ) : (
          events.map((line, i) => (
            <Text key={i} style={styles.eventLine}>
              {line}
            </Text>
          ))
        )}
      </ScrollView>
      {chatState === 'active' && (
        // Like a host app's own chat button: shown only while a chat is running.
        <TouchableOpacity
          style={[styles.floatingButton, { bottom: 24 + insets.bottom }]}
          disabled={busy}
          onPress={onStartChat}>
          <Text style={styles.buttonText}>OPEN CHAT</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// No left/right anywhere: text uses the default start alignment, spacing uses start/end,
// so the screen mirrors correctly when RTL is on.
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  floatingButton: {
    position: 'absolute',
    end: 16,
    backgroundColor: ORANGE,
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 20,
    elevation: 6,
  },
  toolbar: {
    backgroundColor: ORANGE,
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  body: { padding: 16 },
  welcome: { fontSize: 18, color: '#000', marginVertical: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 12,
    color: '#000',
  },
  button: {
    backgroundColor: ORANGE,
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
    elevation: 3,
  },
  buttonDisabled: { opacity: 0.6 },
  logoutButton: {
    borderColor: ORANGE,
    borderWidth: 1,
    borderRadius: 4,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  eventsTitle: { color: '#000', fontWeight: '700', marginTop: 20, marginBottom: 6 },
  eventLine: { color: '#444', fontSize: 12, marginBottom: 4 },
  logoutButtonText: { color: ORANGE, fontSize: 16, fontWeight: '700' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  rowLabel: { fontSize: 16, color: '#000' },
  dropdown: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 130,
  },
  dropdownList: {
    alignSelf: 'flex-end',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    minWidth: 130,
    marginBottom: 8,
  },
  dropdownItem: { paddingHorizontal: 12, paddingVertical: 10 },
  dropdownText: { fontSize: 16, color: '#000' },
  dropdownSelected: { fontWeight: '700', color: ORANGE },
});
