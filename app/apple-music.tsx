import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Body, Button, Card, Heading, Screen, State, Title } from "../components/ui";
import { getPresales, request } from "../lib/api";
import { followKey, useFollows } from "../lib/follows";
import { useSession } from "../lib/session";
import { brand, colors, space } from "../lib/theme";
import { requestAppleMusicUserToken } from "../modules/curva-music";
import { reportStep } from "../lib/install";

type Found = { name: string; hasSale: boolean };

// Apple Music returns the library in pages; read at most five (500 artists).
async function libraryArtists(developerToken: string, userToken: string) {
  const names: string[] = [];
  let path: string | undefined = "/v1/me/library/artists?limit=100";
  for (let page = 0; path && page < 5; page += 1) {
    const response = await fetch(`https://api.music.apple.com${path}`, {
      headers: { Authorization: `Bearer ${developerToken}`, "Music-User-Token": userToken },
    });
    if (!response.ok) throw new Error("library");
    const body = (await response.json()) as { data?: { attributes?: { name?: unknown } }[]; next?: unknown };
    for (const item of body.data ?? []) {
      const name = typeof item?.attributes?.name === "string" ? item.attributes.name.replace(/\s+/g, " ").trim() : "";
      if (name.length >= 2) names.push(name);
    }
    path = typeof body.next === "string" && body.next.startsWith("/v1/") ? body.next : undefined;
  }
  return [...new Map(names.map((n) => [followKey(n), n])).values()];
}

export default function AppleMusicScreen() {
  const { session } = useSession();
  const { follows, follow } = useFollows();
  const [status, setStatus] = useState<"idle" | "connecting" | "found" | "saving" | "done">("idle");
  const [error, setError] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    void reportStep("apple_music_opened");
  }, []);

  const connect = async () => {
    if (!session) return router.push("/auth");
    setStatus("connecting");
    setError("");
    try {
      const { token } = await request<{ token: string }>("/api/apple-music/token", {}, session.token);
      const userToken = await requestAppleMusicUserToken(token);
      const [names, presales] = await Promise.all([libraryArtists(token, userToken), getPresales().catch(() => undefined)]);
      const onSale = new Set((presales?.sales ?? []).filter((s) => s.kind !== "offer").map((s) => followKey(s.performer || s.title)));
      const following = new Set(follows.map((f) => f.name_key));
      const list = names
        .filter((n) => !following.has(followKey(n)))
        .map((name) => ({ name, hasSale: onSale.has(followKey(name)) }))
        .sort((a, b) => Number(b.hasSale) - Number(a.hasSale) || a.name.localeCompare(b.name))
        .slice(0, 80);
      setFound(list);
      setPicked(new Set(list.filter((f) => f.hasSale).map((f) => f.name)));
      setStatus("found");
      void reportStep("apple_music_connected");
    } catch (x) {
      setStatus("idle");
      setError(
        x instanceof Error && /not allowed/i.test(x.message)
          ? "Apple Music access is off. Turn it on in Settings, Curva, Media & Apple Music, then try again."
          : "Couldn't connect to Apple Music. Check that you allowed access, then try again.",
      );
    }
  };

  const save = async () => {
    setStatus("saving");
    let count = 0;
    for (const name of picked) {
      try {
        await follow(name, "artist");
        count += 1;
      } catch {
        // Keep going; one artist failing shouldn't stop the rest.
      }
    }
    setSaved(count);
    setStatus("done");
    if (count) void reportStep("apple_music_followed");
  };

  const toggle = (name: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <Title>Apple Music</Title>
        {status === "done" ? (
          <Card>
            <Heading>{saved ? `Following ${saved} artist${saved === 1 ? "" : "s"}` : "Nothing new to follow"}</Heading>
            <Body muted>Curva will remind you before every presale and on-sale for them, including dates announced later.</Body>
            <Button label="Done" onPress={() => router.back()} />
          </Card>
        ) : status === "found" || status === "saving" ? (
          <>
            <Body muted>
              {found.length
                ? `${found.filter((f) => f.hasSale).length} of these have a sale coming up and are selected. Tap any artist to add or remove them.`
                : "You already follow everyone in your library, or your library has no artists yet."}
            </Body>
            {found.map((f) => {
              const on = picked.has(f.name);
              return (
                <Pressable
                  key={f.name}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggle(f.name)}
                  style={[s.row, on && s.rowOn]}
                >
                  <Text style={s.name}>{f.name}</Text>
                  <Text style={s.tag}>{on ? "Following" : f.hasSale ? "Sale coming up" : "Follow"}</Text>
                </Pressable>
              );
            })}
            {found.length ? (
              <Button
                label={status === "saving" ? "Following…" : `Follow ${picked.size} artist${picked.size === 1 ? "" : "s"}`}
                disabled={status === "saving" || picked.size === 0}
                onPress={() => void save()}
              />
            ) : (
              <Button label="Done" onPress={() => router.back()} />
            )}
          </>
        ) : (
          <Card>
            <Heading>Follow the artists you already listen to</Heading>
            <Body muted>
              Curva reads the artist names in your Apple Music library once, so you can follow them in one tap. Curva doesn't keep your library and isn't affiliated with Apple.
            </Body>
            {error ? <State kind="error" message={error} /> : null}
            {status === "connecting" ? <State kind="loading" message="Connecting to Apple Music…" /> : null}
            <Button
              label={session ? "Connect Apple Music" : "Sign in to connect Apple Music"}
              disabled={status === "connecting"}
              onPress={() => void connect()}
            />
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: space.lg, gap: space.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowOn: { borderColor: brand.gold, backgroundColor: "rgba(255, 211, 107, 0.12)" },
  name: { color: colors.ink, fontFamily: "Manrope-Bold", fontSize: 16, flexShrink: 1, paddingRight: 12 },
  tag: { color: colors.muted, fontFamily: "Manrope-Bold", fontSize: 13 },
});
