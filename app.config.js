// The default remains the shipping configuration in app.json. The internal QA
// variant is deliberately a separate app and a read-only preview client.
const PREVIEW_ORIGIN = /^https:\/\/curva-[a-z0-9]{9}-curva3\.vercel\.app$/;
module.exports = ({ config }) => {
  const variant = process.env.CURVA_BUILD_VARIANT || 'production';
  const profile = process.env.EAS_BUILD_PROFILE;
  if (!['production', 'qa'].includes(variant) || (profile === 'qa' && variant !== 'qa') || (profile === 'production' && variant !== 'production')) {
    throw new Error('Curva build profile and variant must agree.');
  }
  if (variant === 'production') {
    if (config.extra?.environment !== 'production' || config.extra?.apiUrl !== 'https://joincurva.com') throw new Error('Production must target the canonical Curva backend.');
    return config;
  }
  const origin = process.env.CURVA_QA_API_URL?.trim();
  if (!origin || !PREVIEW_ORIGIN.test(origin)) throw new Error('QA requires an explicit immutable Curva Preview origin, never production, a branch alias, or a URL containing credentials.');
  return {
    ...config,
    name: 'Curva QA',
    scheme: 'curva-qa',
    ios: { ...config.ios, bundleIdentifier: 'com.joincurva.curva.qa', associatedDomains: [], usesAppleSignIn: false },
    extra: { ...config.extra, environment: 'qa', apiUrl: origin, pushDeliveryEnabled: false, appleSignIn: false, qaReadOnly: true },
    plugins: (config.plugins || []).filter(plugin => (Array.isArray(plugin) ? plugin[0] : plugin) !== 'expo-apple-authentication'),
  };
};
