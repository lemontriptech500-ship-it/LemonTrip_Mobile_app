import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text, TextInput } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { Colors } from '@/constants/colors';
import { AuthButton, AuthDivider, AuthLoadingOverlay, AuthLegalLinks, AuthLink, AuthNotice, AuthSwitch, GoogleAuthButton } from '@/components/auth/AuthLayout';
import { checkPhoneAccount, exchangeFirebasePhoneIdentity, loginWithGoogle, normalizePhoneInput, signupWithEmail, warmUpAuthApi } from '@/utils/authApi';
import { useFirebasePhoneOtp } from '@/utils/useFirebasePhoneOtp';
import { usePhoneNumberHint } from '@/utils/usePhoneNumberHint';
import { login } from '@/utils/authStore';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

const GREEN = '#103D30';
const COUNTRIES = [{ n: 'India', c: '+91', f: ['#FF9933', '#FFFFFF', '#138808'] }, { n: 'USA / Canada', c: '+1', f: ['#B22234', '#FFFFFF', '#3C3B6E'] }, { n: 'UK', c: '+44', f: ['#012169', '#FFFFFF', '#C8102E'] }, { n: 'UAE', c: '+971', f: ['#00732F', '#FFFFFF', '#FF0000'] }, { n: 'Singapore', c: '+65', f: ['#EF3340', '#FFFFFF', '#EF3340'] }, { n: 'Australia', c: '+61', f: ['#012169', '#FFFFFF', '#E4002B'] }];

