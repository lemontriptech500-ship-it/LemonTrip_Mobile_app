import type { FirebasePhoneChallenge } from './firebasePhoneShared';

export { firebasePhoneError } from './firebasePhoneShared';
export type { FirebasePhoneChallenge } from './firebasePhoneShared';

function nativeAuth() {
  try {
    return require('@react-native-firebase/auth');
  } catch {
    throw new Error('FIREBASE_NATIVE_MODULE_MISSING');
  }
}

export async function resetFirebasePhoneCode() {}

export async function signOutFirebasePhoneUser() {
  const { getAuth, signOut } = nativeAuth();
  await signOut(getAuth());
}

export async function sendFirebasePhoneCode(phone: string): Promise<FirebasePhoneChallenge> {
  const { getAuth, verifyPhoneNumber, PhoneAuthProvider, signInWithCredential } = nativeAuth();
  const auth = getAuth();
  let autoCode: string | null = null;
  let autoListener: ((code: string) => void) | null = null;

  // verifyPhoneNumber (unlike signInWithPhoneNumber) reports the SMS code when Android reads it automatically.
  const verificationId = await new Promise<string>((resolve, reject) => {
    let settled = false;
    const done = (id: string) => { if (!settled) { settled = true; resolve(id); } };
    const fail = (error: unknown) => { if (!settled) { settled = true; reject(error); } };
    verifyPhoneNumber(auth, phone, 60, false).on(
      'state_changed',
      (snapshot: { state: string; verificationId?: string; code?: string | null; error?: unknown }) => {
        if (snapshot.state === 'sent' && snapshot.verificationId) done(snapshot.verificationId);
        else if (snapshot.state === 'verified') {
          if (snapshot.verificationId) done(snapshot.verificationId);
          if (snapshot.code) { autoCode = snapshot.code; autoListener?.(snapshot.code); }
        } else if (snapshot.state === 'error') fail(snapshot.error ?? new Error('FIREBASE_VERIFY_FAILED'));
      },
      (error: unknown) => fail(error),
    );
  });

  return {
    confirm: async (code) => {
      const result = await signInWithCredential(auth, PhoneAuthProvider.credential(verificationId, code));
      if (!result?.user) throw new Error('FIREBASE_CREDENTIAL_MISSING');
      return result.user.getIdToken(true);
    },
    onAutoCode: (listener) => {
      autoListener = listener;
      if (autoCode) listener(autoCode);
    },
  };
}