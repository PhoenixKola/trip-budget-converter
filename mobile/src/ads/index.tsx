import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  BannerAd,
  BannerAdSize,
  TestIds
} from "react-native-google-mobile-ads";
import { useTheme } from "../theme";

const UNIT_ID = __DEV__ ? TestIds.BANNER : "ca-app-pub-2653462201538649/1914759305";

type AdMode = "none" | "allowed" | "nonPersonalized";

async function prepareAds(): Promise<AdMode> {
  let consentFailed = false;
  try {
    await AdsConsent.gatherConsent();
  } catch {
    consentFailed = true;
  }

  const info = await AdsConsent.getConsentInfo().catch(() => null);
  // A failed consent check (offline, or no message published in AdMob) falls back to non-personalized ads.
  const mode: AdMode = info?.canRequestAds ? "allowed" : consentFailed ? "nonPersonalized" : "none";
  if (mode !== "none") await mobileAds().initialize();
  return mode;
}

export function AdBanner({ hidden }: { hidden: boolean }) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = React.useState<AdMode>("none");
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    prepareAds()
      .then(setMode)
      .catch(() => {});
  }, []);

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: palette.card, paddingBottom: insets.bottom, paddingTop: loaded ? 6 : 0 },
        hidden && styles.hidden
      ]}
    >
      {mode !== "none" ? (
        <BannerAd
          unitId={UNIT_ID}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          requestOptions={{ requestNonPersonalizedAdsOnly: mode === "nonPersonalized" }}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => setLoaded(false)}
        />
      ) : null}
    </View>
  );
}

export async function adChoicesRequired(): Promise<boolean> {
  const info = await AdsConsent.getConsentInfo().catch(() => null);
  return info?.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
}

export function openAdChoices(): void {
  AdsConsent.showPrivacyOptionsForm().catch(() => {});
}

const styles = StyleSheet.create({
  bar: { alignItems: "center" },
  hidden: { display: "none" }
});
