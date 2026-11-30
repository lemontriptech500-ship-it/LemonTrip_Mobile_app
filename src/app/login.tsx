import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text, TextInput } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { Colors } from '@/constants/colors';
import { AuthButton, AuthDivider, AuthField, AuthLegalLinks, AuthLink, AuthNotice, AuthSwitch, GoogleAuthButton } from '@/components/auth/AuthLayout';
import { checkPhoneAccount, exchangeFirebasePhoneIdentity, loginWithEmail, loginWithGoogle, normalizePhoneInput, resendVerificationEmail } from '@/utils/authApi';
import { useFirebasePhoneOtp } from '@/utils/useFirebasePhoneOtp';
import { login } from '@/utils/authStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

const GREEN = '#103D30';
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  useAppLanguage();
  const { mode: initialMode } = useLocalSearchParams<{ mode?: string }>();
  const phoneOtp = useFirebasePhoneOtp();
  const [mode, setMode] = useState<'email' | 'phone'>(initialMode === 'phone' ? 'phone' : 'email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [askPassword, setAskPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [notice, setNotice] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);

  // Clear reCAPTCHA when leaving the screen; the catch stops an unhandled rejection while navigating away.
  useEffect(() => () => { phoneOtp.reset().catch(() => undefined); }, []);

  const verifying = mode === 'phone' && !!phoneOtp.challenge;
  const busy = loading || phoneOtp.busy || sendingVerification;
  const ready = verifying ? phoneOtp.code.length >= 6 : mode === 'phone' ? phone.length >= 10 : askPassword ? password.length > 0 : email.trim().length > 0;

  const switchMode = (next: 'email' | 'phone') => {
    setMode(next); setFieldError(''); setNotice(null); setAskPassword(false); setNeedsVerification(false);
    if (phoneOtp.challenge) void phoneOtp.reset();
  };
  const openSignup = () => { try { router.push('/signup' as Href); } catch { router.replace('/signup' as Href); } };

  const resendEmail = async () => {
    if (sendingVerification) return;
    setSendingVerification(true);
    try {
      const result = await resendVerificationEmail(email.trim());
      setNotice({ tone: 'info', message: result.message + ' Check your inbox and spam folder, then open the verification link before signing in.' });
    } catch (error) {
      setNotice({ tone: 'error', message: error instanceof Error ? error.message : 'Could not resend the verification email. Try again.' });
    } finally {
      setSendingVerification(false);
    }
  };

  const submit = async () => {
    if (!ready || busy) return;
    setFieldError(''); setNotice(null); setNeedsVerification(false);
    if (mode === 'email') {
      if (!EMAIL_RX.test(email.trim())) { setFieldError('Enter a valid email address'); return; }
      if (!askPassword) { setAskPassword(true); return; }
      setLoading(true);
      try {
        await login(await loginWithEmail({ email: email.trim(), password }));
        router.replace('/(tabs)/home');
      } catch (error) {
        if ((error as { code?: string } | null)?.code === 'EMAIL_NOT_VERIFIED') {
          setNeedsVerification(true);
          setNotice({ tone: 'info', message: 'Verify your email before signing in. Open the verification link in your inbox or spam folder, or request a new email below.' });
        } else setNotice({ tone: 'error', message: error instanceof Error ? error.message : 'Sign-in failed. Please try again.' });
      } finally {
        setLoading(false);
      }
      return;
    }
    const number = normalizePhoneInput('+91' + phone);
    if (!number) { setFieldError('Enter a valid mobile number'); return; }
    setLoading(true);
    try {
      if (!phoneOtp.challenge) { await checkPhoneAccount(number, 'login'); await phoneOtp.sendCode(number); return; } // no SMS for unknown numbers
      const idToken = await phoneOtp.verifyCode();
      if (!idToken) return;
      await login(await exchangeFirebasePhoneIdentity({ idToken, purpose: 'login' }));
      router.replace('/(tabs)/home');
    } catch (error) {
      phoneOtp.showError(error instanceof Error ? error.message : 'Phone sign-in could not be completed.', (error as { code?: string } | null)?.code ?? '');
    } finally {
      setLoading(false);
    }
  };

  const insets = useSafeAreaInsets();
  return (
    <AppScreen headerTone="light" edges={[]}>
      <View style={s.root}>
        <View pointerEvents="none" style={[s.skyline, { bottom: insets.bottom }]}>
          <Image source={require('../../assets/images/Global Landmarks in Green Silhouette.png')} resizeMode="contain" style={s.skylineImg} />
        </View>
        <KeyboardAvoidingView style={s.kav} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
            <View style={s.column}>
              {verifying ? (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Edit mobile number" onPress={() => void phoneOtp.reset()} style={s.close}><Ionicons name="arrow-back" size={24} color={GREEN} /></TouchableOpacity>
              ) : router.canGoBack() ? (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={s.close}><Ionicons name="close" size={26} color={Colors.textDark} /></TouchableOpacity>
              ) : <View style={s.close} />}
              <Text accessibilityRole="header" style={s.title}>{verifying ? 'Verify Your Mobile Number' : 'Login to Manage Your Travel'}</Text>
              {verifying ? <Text style={s.sub}>OTP has been sent to your mobile number</Text> : null}

              <View style={s.form}>
                {mode === 'email' ? (
                  <>
                    <TextInput accessibilityLabel="Email address" value={email} placeholder="Enter Email Address" placeholderTextColor={Colors.textLight} autoCapitalize="none" keyboardType="email-address" onChangeText={(v) => { setEmail(v); setNotice(null); setNeedsVerification(false); setFieldError(''); if (askPassword) { setAskPassword(false); setPassword(''); } }} style={s.emailInput} />
                    {fieldError ? <Text accessibilityRole="alert" style={s.err}>{fieldError}</Text> : null}
                    {askPassword ? (
                      <>
                        <AuthField label="Password" value={password} placeholder="Enter your password" onChangeText={setPassword} secure={!showPassword} onToggleSecure={() => setShowPassword((v) => !v)} autoCapitalize="none" />
                        <AuthLink align="right" onPress={() => router.push('/forgot-password')}>Forgot password?</AuthLink>
                      </>
                    ) : null}
                  </>
                ) : verifying ? (
                  <>
                    <TextInput accessibilityLabel="Enter OTP" value={phoneOtp.code} onChangeText={phoneOtp.setCode} placeholder="Enter OTP" placeholderTextColor={Colors.textLight} keyboardType="number-pad" maxLength={6} textContentType="oneTimeCode" autoComplete="sms-otp" autoFocus style={s.otpInput} />
                    {phoneOtp.error ? <Text accessibilityRole="alert" style={s.err}>{phoneOtp.error}</Text> : null}
                    <View style={s.rowBetween}>
                      <Text style={s.muted}>Auto fetching OTP sent via SMS</Text>
                      {phoneOtp.resendSeconds > 0 ? <Text style={s.timer}>{phoneOtp.resendSeconds}s</Text> : null}
                    </View>
                    <TouchableOpacity accessibilityRole="button" disabled={phoneOtp.busy || phoneOtp.resendSeconds > 0} onPress={() => { const n = normalizePhoneInput('+91' + phone); if (n) void phoneOtp.sendCode(n); }}>
                      <Text style={[s.resend, (phoneOtp.busy || phoneOtp.resendSeconds > 0) && s.resendOff]}>Resend OTP</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <View style={s.phoneWrap}>
                      <View style={s.cc}>
                        <View style={s.flag}><View style={{ flex: 1, backgroundColor: '#FF9933' }} /><View style={{ flex: 1, backgroundColor: '#FFFFFF' }} /><View style={{ flex: 1, backgroundColor: '#138808' }} /></View>
                        <Text style={s.ccText}>+91</Text>
                        <Ionicons name="chevron-down" size={16} color={Colors.textLight} />
                      </View>
                      <View style={s.sep} />
                      <TextInput accessibilityLabel="Mobile number" value={phone} onChangeText={(v) => { setPhone(v.replace(/\D/g, '').slice(0, 10)); setFieldError(''); }} placeholder="Enter Mobile Number" placeholderTextColor={Colors.textLight} keyboardType="phone-pad" maxLength={10} style={s.phoneInput} />
                    </View>
                    {fieldError ? <Text accessibilityRole="alert" style={s.err}>{fieldError}</Text> : null}
                    {phoneOtp.error ? <AuthNotice tone="error">{phoneOtp.error}</AuthNotice> : null}
                    {phoneOtp.errorCode === 'PHONE_ACCOUNT_NOT_FOUND' ? <AuthLink onPress={openSignup}>Create an account</AuthLink> : null}
                    {Platform.OS === 'web' ? <View id="lemontrip-phone-recaptcha" style={s.recaptcha} /> : null}
                  </>
                )}

                {mode === 'email' && notice ? <AuthNotice tone={notice.tone}>{notice.message}</AuthNotice> : null}
                {mode === 'email' && needsVerification ? <AuthButton plain label="Resend verification email" loading={sendingVerification} onPress={() => void resendEmail()} /> : null}
                <AuthButton plain muted={!ready} loading={busy} label={verifying ? 'SUBMIT' : askPassword ? 'LOG IN' : 'CONTINUE'} onPress={() => void submit()} />

                {!verifying ? (
                  <>
                    {mode === 'email' ? <TouchableOpacity accessibilityRole="button" onPress={() => switchMode('phone')} style={s.mobileLink}><Text style={s.mobileLinkText}>Login/Signup with Mobile</Text></TouchableOpacity> : null}
                    <AuthDivider />
                    <View style={s.icons}>
                      <GoogleAuthButton compact label="Continue with Google" onSuccess={async (idToken) => { await login(await loginWithGoogle(idToken, 'login')); router.replace('/(tabs)/home'); }} />
                      {mode === 'phone' ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Login with email" onPress={() => switchMode('email')} style={s.round}><Ionicons name="mail-outline" size={22} color={Colors.textDark} /></TouchableOpacity> : null}
                    </View>
                    <Text style={s.referral}>Have a <Text style={s.referralStrong}>Referral Code?</Text></Text>
                    <AuthSwitch prompt="Don't have an account?" action="Sign up" onPress={openSignup} />
                    <AuthLegalLinks onTerms={() => router.push('/terms' as Href)} onPrivacy={() => router.push('/privacy' as Href)} />
                  </>
                ) : null}
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  kav: { flex: 1, backgroundColor: 'transparent' },
  skyline: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', aspectRatio: 2172 / 724 },
  skylineImg: { width: '100%', height: '100%' },
  emailInput: { minHeight: 54, borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 14, fontFamily: 'Inter-Regular', fontSize: 14, color: Colors.textDark, marginBottom: 14 },
  mobileLink: { alignSelf: 'center', paddingVertical: 14, marginTop: 4 },
  mobileLinkText: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: GREEN },
  scroll: { flexGrow: 1, paddingBottom: 140 },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20 },
  close: { width: 44, height: 44, marginTop: 10, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Inter-Bold', fontSize: 21, color: Colors.textDark, textAlign: 'center', marginTop: 56 },
  sub: { fontFamily: 'Inter-Regular', fontSize: 14, color: Colors.textLight, textAlign: 'center', marginTop: 8 },
  form: { marginTop: 36 },
  phoneWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: Colors.surface, marginBottom: 14 },
  cc: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  flag: { width: 28, height: 20, borderRadius: 2, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  ccText: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: Colors.textDark },
  sep: { width: 1, height: 26, backgroundColor: Colors.border },
  phoneInput: { flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Inter-Regular', fontSize: 14, color: Colors.textDark },
  otpInput: { minHeight: 54, borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: Colors.surface, paddingHorizontal: 14, fontFamily: 'Inter-Regular', fontSize: 14, color: Colors.textDark, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  muted: { fontFamily: 'Inter-Regular', fontSize: 13, color: Colors.textLight },
  timer: { fontFamily: 'Inter-SemiBold', fontSize: 13, color: Colors.textDark },
  resend: { fontFamily: 'Inter-Bold', fontSize: 14, color: GREEN, marginBottom: 28 },
  resendOff: { color: Colors.textLight },
  err: { fontFamily: 'Inter-Regular', fontSize: 12, color: Colors.error, marginBottom: 10 },
  recaptcha: { minHeight: 0, alignItems: 'flex-start', marginBottom: 0 },
  icons: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16 },
  round: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  referral: { fontFamily: 'Inter-SemiBold', fontSize: 13, color: Colors.textDark, textAlign: 'center', marginTop: 22 },
  referralStrong: { color: GREEN, fontFamily: 'Inter-Bold' },
});