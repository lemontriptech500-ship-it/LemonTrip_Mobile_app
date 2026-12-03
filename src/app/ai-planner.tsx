import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { SupportCard, SupportHeading, SupportItem, SupportPage } from '@/components/support/SupportKit';
import { Text, TextInput } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import type { ChatMessage } from '@/utils/chatApi';
import { streamChatMessage } from '@/utils/chatStream';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

type Message = { id: string; role: 'user' | 'assistant'; text: string };

const BULLET = String.fromCharCode(8226) + '  ';

const suggestions = [
  'Plan a 5-day Goa trip under Rs 30,000',
  'Best time to visit Maldives?',
  'Weekend getaway near Delhi',
  'Visa tips for Thailand',
];

const WELCOME: Message = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hi! I am your LemonTrip AI Planner. Tell me where you want to go, your budget and dates, and I will help plan your trip.',
};

// Renders **bold** text and turns "- " / "* " lines into bullets.
function RichText({ text, style, boldStyle }: { text: string; style: object; boldStyle: object }) {
  const lines = text.split('\n');
  return (
    <Text style={style}>
      {lines.map((rawLine, lineIndex) => {
        const bulletMatch = rawLine.match(/^\s*[-*]\s+(.*)$/);
        const content = bulletMatch ? bulletMatch[1] : rawLine;
        const parts = content.split(/(\*\*[^*]+\*\*)/g).filter((part) => part !== '');
        return (
          <Text key={lineIndex}>
            {bulletMatch ? BULLET : ''}
            {parts.map((part, partIndex) =>
              part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
                <Text key={partIndex} style={boldStyle}>
                  {part.slice(2, -2)}
                </Text>
              ) : (
                <Text key={partIndex}>{part}</Text>
              ),
            )}
            {lineIndex < lines.length - 1 ? '\n' : ''}
          </Text>
        );
      })}
    </Text>
  );
}

