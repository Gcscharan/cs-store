import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Colors } from '../../constants/colors';
import {
  useCreateSupportRequestMutation,
  useGetSupportRequestQuery,
  useGetSupportRequestsQuery,
  useReplyToSupportRequestMutation,
} from '../../api/supportApi';

const CATEGORIES = [
  { id: 'order', label: 'Order' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'payment', label: 'Payment' },
  { id: 'account', label: 'Account' },
  { id: 'other', label: 'Other' },
];

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
};

export default function HelpSupportScreen({ navigation, route }: any) {
  const [category, setCategory] = useState('order');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useGetSupportRequestsQuery({ page, limit: 10 });
  const selected = useGetSupportRequestQuery(selectedRequestId || '', { skip: !selectedRequestId });
  const [createSupportRequest, createState] = useCreateSupportRequestMutation();
  const [replyToSupportRequest, replyState] = useReplyToSupportRequestMutation();

  const requests = data?.requests || [];
  const orderId = useMemo(() => {
    const value = route?.params?.orderId;
    return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value) ? value : undefined;
  }, [route?.params?.orderId]);

  const submitRequest = async () => {
    const cleanMessage = message.trim();
    if (cleanMessage.length < 3) {
      setNotice('Please describe the issue in at least a few words.');
      return;
    }
    try {
      const result = await createSupportRequest({
        category,
        subject: subject.trim() || undefined,
        message: cleanMessage,
        orderId: category === 'order' ? orderId : undefined,
      }).unwrap();
      setSubject('');
      setMessage('');
      setPage(1);
      setSelectedRequestId(result.requestId);
      setNotice(`Request ${result.requestId} submitted. Status: ${STATUS_LABELS[result.status] || result.status}.`);
    } catch {
      setNotice('Your request was not submitted. Please try again.');
    }
  };

  const sendReply = async () => {
    if (!selectedRequestId || !reply.trim()) return;
    try {
      await replyToSupportRequest({ id: selectedRequestId, message: reply.trim() }).unwrap();
      setReply('');
      setNotice('Reply sent.');
    } catch {
      setNotice('Your message was not sent. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Help & Support" showBackButton />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>Send a support request or review your existing requests.</Text>
        {notice ? <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.heading}>New support request</Text>
          {orderId && category === 'order' ? <Text style={styles.orderRef}>Related order: {orderId}</Text> : null}
          <Text style={styles.label}>Issue category</Text>
          <View style={styles.categoryRow}>
            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: category === item.id }}
                style={[styles.categoryChip, category === item.id && styles.categoryChipSelected]}
                onPress={() => setCategory(item.id)}
              >
                <Text style={[styles.categoryText, category === item.id && styles.categoryTextSelected]}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="Subject (optional)"
            maxLength={200}
            style={styles.input}
            accessibilityLabel="Support request subject"
          />
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Describe how we can help"
            maxLength={4000}
            multiline
            textAlignVertical="top"
            style={[styles.input, styles.messageInput]}
            accessibilityLabel="Support request message"
          />
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.primaryButton, createState.isLoading && styles.disabledButton]}
            onPress={submitRequest}
            disabled={createState.isLoading}
          >
            {createState.isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Submit request</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.heading}>Your requests</Text>
          <TouchableOpacity onPress={() => refetch()} accessibilityRole="button"><Text style={styles.link}>Refresh</Text></TouchableOpacity>
        </View>
        {isLoading ? <ActivityIndicator style={styles.loader} color={Colors.primary} /> : null}
        {isError ? (
          <View style={styles.card}>
            <Text style={styles.body}>Support requests could not be loaded.</Text>
            <TouchableOpacity onPress={() => refetch()}><Text style={styles.link}>Try again</Text></TouchableOpacity>
          </View>
        ) : null}
        {!isLoading && !isError && requests.length === 0 ? (
          <View style={styles.card}><Text style={styles.body}>You have no support requests yet.</Text></View>
        ) : null}
        {requests.map((item) => (
          <TouchableOpacity
            key={item._id}
            style={[styles.ticket, selectedRequestId === item._id && styles.ticketSelected]}
            onPress={() => setSelectedRequestId(selectedRequestId === item._id ? null : item._id)}
            accessibilityRole="button"
          >
            <View style={styles.ticketHeader}>
              <Text style={styles.ticketTitle} numberOfLines={1}>{item.subject || item.category}</Text>
              <Text style={styles.status}>{STATUS_LABELS[item.status] || item.status}</Text>
            </View>
            <Text style={styles.ticketMeta}>{new Date(item.createdAt).toLocaleDateString()} · {item._id}</Text>
            <Text style={styles.ticketBody} numberOfLines={2}>{item.message}</Text>
          </TouchableOpacity>
        ))}
        {data?.pagination && data.pagination.pages > 1 ? (
          <View style={styles.pagination}>
            <TouchableOpacity disabled={page <= 1} onPress={() => setPage((current) => Math.max(1, current - 1))}>
              <Text style={[styles.link, page <= 1 && styles.disabledLink]}>Previous</Text>
            </TouchableOpacity>
            <Text style={styles.body}>{page} / {data.pagination.pages}</Text>
            <TouchableOpacity disabled={page >= data.pagination.pages} onPress={() => setPage((current) => Math.min(data.pagination.pages, current + 1))}>
              <Text style={[styles.link, page >= data.pagination.pages && styles.disabledLink]}>Next</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {selectedRequestId ? (
          <View style={styles.card}>
            <Text style={styles.heading}>Request conversation</Text>
            {selected.isLoading ? <ActivityIndicator color={Colors.primary} /> : null}
            {selected.isError ? (
              <TouchableOpacity onPress={() => selected.refetch()}><Text style={styles.link}>Conversation failed to load. Try again.</Text></TouchableOpacity>
            ) : null}
            {selected.data?.request.messages?.map((entry, index) => (
              <View key={entry._id || `${entry.createdAt}-${index}`} style={styles.messageBubble}>
                <Text style={styles.messageAuthor}>{entry.authorRole === 'admin' ? 'Support' : 'You'}</Text>
                <Text style={styles.body}>{entry.body}</Text>
                <Text style={styles.ticketMeta}>{new Date(entry.createdAt).toLocaleString()}</Text>
              </View>
            ))}
            <TextInput
              value={reply}
              onChangeText={setReply}
              placeholder="Write a reply"
              maxLength={4000}
              multiline
              style={[styles.input, styles.messageInput]}
              accessibilityLabel="Reply to support request"
            />
            <TouchableOpacity
              style={[styles.primaryButton, replyState.isLoading && styles.disabledButton]}
              onPress={sendReply}
              disabled={replyState.isLoading || !reply.trim() || selected.data?.request.status === 'RESOLVED'}
              accessibilityRole="button"
            >
              {replyState.isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Send reply</Text>}
            </TouchableOpacity>
            {selected.data?.request.status === 'RESOLVED' ? <Text style={styles.body}>This request is resolved and cannot receive new replies.</Text> : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 18, paddingBottom: 40 },
  intro: { fontSize: 14, color: Colors.textSecondary, marginBottom: 16, lineHeight: 20 },
  notice: { color: Colors.textPrimary, backgroundColor: '#fff4ed', borderRadius: 8, padding: 10, marginBottom: 12 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 18, borderWidth: 1, borderColor: Colors.border },
  heading: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginBottom: 12 },
  label: { fontSize: 13, color: Colors.textSecondary, marginBottom: 8 },
  orderRef: { color: Colors.textSecondary, fontSize: 12, marginBottom: 8 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  categoryChip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  categoryChipSelected: { borderColor: Colors.primary, backgroundColor: '#fff4ed' },
  categoryText: { color: Colors.textPrimary, fontSize: 13 },
  categoryTextSelected: { color: Colors.primary, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10, color: Colors.textPrimary, backgroundColor: '#fff' },
  messageInput: { minHeight: 96 },
  primaryButton: { backgroundColor: Colors.primary, borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 2 },
  disabledButton: { opacity: 0.55 },
  primaryText: { color: '#fff', fontWeight: '700' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  link: { color: Colors.primary, fontWeight: '700', paddingVertical: 4 },
  disabledLink: { opacity: 0.4 },
  loader: { marginVertical: 20 },
  body: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20 },
  ticket: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.border },
  ticketSelected: { borderColor: Colors.primary },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketTitle: { fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  status: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  ticketMeta: { color: Colors.textSecondary, fontSize: 11, marginTop: 5 },
  ticketBody: { color: Colors.textSecondary, marginTop: 8, fontSize: 13 },
  pagination: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, marginBottom: 16 },
  messageBubble: { padding: 12, backgroundColor: '#f8f8f8', borderRadius: 10, marginBottom: 10 },
  messageAuthor: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
});
