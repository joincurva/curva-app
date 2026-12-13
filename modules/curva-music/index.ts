import { requireOptionalNativeModule } from "expo";

type CurvaMusicNative = { requestUserToken(developerToken: string): Promise<string> };

// Optional so the app still opens where the native part is missing (Expo Go, older builds).
const native = requireOptionalNativeModule<CurvaMusicNative>("CurvaMusic");

export const appleMusicAvailable = () => Boolean(native);

export async function requestAppleMusicUserToken(developerToken: string) {
  if (!native) throw new Error("Apple Music isn't available in this version of Curva.");
  return native.requestUserToken(developerToken);
}