export default function AiPlannerScreen() {
  useAppLanguage();
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const conversationIdRef = useRef<string | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);

  // Stop any running reply when the user leaves the screen.
  useEffect(() => () => abortRef.current?.abort(), []);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/home' as never);
  };

  const scrollToEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;

    // Previous messages (without the welcome text) as chat history for the API
    const history: ChatMessage[] = messages
      .filter((m) => m.id !== 'welcome' && m.text.trim())
      .map((m) => ({ role: m.role, content: m.text }));

    // eslint-disable-next-line react-hooks/purity -- Timestamp is created only by the send event, never during render.
    const stamp = Date.now();
    const replyId = `a-${stamp}`;
    setMessages((prev) => [
      ...prev,
      { id: `u-${stamp}`, role: 'user', text },
      { id: replyId, role: 'assistant', text: '' },
    ]);
    setInput('');
    setLoading(true);
    scrollToEnd();

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await streamChatMessage(text, history, {
        mode: 'planner',
        conversationId: conversationIdRef.current,
        signal: controller.signal,
        onDelta: (delta) =>
          setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, text: m.text + delta } : m))),
      });
      if (result.conversationId) conversationIdRef.current = result.conversationId;
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error('Planner request failed:', error);
      const reason = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      // Keep any partial reply; otherwise show the error in the empty reply bubble.
      setMessages((prev) => prev.map((m) => (m.id === replyId && !m.text ? { ...m, text: reason } : m)));
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        scrollToEnd();
      }
    }
  };

  const showSuggestions = messages.length === 1;

  const canSend = !loading && !!input.trim();
  const composer = (
    <View style={styles.composer}>
      <Ionicons name="chatbox-outline" size={20} color="#000000" style={styles.composerIcon} />
      <TextInput
        accessibilityLabel="Ask the trip planner"
        style={styles.input}
        value={input}
        onChangeText={setInput}
        placeholder="Ask about your next trip..."
        placeholderTextColor={Colors.textLight}
        multiline
        maxLength={1000}
        onSubmitEditing={() => void send(input)}
        returnKeyType="send"
        editable={!loading}
      />
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Send message"
        style={[styles.sendButton, !canSend && styles.sendDisabled]}
        onPress={() => void send(input)}
        disabled={!canSend}
      >
        {loading ? <ActivityIndicator color={Colors.white} size="small" /> : <Ionicons name="send" size={17} color={Colors.white} />}
      </TouchableOpacity>
    </View>
  );

  return (
    <SupportPage
      title="Trip Planner"
      subtitle="Plan your next trip with help from AI."
      eyebrow="LEMONTRIP / AI PLANNER"
      onBack={goBack}
      promo={{ title: 'Trip Planner', text: 'Plan your next trip with help from AI.' }}
      hero={{ image: require('../../assets/images/Emerald Travel Assistant Banner.png'), topTitle: 'Trip Planner', onSettings: () => router.push('/settings' as never) }}
      accountStyle
      scrollRef={scrollRef}
      onContentSizeChange={() => { if (!showSuggestions || loading) scrollToEnd(); }}
      footer={composer}
    >
      <View style={styles.page}>
        {messages.map((message) => {
          const mine = message.role === 'user';
          const waiting = !mine && message.text === '';
          return (
            <View key={message.id} style={[styles.message, mine ? styles.userMessage : styles.botMessage, waiting && styles.typing]}>
              {waiting ? (
                <>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={styles.typingText}>Your trip planner is replying…</Text>
                </>
              ) : (
                <>
                  <Text style={[styles.sender, mine && styles.userSender]}>{mine ? 'YOU' : 'LEMONTRIP AI PLANNER'}</Text>
                  {mine ? (
                    <Text selectable style={[styles.messageText, styles.userText]}>{message.text}</Text>
                  ) : (
                    <RichText text={message.text} style={styles.messageText} boldStyle={styles.boldText} />
                  )}
                </>
              )}
            </View>
          );
        })}

        {showSuggestions ? (
          <SupportCard style={styles.suggestionCard}>
            <SupportHeading eyebrow="QUICK START" title="Try asking" lato />
            {suggestions.map((item, index) => (
              <SupportItem
                key={item}
                tone="plain"
                icon={SUGGESTION_ICONS[index] ?? 'sparkles-outline'}
                title={item}
                last={index === suggestions.length - 1}
                onPress={() => void send(item)}
              />
            ))}
          </SupportCard>
        ) : null}
        <Text style={styles.disclaimer}>AI suggestions are estimates. Check prices and availability in the app.</Text>
      </View>
    </SupportPage>
  );
}

const LATO = { regular: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;
const SUGGESTION_ICONS: React.ComponentProps<typeof Ionicons>['name'][] = ['umbrella-outline', 'globe-outline', 'briefcase-outline', 'id-card-outline'];

const styles = StyleSheet.create({
  page: { gap: 12, paddingBottom: 8 },
  suggestionCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  message: { maxWidth: '88%', padding: 14, borderRadius: 18, marginHorizontal: 16 },
  botMessage: { alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: '#FFFFFF' },
  userMessage: { alignSelf: 'flex-end', borderBottomRightRadius: 4, backgroundColor: Colors.primaryDark },
  sender: { fontFamily: LATO.extrabold, fontSize: 10, letterSpacing: 0.9, color: Colors.textLight, marginBottom: 6 },
  userSender: { color: Colors.onDarkMuted },
  messageText: { fontFamily: LATO.regular, fontSize: 14, lineHeight: 22, color: Colors.textDark },
  userText: { color: Colors.white },
  boldText: { fontFamily: LATO.bold, color: '#000000' },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  typingText: { fontFamily: LATO.regular, fontSize: 13, color: Colors.textLight },
  disclaimer: { textAlign: 'center', paddingHorizontal: 16, color: Colors.textLight, fontFamily: LATO.regular, fontSize: 11 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderRadius: 26, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.surface, paddingLeft: 6, paddingRight: 6, paddingVertical: 6 },
  input: { flex: 1, minWidth: 0, minHeight: 40, maxHeight: 110, paddingHorizontal: 10, paddingVertical: 10, color: Colors.textDark, fontFamily: LATO.regular, fontSize: 14 },
  sendButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#103D30' },
  sendDisabled: { opacity: 0.45 },
  composerIcon: { marginLeft: 12, marginBottom: 10 },
});