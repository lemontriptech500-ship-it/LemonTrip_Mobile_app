/* global __dirname */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Render the existing screen handlers with local hook state and a simulated router.
function screen(name, params = {}, api = {}) {
  const state = [];
  let index;
  const stack = ['/home', '/' + name];
  const router = {
    replace: route => { stack[stack.length - 1] = route; },
    canGoBack: () => stack.length > 1,
    back: () => stack.pop(),
  };
  const jsx = (tag, props) => ({ tag, props });
  const modules = {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    react: {
      useState(initial) {
        const i = index++;
        if (!(i in state)) state[i] = initial;
        return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value; }];
      },
      useEffect() {},
      useRef: current => ({ current }),
    },
    'react-native': { StyleSheet: { create: styles => styles }, Platform: { OS: 'android' } },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
    'expo-router': { router, useLocalSearchParams: () => params },
    '@/utils/intl': { useAppLanguage() {} },
    '@/constants/colors': { Colors: {} },
    '@/utils/useFirebasePhoneOtp': { useFirebasePhoneOtp: () => ({}) },
    '@/utils/usePhoneNumberHint': { usePhoneNumberHint() {} },
    '@/utils/authApi': api,
    '@/utils/authStore': { login: async () => {} },
  };
  const source = fs.readFileSync(path.join(__dirname, '../src/app', name + '.tsx'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
  } });
  const exports = {};
  new Function('exports', 'require', outputText)(exports, key => modules[key] || {});
  function find(label) {
    index = 0;
    function visit(node) {
      if (Array.isArray(node)) return node.map(visit).find(Boolean);
      const props = node?.props;
      if (!props) return;
      if (props.label === label || props.accessibilityLabel === label || props.children?.props?.children === label) return props;
      return visit(props.children);
    }
    return visit(exports.default());
  }
  return { find, stack };
}

test('email signup replaces the completed form with editable email and an empty password', async () => {
  const email = 'traveller+test@example.test';
  const signup = screen('signup', {}, { signupWithEmail: async () => ({ message: 'Check your inbox' }) });
  signup.find('Sign up with Email').onPress();
  signup.find('Full name').onChangeText('Test Traveller');
  signup.find('Email address').onChangeText(' ' + email + ' ');
  signup.find('Password').onChangeText('signup-only-fixture');
  signup.find('CREATE ACCOUNT').onPress();
  await Promise.resolve();
  assert.equal(signup.find('Password').value, '');
  signup.find('Continue to email sign in').onPress();
  assert.deepEqual(signup.stack, ['/home', { pathname: '/login', params: { mode: 'email', registeredEmail: email } }]);
  const login = screen('login', signup.stack[1].params);
  assert.equal(login.find('Email address').value, email);
  assert.equal(login.find('Password').value, '');
  login.find('Password').onChangeText('entered-again');
  login.find('Email address').onChangeText('changed@example.test');
  assert.equal(login.find('Email address').value, 'changed@example.test');
  assert.equal(login.find('Password').value, '');
  login.find('Close').onPress();
  assert.deepEqual(login.stack, ['/home']);
});

test('pending login stays blocked and resends using the newly entered password', async () => {
  const email = 'pending@example.test';
  let resend;
  const login = screen('login', { mode: 'email', registeredEmail: email }, {
    loginWithEmail: async () => { throw Object.assign(new Error('Pending'), { code: 'EMAIL_NOT_VERIFIED' }); },
    resendVerificationEmail: async (...args) => { resend = args; return { message: 'Sent' }; },
  });
  login.find('Password').onChangeText('new-entry');
  login.find('LOG IN').onPress();
  await Promise.resolve();
  assert.equal(login.stack.at(-1), '/login');
  login.find('Resend verification email').onPress();
  assert.deepEqual(resend, [email, 'new-entry']);
});

test('normal login remains phone-first and ordinary email login retains its two steps', () => {
  assert.ok(screen('login').find('Mobile number'));
  const emailLogin = screen('login', { mode: 'email' });
  assert.equal(emailLogin.find('Email address').value, '');
  assert.equal(emailLogin.find('Password'), undefined);
});