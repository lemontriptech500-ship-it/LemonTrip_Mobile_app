import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text, TextInput } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { Colors } from '@/constants/colors';
import { AuthButton, AuthDivider, AuthLoadingOverlay, AuthField, AuthLegalLinks, AuthLink, AuthNotice, AuthSwitch, GoogleAuthButton } from '@/components/auth/AuthLayout';
import { checkPhoneAccount, exchangeFirebasePhoneIdentity, loginWithEmail, loginWithGoogle, normalizePhoneInput, resendVerificationEmail, warmUpAuthApi } from '@/utils/authApi';
import { useFirebasePhoneOtp } from '@/utils/useFirebasePhoneOtp';
import { usePhoneNumberHint } from '@/utils/usePhoneNumberHint';
import { login } from '@/utils/authStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

const GREEN = '#103D30';
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COUNTRIES = [{ n: 'India', c: '+91', f: ['#FF9933', '#FFFFFF', '#138808'] }, { n: 'USA / Canada', c: '+1', f: ['#B22234', '#FFFFFF', '#3C3B6E'] }, { n: 'UK', c: '+44', f: ['#012169', '#FFFFFF', '#C8102E'] }, { n: 'UAE', c: '+971', f: ['#00732F', '#FFFFFF', '#FF0000'] }, { n: 'Singapore', c: '+65', f: ['#EF3340', '#FFFFFF', '#EF3340'] }, { n: 'Australia', c: '+61', f: ['#012169', '#FFFFFF', '#E4002B'] }];

