import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useGetReferralCodeQuery } from '../../api/referralApi';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Colors } from '../../constants/colors';

export default function ReferEarnScreen() {
  const {
    currentData: referralData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetReferralCodeQuery();
  const referCode = referralData?.code?.trim();
  const rewardsConfigured = referralData?.rewardsStatus === 'active';

  const handleShare = async () => {
    if (!referCode) return;
    await Share.share({
      message: `My VyaparaSetu account code is ${referCode}.`,
      title: 'My VyaparaSetu account code',
    });
  };

  const handleCopy = async () => {
    if (!referCode) return;
    await Clipboard.setStringAsync(referCode);
    Alert.alert('Copied', 'Your account code was copied.');
  };

  return (
    <View style={s.container}>
      <ScreenHeader title="Referral code" showBackButton />
      <View style={s.content}>
        <Text style={s.title}>Your VyaparaSetu code</Text>
        <Text style={s.description}>
          {rewardsConfigured
            ? 'Share your code with others.'
            : 'Referral attribution and rewards are not currently configured. Sharing this code does not promise a reward or track a referral.'}
        </Text>

        {isLoading || isFetching ? (
          <ActivityIndicator color="#E95C1E" style={s.loading} />
        ) : isError ? (
          <View style={s.stateBox}>
            <Text style={s.stateText}>Your code could not be loaded.</Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => refetch()}>
              <Text style={s.link}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : referCode ? (
          <>
            <View style={s.codeBox}>
              <Text accessibilityLabel="Referral code" selectable style={s.code}>
                {referCode}
              </Text>
              <TouchableOpacity accessibilityRole="button" style={s.copyBtn} onPress={handleCopy}>
                <Text style={s.copyBtnText}>Copy</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity accessibilityRole="button" style={s.shareBtn} onPress={handleShare}>
              <Text style={s.shareBtnText}>Share code</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={s.stateBox}>
            <Text style={s.stateText}>No referral code is available for this account.</Text>
          </View>
        )}

        {!rewardsConfigured && (
          <View style={s.notice}>
            <Text style={s.noticeTitle}>Rewards unavailable</Text>
            <Text style={s.noticeText}>
              No referral rewards, eligibility rules, or referral counts are configured in the app.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: '800', color: '#222', marginBottom: 8 },
  description: { fontSize: 15, color: '#666', lineHeight: 22, marginBottom: 20 },
  loading: { margin: 20 },
  stateBox: { padding: 16, backgroundColor: '#f8f8f8', borderRadius: 12 },
  stateText: { color: '#555', fontSize: 14, lineHeight: 20 },
  link: { color: '#E95C1E', fontWeight: '700', marginTop: 10 },
  codeBox: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 2,
    borderColor: '#E95C1E', borderStyle: 'dashed', borderRadius: 14, padding: 16,
  },
  code: { flex: 1, fontSize: 22, fontWeight: '900', color: '#E95C1E', letterSpacing: 2 },
  copyBtn: { backgroundColor: '#E95C1E', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  copyBtnText: { color: '#fff', fontWeight: '700' },
  shareBtn: { backgroundColor: '#E95C1E', marginTop: 14, padding: 16, borderRadius: 14, alignItems: 'center' },
  shareBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  notice: { marginTop: 24, padding: 16, backgroundColor: '#fff8f5', borderRadius: 12 },
  noticeTitle: { fontSize: 15, fontWeight: '700', color: '#7a3a1d', marginBottom: 6 },
  noticeText: { color: '#755b50', lineHeight: 20 },
});
