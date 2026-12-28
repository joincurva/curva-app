import Constants from "expo-constants";
import { resolveRuntimeConfig, type RuntimeExtra } from "./runtime-config";
export const config = resolveRuntimeConfig(Constants.expoConfig?.extra as RuntimeExtra | undefined);