export default function LoginScreen() {
  useAppLanguage();
  const { mode: initialMode, registeredEmail } = useLocalSearchParams<{ mode?: string; registeredEmail?: string }>();
  const signupEmail = initialMode === 'email' && typeof registeredEmail === 'string' ? registeredEmail.trim() : '';
  const phoneOtp = useFirebasePhoneOtp();
  const [mode, setMode] = useState<'email' | 'phone'>(initialMode === 'email' ? 'email' : 'phone');
  const [email, setEmail] = useState(signupEmail);
  const [phone, setPhone] = useState('');
  const [cc, setCc] = useState('+91');
  const [ccOpen, setCcOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [askPassword, setAskPassword] = useState(EMAIL_RX.test(signupEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [notice, setNotice] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);
  const [signingIn, setSigningIn] = useState(false); // blocking overlay while credentials are exchanged with the backend

  useEffect(() => { warmUpAuthApi(); }, []); // wake a sleeping backend while the person is still typing

  // Clear reCAPTCHA when leaving the screen; the catch stops an unhandled rejection while navigating away.
  useEffect(() => () => { phoneOtp.reset().catch(() => undefined); }, []);

  const verifying = mode === 'phone' && !!phoneOtp.challenge;
  const busy = loading || phoneOtp.busy || sendingVerification;
  const ready = verifying ? phoneOtp.code.length >= 6 : mode === 'phone' ? phone.length >= (cc === '+91' ? 10 : 6) : askPassword ? password.length > 0 : email.trim().length > 0;

  // Android: open "Choose a phone number" on arrival and prefill the number the person picks.
  const requestPhoneHint = usePhoneNumberHint(({ callingCode, national }) => {
    setCc(callingCode);
    setPhone(national.slice(0, callingCode === '+91' ? 10 : 15));
    setFieldError('');
  }, mode === 'phone' && !phoneOtp.challenge && !phone);

  const switchMode = (next: 'email' | 'phone') => {
    setMode(next); setFieldError(''); setNotice(null); setAskPassword(false); setNeedsVerification(false);
    if (phoneOtp.challenge) void phoneOtp.reset();
  };
  const openSignup = () => { try { router.push('/signup' as Href); } catch { router.replace('/signup' as Href); } };

  const editEmail = (value: string) => {
    setEmail(value);
    setNotice(null);
    setNeedsVerification(false);
    setFieldError('');
    setPassword('');
    if (!signupEmail) setAskPassword(false);
  };

  const resendEmail = async () => {
    if (sendingVerification) return;
    setSendingVerification(true);
    try {
      const result = await resendVerificationEmail(email.trim(), password);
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
      setSigningIn(true);
      let done = false;
      try {
        await login(await loginWithEmail({ email: email.trim(), password }));
        router.replace('/(tabs)/home');
        done = true;
      } catch (error) {
        if ((error as { code?: string } | null)?.code === 'EMAIL_NOT_VERIFIED') {
          setNeedsVerification(true);
          setNotice({ tone: 'info', message: 'Verify your email before signing in. Open the verification link in your inbox or spam folder, or request a new email below.' });
        } else setNotice({ tone: 'error', message: error instanceof Error ? error.message : 'Sign-in failed. Please try again.' });
      } finally {
        setSigningIn(false);
        if (!done) setLoading(false); // on success keep the button busy until the home screen replaces this one
      }
      return;
    }
    const number = normalizePhoneInput(cc + phone);
    if (!number) { setFieldError('Enter a valid mobile number'); return; }
    setLoading(true);
    let done = false;
    try {
      if (!phoneOtp.challenge) { await checkPhoneAccount(number, 'login'); await phoneOtp.sendCode(number); return; } // no SMS for unknown numbers
      const idToken = await phoneOtp.verifyCode();
      if (!idToken) return;
      setSigningIn(true);
      await login(await exchangeFirebasePhoneIdentity({ idToken, purpose: 'login' }));
      router.replace('/(tabs)/home');
      done = true;
    } catch (error) {
      phoneOtp.showError(error instanceof Error ? error.message : 'Phone sign-in could not be completed.', (error as { code?: string } | null)?.code ?? '');
    } finally {
      setSigningIn(false);
      if (!done) setLoading(false);
    }
  };

  // Android read the SMS for us: submit it right away instead of waiting for a tap.
  const autoSubmitted = useRef('');
  useEffect(() => {
    if (!verifying) { autoSubmitted.current = ''; return; }
    if (!phoneOtp.autoFilled || phoneOtp.code.length < 6 || busy || autoSubmitted.current === phoneOtp.code) return;
    autoSubmitted.current = phoneOtp.code;
    void submit();
  }, [verifying, phoneOtp.autoFilled, phoneOtp.code, busy]);

  const insets = useSafeAreaInsets();
  return (
    <AppScreen headerTone="light" edges={[]} lato>
      <AuthLoadingOverlay visible={signingIn} message="Signing you in…" />
      <View style={s.root}>
        <View pointerEvents="none" style={[s.skyline, { bottom: Math.max(insets.bottom, 48) }]}>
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
                    <TextInput accessibilityLabel="Email address" value={email} placeholder="Enter Email Address" placeholderTextColor={Colors.textLight} autoCapitalize="none" keyboardType="email-address" onChangeText={editEmail} style={s.emailInput} />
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
                    <TouchableOpacity accessibilityRole="button" disabled={phoneOtp.busy || phoneOtp.resendSeconds > 0} onPress={() => { const n = normalizePhoneInput(cc + phone); if (n) void phoneOtp.sendCode(n); }}>
                      <Text style={[s.resend, (phoneOtp.busy || phoneOtp.resendSeconds > 0) && s.resendOff]}>Resend OTP</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <View style={s.phoneWrap}>
                      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Select country code" onPress={() => setCcOpen((o) => !o)} style={s.cc}>
                        <View style={s.flag}>{(COUNTRIES.find((x) => x.c === cc)?.f ?? []).map((col, i) => <View key={i} style={{ flex: 1, backgroundColor: col }} />)}</View>
                        <Text style={s.ccText}>{cc}</Text>
                        <Ionicons name={ccOpen ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textLight} />
                      </TouchableOpacity>
                      <View style={s.sep} />
                      <TextInput accessibilityLabel="Mobile number" value={phone} onChangeText={(v) => { setPhone(v.replace(/\D/g, '').slice(0, cc === '+91' ? 10 : 15)); setFieldError(''); }} placeholder="Enter Mobile Number" placeholderTextColor={Colors.textLight} keyboardType="phone-pad" onFocus={() => { if (!phone) void requestPhoneHint(); }} maxLength={cc === '+91' ? 10 : 15} style={s.phoneInput} />
                    </View>
                    {ccOpen ? (
                      <View style={s.ccList}>
                        {COUNTRIES.map((x) => (
                          <TouchableOpacity key={x.n} accessibilityRole="button" onPress={() => { setCc(x.c); setCcOpen(false); setPhone((d) => d.slice(0, x.c === '+91' ? 10 : 15)); }} style={s.ccItem}>
                            <Text style={s.ccItemText}>{x.n}</Text>
                            <Text style={s.ccItemCode}>{x.c}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}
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
                    <TouchableOpacity accessibilityRole="button" onPress={() => switchMode(mode === 'email' ? 'phone' : 'email')} style={s.mobileLink}><Text style={s.mobileLinkText}>{mode === 'email' ? 'Login/Signup with Mobile' : 'Login/Signup with Email'}</Text></TouchableOpacity>
                    <AuthDivider />
                    <View style={s.icons}>
                      <GoogleAuthButton compact label="Continue with Google" onSuccess={async (idToken) => { await login(await loginWithGoogle(idToken, 'login')); router.replace('/(tabs)/home'); }} />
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
  emailInput: { minHeight: 54, borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 14, fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark, marginBottom: 14 },
  mobileLink: { alignSelf: 'center', paddingVertical: 14, marginTop: 4 },
  mobileLinkText: { fontFamily: 'Lato-Bold', fontSize: 14, color: GREEN },
  scroll: { flexGrow: 1, paddingBottom: 140 },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20 },
  close: { width: 44, height: 44, marginTop: 10, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Lato-Bold', fontSize: 21, color: Colors.textDark, textAlign: 'center', marginTop: 56 },
  sub: { fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textLight, textAlign: 'center', marginTop: 8 },
  form: { marginTop: 36 },
  phoneWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: Colors.surface, marginBottom: 14 },
  cc: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  flag: { width: 28, height: 20, borderRadius: 2, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  ccText: { fontFamily: 'Lato-Bold', fontSize: 14, color: Colors.textDark },
  sep: { width: 1, height: 26, backgroundColor: Colors.border },
  ccList: { marginTop: -8, marginBottom: 14, borderWidth: 1, borderColor: '#E1E6E3', borderRadius: 12, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  ccItem: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F2F1' },
  ccItemText: { fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark },
  ccItemCode: { fontFamily: 'Lato-Bold', fontSize: 14, color: GREEN },
  phoneInput: { flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark },
  otpInput: { minHeight: 54, borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: Colors.surface, paddingHorizontal: 14, fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  muted: { fontFamily: 'Lato-Regular', fontSize: 13, color: Colors.textLight },
  timer: { fontFamily: 'Lato-Bold', fontSize: 13, color: Colors.textDark },
  resend: { fontFamily: 'Lato-Bold', fontSize: 14, color: GREEN, marginBottom: 28 },
  resendOff: { color: Colors.textLight },
  err: { fontFamily: 'Lato-Regular', fontSize: 12, color: Colors.error, marginBottom: 10 },
  recaptcha: { minHeight: 0, alignItems: 'flex-start', marginBottom: 0 },
  icons: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16 },
  round: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  referral: { fontFamily: 'Lato-Bold', fontSize: 13, color: Colors.textDark, textAlign: 'center', marginTop: 22 },
  referralStrong: { color: GREEN, fontFamily: 'Lato-Bold' },
});