export default function SignupScreen() {
  useAppLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [cc, setCc] = useState('+91');
  const [ccOpen, setCcOpen] = useState(false);
  const phoneOtp = useFirebasePhoneOtp();
  const [mode, setMode] = useState<'email' | 'phone'>('phone');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ name: '', email: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [signingUp, setSigningUp] = useState(false); // blocking overlay while the backend creates the account

  useEffect(() => { warmUpAuthApi(); }, []); // wake a sleeping backend while the person fills the form

  // Clear reCAPTCHA when leaving the screen so it never touches a removed element.
  useEffect(() => () => { phoneOtp.reset().catch(() => undefined); }, []);

  const validateAndSignup = async () => {
    setNotice(null);
    setRegisteredEmail('');
    const nextErrors = { name: '', email: '', phone: '', password: '' };
    if (!name.trim()) nextErrors.name = 'Your name is required';
    if (mode === 'email') {
      if (!email.trim()) nextErrors.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address';
      if (!password) nextErrors.password = 'Password is required';
      else if (password.length < 8) nextErrors.password = 'Use at least 8 characters';
    } else {
      if (!phone.trim()) nextErrors.phone = 'Mobile number is required';
      else if (!normalizePhoneInput(cc + phone)) nextErrors.phone = 'Enter a valid number. Include your country code if needed.';
    }

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setLoading(true);
    let done = false;
    try {
      if (mode === 'email') {
        setSigningUp(true);
        const result = await signupWithEmail({ name: name.trim(), email: email.trim(), password });
        setRegisteredEmail(email.trim());
        setPassword('');
        setNotice({ tone: 'info', message: result.message + ' Open the verification link in your inbox or spam folder before signing in.' });
      } else if (!phoneOtp.challenge) {
        const number = normalizePhoneInput(cc + phone)!;
        await checkPhoneAccount(number, 'signup'); // stop before any SMS is sent if the number already has an account
        await phoneOtp.sendCode(number);
        return;
      } else {
        const idToken = await phoneOtp.verifyCode();
        if (!idToken) return;
        setSigningUp(true);
        await login(await exchangeFirebasePhoneIdentity({ idToken, purpose: 'signup', name: name.trim() }));
        router.replace('/(tabs)/home');
        done = true;
      }
    } catch (error) {
      if (mode === 'phone') {
        const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string' ? error.code : '';
        phoneOtp.showError(error instanceof Error ? error.message : 'Phone registration could not be completed.', code);
      } else setNotice({ tone: 'error', message: error instanceof Error ? error.message : 'Sign-up failed. Please try again.' });
    } finally {
      setSigningUp(false);
      if (!done) setLoading(false); // on success keep the button busy until the home screen replaces this one
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };
  const insets = useSafeAreaInsets();
  const ready = !!name.trim() && (mode === 'email' ? !!email.trim() && !!password : !!phone.trim());
  const verifying = mode === 'phone' && !!phoneOtp.challenge;
  const busy = loading || phoneOtp.busy;
  const label = verifying ? 'VERIFY' : mode === 'phone' ? 'SEND OTP' : 'CREATE ACCOUNT';
  const muted = verifying ? phoneOtp.code.length < 6 : !ready;
  const resendOff = phoneOtp.busy || phoneOtp.resendSeconds > 0;

  // Android: open "Choose a phone number" on arrival and prefill the number the person picks.
  const requestPhoneHint = usePhoneNumberHint(({ callingCode, national }) => {
    setCc(callingCode);
    setPhone(national.slice(0, callingCode === '+91' ? 10 : 15));
    setErrors((e) => ({ ...e, phone: '' }));
  }, mode === 'phone' && !phoneOtp.challenge && !phone);

  // Android read the SMS for us: verify and sign up right away instead of waiting for a tap.
  const autoSubmitted = useRef('');
  useEffect(() => {
    if (!verifying) { autoSubmitted.current = ''; return; }
    if (!phoneOtp.autoFilled || phoneOtp.code.length < 6 || busy || autoSubmitted.current === phoneOtp.code) return;
    autoSubmitted.current = phoneOtp.code;
    void validateAndSignup();
  }, [verifying, phoneOtp.autoFilled, phoneOtp.code, busy]);

  return (
    <AppScreen headerTone="light" edges={[]} lato>
      <AuthLoadingOverlay visible={signingUp} message="Creating your account…" />
      <View style={s.root}>
        <View pointerEvents="none" style={[s.skyline, { bottom: Math.max(insets.bottom, 48) }]}>
          <Image source={require('../../assets/images/Global Landmarks in Green Silhouette.png')} resizeMode="contain" style={s.skylineImg} />
        </View>
        <KeyboardAvoidingView style={s.kav} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
            <View style={s.column}>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={verifying ? 'Edit mobile number' : 'Close'} onPress={verifying ? () => void phoneOtp.reset() : handleBack} style={s.close}>
                <Ionicons name={verifying ? 'arrow-back' : 'close'} size={verifying ? 24 : 26} color={verifying ? GREEN : Colors.textDark} />
              </TouchableOpacity>
              <Text accessibilityRole="header" style={s.title}>{verifying ? 'Verify Your Mobile Number' : 'Create Your Account'}</Text>
              <View style={s.form}>
                {verifying ? (
                  <>
                    <Text style={s.sub}>OTP has been sent to your mobile number</Text>
                    <TextInput accessibilityLabel="Enter OTP" value={phoneOtp.code} onChangeText={phoneOtp.setCode} placeholder="Enter OTP" placeholderTextColor={Colors.textLight} keyboardType="number-pad" maxLength={6} textContentType="oneTimeCode" autoComplete="sms-otp" autoFocus style={s.input} />
                    {phoneOtp.error ? <Text accessibilityRole="alert" style={s.err}>{phoneOtp.error}</Text> : null}
                    <TouchableOpacity accessibilityRole="button" disabled={resendOff} onPress={() => { const n = normalizePhoneInput(cc + phone); if (n) void phoneOtp.sendCode(n); }}>
                      <Text style={[s.resend, resendOff && s.resendOff]}>{phoneOtp.resendSeconds > 0 ? `Resend in ${phoneOtp.resendSeconds}s` : 'Resend OTP'}</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <TextInput accessibilityLabel="Full name" autoComplete="name" value={name} placeholder="Enter Full Name" placeholderTextColor={Colors.textLight} autoCapitalize="words" onChangeText={(v) => { setName(v); if (errors.name) setErrors((c) => ({ ...c, name: '' })); }} style={[s.input, !!errors.name && s.inputErr]} />
                    {errors.name ? <Text accessibilityRole="alert" style={s.err}>{errors.name}</Text> : null}
                    <>
                    <View style={[s.idWrap, !!(mode === 'phone' ? errors.phone : errors.email) && s.inputErr]}>
                      {(mode === 'phone' || !email.trim()) ? (
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Select country code" onPress={() => setCcOpen((o) => !o)} style={s.cc}>
                          <View style={s.flag}>{(COUNTRIES.find((x) => x.c === cc)?.f ?? []).map((col, i) => <View key={i} style={{ flex: 1, backgroundColor: col }} />)}</View>
                          <Text style={s.ccText}>{cc}</Text>
                          <Ionicons name={ccOpen ? 'chevron-up' : 'chevron-down'} size={16} color={GREEN} />
                        </TouchableOpacity>
                      ) : null}
                      {mode === 'phone' ? (
                        <TextInput accessibilityLabel="Mobile number" value={phone} placeholder="Enter Mobile Number" placeholderTextColor={Colors.textLight} keyboardType="phone-pad" onFocus={() => { if (!phone) void requestPhoneHint(); }} maxLength={cc === '+91' ? 10 : 15} style={s.idInput}
                          onChangeText={(v) => { setNotice(null); setPhone(v.replace(/\D/g, '').slice(0, cc === '+91' ? 10 : 15)); if (errors.phone) setErrors((c) => ({ ...c, phone: '' })); if (phoneOtp.challenge) void phoneOtp.reset(); }} />
                      ) : (
                        <TextInput accessibilityLabel="Email address" autoComplete="email" value={email} placeholder="Enter Email Address" placeholderTextColor={Colors.textLight} autoCapitalize="none" keyboardType="email-address" style={s.idInput}
                          onChangeText={(v) => { setNotice(null); setRegisteredEmail(''); setEmail(v); if (errors.email) setErrors((c) => ({ ...c, email: '' })); }} />
                      )}
                    </View>
                    {(mode === 'phone' || !email.trim()) && ccOpen ? (
                      <View style={s.ccList}>
                        {COUNTRIES.map((x) => (
                          <TouchableOpacity key={x.n} accessibilityRole="button" onPress={() => { setCc(x.c); setCcOpen(false); setPhone((d) => d.slice(0, x.c === '+91' ? 10 : 15)); }} style={s.ccItem}>
                            <View style={s.ccItemLeft}><View style={s.flag}>{x.f.map((col, i) => <View key={i} style={{ flex: 1, backgroundColor: col }} />)}</View><Text style={s.ccItemText}>{x.n}</Text></View>
                            <Text style={s.ccItemCode}>{x.c}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}
                  </>
                    {(mode === 'phone' ? errors.phone : errors.email) ? <Text accessibilityRole="alert" style={s.err}>{mode === 'phone' ? errors.phone : errors.email}</Text> : null}
                    {mode === 'email' ? (
                      <>
                        <View style={s.pwWrap}>
                          <TextInput accessibilityLabel="Password" autoComplete="new-password" value={password} placeholder="Create a Password (min 8 characters)" placeholderTextColor={Colors.textLight} autoCapitalize="none" secureTextEntry={!showPassword} onChangeText={(v) => { setPassword(v); if (errors.password) setErrors((c) => ({ ...c, password: '' })); }} style={s.pwInput} />
                          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Show password" onPress={() => setShowPassword((x) => !x)} style={s.eye}><Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textLight} /></TouchableOpacity>
                        </View>
                        {errors.password ? <Text accessibilityRole="alert" style={s.err}>{errors.password}</Text> : null}
                      </>
                    ) : null}
                    {mode === 'phone' && Platform.OS === 'web' ? <View id="lemontrip-phone-recaptcha" style={s.recaptcha} /> : null}
                    {mode === 'phone' && phoneOtp.error ? <AuthNotice tone="error">{phoneOtp.error}</AuthNotice> : null}
                    {mode === 'phone' && phoneOtp.errorCode === 'PHONE_ACCOUNT_EXISTS' ? <AuthLink onPress={() => router.replace('/login')}>Sign in to your existing account</AuthLink> : null}
                    {mode === 'email' && notice ? <AuthNotice tone={notice.tone}>{notice.message}</AuthNotice> : null}
                  </>
                )}
                {mode === 'email' && registeredEmail ? (
                  <AuthButton
                    label="Continue to email sign in"
                    plain
                    onPress={() => router.replace({ pathname: '/login', params: { mode: 'email', registeredEmail } })}
                  />
                ) : (
                  <AuthButton label={label} plain muted={muted} loading={busy} onPress={() => void validateAndSignup()} />
                )}
                {!verifying ? (
                  <>
                    <TouchableOpacity accessibilityRole="button" onPress={() => { setMode(mode === 'email' ? 'phone' : 'email'); setCcOpen(false); setNotice(null); setErrors({ name: '', email: '', phone: '', password: '' }); if (phoneOtp.challenge) void phoneOtp.reset(); }} style={s.modeLink}><Text style={s.modeLinkText}>{mode === 'email' ? 'Sign up with Mobile' : 'Sign up with Email'}</Text></TouchableOpacity>
                    <AuthDivider />
                    <View style={s.icons}><GoogleAuthButton compact label="Sign up with Google" onSuccess={async (idToken) => { await login(await loginWithGoogle(idToken, 'signup')); router.replace('/(tabs)/home'); }} /></View>
                    <AuthLegalLinks onTerms={() => router.push('/terms' as Href)} onPrivacy={() => router.push('/privacy' as Href)} />
                    <AuthSwitch prompt="Already have an account?" action="Log in" onPress={() => router.replace('/login')} />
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
  scroll: { flexGrow: 1, paddingBottom: 140 },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20 },
  close: { width: 44, height: 44, marginTop: 10, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Lato-Bold', fontSize: 21, color: Colors.textDark, textAlign: 'center', marginTop: 40 },
  sub: { fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textLight, textAlign: 'center', marginBottom: 16 },
  form: { marginTop: 32 },
  input: { minHeight: 54, borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 14, fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark, marginBottom: 14 },
  inputErr: { borderColor: '#D64545' },
  pwWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: '#FFFFFF', marginBottom: 14 },
  pwInput: { flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark },
  eye: { paddingHorizontal: 14, height: 54, alignItems: 'center', justifyContent: 'center' },
  err: { fontFamily: 'Lato-Regular', fontSize: 12, color: '#D64545', marginTop: -8, marginBottom: 12 },
  resend: { fontFamily: 'Lato-Bold', fontSize: 14, color: GREEN, marginBottom: 14 },
  resendOff: { color: Colors.textLight },
  recaptcha: { minHeight: 0, alignItems: 'flex-start', marginBottom: 0 },
  icons: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16 },
  idWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: GREEN, borderRadius: 12, backgroundColor: '#FFFFFF', marginBottom: 14 },
  idInput: { flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark },
  cc: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 10, height: 54, borderRightWidth: 1, borderRightColor: '#E1E6E3' },
  flag: { width: 28, height: 20, borderRadius: 2, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  ccItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ccText: { fontFamily: 'Lato-Bold', fontSize: 14, color: Colors.textDark },
  ccList: { marginTop: -8, marginBottom: 14, borderWidth: 1, borderColor: '#E1E6E3', borderRadius: 12, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  ccItem: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F2F1' },
  ccItemText: { fontFamily: 'Lato-Regular', fontSize: 14, color: Colors.textDark },
  ccItemCode: { fontFamily: 'Lato-Bold', fontSize: 14, color: GREEN },
  modeLink: { alignSelf: 'center', paddingVertical: 14, marginTop: 4 },
  modeLinkText: { fontFamily: 'Lato-Bold', fontSize: 14, color: GREEN },
});