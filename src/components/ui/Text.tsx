import { FontFamily, TextSize } from '@/constants/typography';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextInputProps, type TextProps } from 'react-native';
import { useAppLanguage } from '@/utils/intl';
import { translateCopy } from '@/i18n/translate';
import { Children, createContext, useContext, type ReactNode, type RefAttributes } from 'react';

export { TextSize };

/** App text styles map Inter/Manrope defaults or the Lato alias to the loaded face for their fontWeight. */
const INTER_BY_WEIGHT: Record<string, string> = { '100': 'Regular', '200': 'Regular', '300': 'Regular', '400': 'Regular', normal: 'Regular', '500': 'Medium', '600': 'SemiBold', '700': 'Bold', bold: 'Bold', '800': 'ExtraBold', '900': 'ExtraBold' };
const LATO_BY_WEIGHT: Record<string, string> = { '100': 'Regular', '200': 'Regular', '300': 'Regular', '400': 'Regular', normal: 'Regular', '500': 'Regular', '600': 'Bold', '700': 'Bold', bold: 'Bold', '800': 'Black', '900': 'Black' };
const LATO_BY_FAMILY: Record<string, string> = { 'Inter-Regular': 'Regular', 'Inter-Medium': 'Regular', 'Inter-SemiBold': 'Bold', 'Inter-Bold': 'Bold', 'Inter-ExtraBold': 'Black', 'Lato-Bold': 'Bold', 'Lato-Black': 'Black' };
const LatoContext = createContext(false);

export function LatoTextProvider({ children }: { children: ReactNode }) {
  return <LatoContext.Provider value>{children}</LatoContext.Provider>;
}

function fontStyle(style: unknown, forceLato = false) {
  const flat = StyleSheet.flatten(style as never) as { fontFamily?: string; fontWeight?: string | number } | undefined;
  const family = flat?.fontFamily;
  const weight = String(flat?.fontWeight ?? '400');
  if (forceLato) {
    return { fontFamily: `Lato-${LATO_BY_FAMILY[family ?? ''] ?? LATO_BY_WEIGHT[weight] ?? 'Regular'}`, fontWeight: 'normal' as const };
  }
  if (family === 'Lato' || family === 'Lato-Regular') return { fontFamily: `Lato-${LATO_BY_WEIGHT[weight] ?? 'Regular'}`, fontWeight: 'normal' as const };
  if (family && family !== 'Manrope' && family !== 'Inter') return undefined;
  return { fontFamily: `Inter-${INTER_BY_WEIGHT[weight] ?? 'Regular'}`, fontWeight: 'normal' as const };
}

function localizeChildren(children: ReactNode, language: string): ReactNode {
  if (typeof children === 'string') return translateCopy(children, language);
  if (Array.isArray(children) && children.every(child => child == null || typeof child === 'boolean' || typeof child === 'string' || typeof child === 'number')) {
    return translateCopy(children.filter(child => typeof child === 'string' || typeof child === 'number').join(''), language);
  }
  return Children.map(children, child => typeof child === 'string' ? translateCopy(child, language) : child);
}

/** App text defaults to the shared Inter family. Local styles may set size, color, and weight. */
export function Text({ style, ...props }: TextProps) {
  const language = useAppLanguage();
  const forceLato = useContext(LatoContext);
  const children = localizeChildren(props.children, language);
  const resolvedStyle = StyleSheet.flatten(style);
  const resolvedFont = language === 'Hindi' ? undefined : fontStyle(style, forceLato);
  const hindiStyle = language === 'Hindi' ? { fontFamily: FontFamily.hindi, lineHeight: Math.max(resolvedStyle?.lineHeight ?? 0, (resolvedStyle?.fontSize ?? TextSize.body) * 1.4) } : undefined;
  return <NativeText {...props} accessibilityLabel={props.accessibilityLabel && translateCopy(props.accessibilityLabel, language)} accessibilityHint={props.accessibilityHint && translateCopy(props.accessibilityHint, language)} style={[{ fontFamily: FontFamily.sans }, style, resolvedFont, hindiStyle]}>{children}</NativeText>;
}

/** Text inputs use the same family and body size as other app copy. */
export function TextInput({ style, ...props }: TextInputProps & RefAttributes<NativeTextInput>) {
  const language = useAppLanguage();
  const forceLato = useContext(LatoContext);
  return <NativeTextInput {...props} placeholder={props.placeholder && translateCopy(props.placeholder, language)} accessibilityLabel={props.accessibilityLabel && translateCopy(props.accessibilityLabel, language)} accessibilityHint={props.accessibilityHint && translateCopy(props.accessibilityHint, language)} style={[{ fontFamily: FontFamily.sans, fontSize: TextSize.body }, style, language !== 'Hindi' && fontStyle([{ fontFamily: FontFamily.sans }, style], forceLato), language === 'Hindi' && { fontFamily: FontFamily.hindi }]} />;
}