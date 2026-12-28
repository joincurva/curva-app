import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reminderState, reminderStates, confirmedReminder } from "../lib/reminder-state.ts";
import { freshReminderReturn, exactSale } from "../lib/reminder-return-rules.ts";

const row = { id: "saved-id", provider: "ticketmaster", provider_event_id: "event-one", lifecycle_state: "SAVED", reminders_enabled: true };
test("persisted opt-out, unsupported state, and old backend cannot claim reminder enabled", () => {
  assert.equal(reminderState(row), "on");
  assert.equal(reminderState({ ...row, reminders_enabled: false }), "off");
  assert.equal(reminderState({ ...row, lifecycle_state: "MARKED_GOING" }), "not-watching");
  assert.equal(reminderState({ ...row, lifecycle_state: "COMPLETED" }), "not-watching");
  assert.equal(reminderState({ ...row, reminders_enabled: undefined }), undefined);
  assert.equal(reminderState({ ...row, provider: "other" }), undefined);
  assert.equal(reminderState({ ...row, lifecycle_state: "DISCOVERED" }), undefined);
  assert.deepEqual(reminderStates([row, { ...row, id: "2", provider_event_id: "event-two", reminders_enabled: false }, { ...row, id: "3", provider_event_id: "event-three", lifecycle_state: "MARKED_GOING" }]), { "event-one": "on", "event-two": "off", "event-three": "not-watching" });
});
test("both confirmed POST and readback of the exact event must agree before success", () => {
  const response = { id: row.id, remindersEnabled: true };
  assert.equal(confirmedReminder(response, [row], "event-one"), "on");
  assert.equal(confirmedReminder({ id: row.id }, [row], "event-one"), undefined);
  assert.equal(confirmedReminder(response, [], "event-one"), undefined);
  assert.equal(confirmedReminder(response, [row], "event-other"), undefined);
  assert.equal(confirmedReminder({ id: "different", remindersEnabled: true }, [row], "event-one"), undefined);
  assert.equal(confirmedReminder(response, [{ ...row, reminders_enabled: false }], "event-one"), "off");
  assert.equal(confirmedReminder(response, [{ ...row, lifecycle_state: "PURCHASE_CONFIRMED" }], "event-one"), "not-watching");
  assert.equal(confirmedReminder({ id: row.id, remindersEnabled: false }, [row], "event-one"), "off");
});
const now = Date.parse("2026-12-26T17:00:00Z");
const intent = { saleKey: "sale-two", title: "Inter Miami", eventId: "event-two", savedAt: now - 1000 };
test("secure return is a recent finite identity, not a URL or automatic write", () => {
  assert.deepEqual(freshReminderReturn(JSON.stringify(intent), now), intent);
  for (const bad of [null, "{", "[]", JSON.stringify({ ...intent, eventId: "" }), JSON.stringify({ ...intent, saleKey: null }), JSON.stringify({ ...intent, savedAt: now+1 }), JSON.stringify({ ...intent, savedAt: now-31*60_000 }), JSON.stringify({ ...intent, eventId: "a".repeat(161) })]) {
    assert.equal(freshReminderReturn(bad, now), undefined, String(bad));
  }
  assert.deepEqual(freshReminderReturn(JSON.stringify({...intent, url:"https://untrusted.example", token:"not-stored"}), now), intent);
});
test("exact event and sale key required, never silently fall back to first listing", () => {
  const first = { key: "sale-one", dates: [{ id: "event-one" }] };
  const second = { key: "sale-two", dates: [{ id: "event-two" }, { id: "event-three" }] };
  assert.equal(exactSale([first, second], "sale-two", "event-two"), second);
  assert.equal(exactSale([first, second], "sale-two", "event-one"), undefined);
  assert.equal(exactSale([first, second], "sale-three", "event-two"), undefined);
  assert.equal(exactSale([first, second], undefined), undefined);
  assert.equal(exactSale([first, second], "sale-one"), first);
});
test("native screens use one owner-scoped read and exact post-auth confirmation, no silent subscription", () => {
  const read = p => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  const hook = read("lib/remind.ts");
  const list = read("app/(tabs)/presales.tsx");
  const detail = read("app/sale/[key].tsx");
  const api = read("lib/api.ts");
  assert.match(api, /reminderIntent: "enable"/);
  assert.match(hook, /await saveSaleReminder[\s\S]*await getMyEvents[\s\S]*confirmedReminder/);
  assert.match(hook, /persisted !== "on"/);
  assert.match(hook, /useFocusEffect\(refresh\)/);
  assert.match(hook, /currentOwner.current !== owner/);
  assert.match(hook, /push\?\.status === "on"/);
  assert.match(hook, /delivery isn't confirmed yet/);
  assert.match(hook, /rememberReminderReturn\(\{ saleKey: sale.key, title: sale.title, eventId: date.id/);
  assert.equal((list.match(/useReminders\(\)/g) ?? []).length, 1);
  assert.match(list, /<Window sale=\{item\} reminders=\{reminders\}/);
  assert.match(detail, /exactSale\(r.sales, params.key, params.confirmEventId\)/);
  assert.doesNotMatch(detail, /\?\? r.sales\[0\]/);
  assert.match(detail, /Confirm reminders/);
  assert.match(detail, /!open \? <View style=\{s.actions\}>/);
  for (const path of ["app/auth.tsx","app/auth/native.tsx"]) {
    const auth = read(path);
    assert.match(auth, /await takeReminderReturn\(\)/);
    assert.match(auth, /confirmEventId: pendingReminder.eventId/);
    assert.doesNotMatch(auth, /saveSaleReminder/);
  }
  assert.match(read("lib/reminder-return.ts"), /SecureStore/);
  assert.match(read("app/auth.tsx"), /void clearReminderReturn\(\)/);
  assert.match(read("components/follow-button.tsx"), /await clearReminderReturn\(\)/);
});
