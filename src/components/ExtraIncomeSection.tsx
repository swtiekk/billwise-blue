import React, { useCallback, useEffect, useState } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react-native";
import { C, fmt } from "../theme";
import { Text } from "../ui/Text";
import { Group, GroupRow, Note, PillButton, SectionLabel } from "./Grouped";
import { Field, Btn, FL } from "./Atoms";
import { Sheet } from "./Sheet";
import type { DraftEarner } from "../context/SetupContext";
import { errorMessage } from "../api/client";
import {
  EXTRA_INCOME_TYPES,
  addExtraIncome,
  deleteExtraIncome,
  listExtraIncome,
  updateExtraIncome,
  type ExtraIncomeItem,
  type ExtraIncomeList,
} from "../api/extraIncome";
import { formatShort, fromISO, toISO, MONTHS_SHORT } from "../utils/dates";

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dateLabel = (iso: string) => {
  const d = fromISO(iso);
  const today = toISO(new Date());
  return `${iso === today ? "Today, " : `${WEEKDAYS_SHORT[d.getDay()]}, `}${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};
const shiftDay = (iso: string, by: number) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + by);
  return toISO(d);
};

/**
 * Extra income (bonuses, 13th month pay, side income) on the Income and paydays edit screen.
 * Saved right away, separate from "Save changes". Counted only in the pay period it is received.
 * `onTotal` gets the total that counts this period, for the Combined income row.
 */
export function ExtraIncomeSection({ earners, onTotal }: { earners: DraftEarner[]; onTotal: (n: number) => void }) {
  const [data, setData] = useState<ExtraIncomeList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [earnerId, setEarnerId] = useState<number | null>(null);
  const [type, setType] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(toISO(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const apply = useCallback(
    (d: ExtraIncomeList) => {
      setData(d);
      onTotal(d.items.filter((x) => x.counted).reduce((s, x) => s + Number(x.amount), 0));
    },
    [onTotal]
  );

  useEffect(() => {
    listExtraIncome()
      .then(apply)
      .catch((e) => setLoadError(errorMessage(e)));
  }, [apply]);

  const saved = earners.filter((e) => e.serverId != null);

  const openSheet = (x?: ExtraIncomeItem) => {
    setEditId(x?.id ?? null);
    setEarnerId(x?.earner_id ?? (saved.length === 1 ? (saved[0].serverId as number) : null));
    setType(x?.income_type ?? "");
    setAmount(x ? String(Number(x.amount)) : "");
    setDate(x?.received_date ?? toISO(new Date()));
    setError(null);
    setOpen(true);
  };

  const save = async () => {
    if (busy) return;
    if (earnerId == null) return setError("Choose who received it.");
    if (!type) return setError("Choose what kind of income it is.");
    const n = Number(amount);
    if (!amount || !Number.isFinite(n) || n <= 0) return setError("Enter the amount.");
    setBusy(true);
    setError(null);
    try {
      const body = { earner_id: earnerId, income_type: type, amount: n, received_date: date };
      apply(editId != null ? await updateExtraIncome(editId, body) : await addExtraIncome(body));
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (editId == null || busy) return;
    setBusy(true);
    try {
      apply(await deleteExtraIncome(editId));
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const items = data?.items ?? [];

  return (
    <>
      <SectionLabel>Extra income (optional)</SectionLabel>
      {items.length > 0 ? (
        <Group>
          {items.map((x, i) => (
            <GroupRow
              key={x.id}
              title={x.income_type}
              sub={`${x.earner_name.split(" ")[0]} · ${formatShort(x.received_date)}${x.counted ? "" : " · not this pay period"}`}
              onPress={() => openSheet(x)}
              last={i === items.length - 1}
              right={
                <Text style={[styles.amount, !x.counted && { color: C.muted }]}>+{fmt(Number(x.amount))}</Text>
              }
            />
          ))}
        </Group>
      ) : null}
      <PillButton icon={<Plus size={18} color={C.primary} strokeWidth={2.4} />} label="Add extra income" onPress={() => openSheet()} />
      <Note>
        {loadError
          ? `Couldn't load extra income. ${loadError}`
          : "Bonuses or side income you get once. It only counts if you get it within the current pay period, before the next payday. Saved right away."}
      </Note>

      <Sheet visible={open} onClose={() => setOpen(false)} title={editId != null ? "Edit extra income" : "Add extra income"}>
        <FL required>Who received it</FL>
        <View style={styles.chips}>
          {saved.map((e) => (
            <Chip
              key={e.id}
              label={e.firstName}
              on={e.serverId === earnerId}
              onPress={() => setEarnerId(e.serverId as number)}
            />
          ))}
        </View>

        <FL required>What is it</FL>
        <View style={styles.chips}>
          {EXTRA_INCOME_TYPES.map((t) => (
            <Chip key={t} label={t} on={t === type} onPress={() => setType(t)} />
          ))}
        </View>

        <Field
          label="Amount (₱)"
          value={amount}
          onChange={(v) => setAmount(v.replace(/[^0-9.]/g, ""))}
          placeholder="16000"
          keyboardType="numeric"
          required
        />

        <FL required>Date received</FL>
        <View style={styles.dateRow}>
          <Pressable onPress={() => setDate((d) => shiftDay(d, -1))} hitSlop={8} accessibilityLabel="Previous day" style={styles.dateBtn}>
            <ChevronLeft size={20} color={C.primary} strokeWidth={2.2} />
          </Pressable>
          <Text style={styles.dateText}>{dateLabel(date)}</Text>
          <Pressable onPress={() => setDate((d) => shiftDay(d, 1))} hitSlop={8} accessibilityLabel="Next day" style={styles.dateBtn}>
            <ChevronRight size={20} color={C.primary} strokeWidth={2.2} />
          </Pressable>
        </View>
        <Text style={styles.reqNote}>
          Fields marked <Text style={styles.reqStar}>*</Text> are required.
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Btn onPress={save}>{busy ? "Saving…" : "Save"}</Btn>
        {editId != null ? (
          <Pressable onPress={remove} style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.7 }]}>
            <Trash2 size={18} color={C.red} strokeWidth={2} />
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        ) : null}
      </Sheet>
    </>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && { opacity: 0.85 }]}
    >
      <Text style={[styles.chipText, on && { color: "#FFF" }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  amount: { fontSize: 15, fontWeight: "800", color: "#0B8F6A" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, backgroundColor: C.surface, borderWidth: 1.5, borderColor: "#D3E1FA" },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: C.sub },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderColor: "#D3E1FA",
    borderRadius: 14,
    paddingHorizontal: 6,
    height: 48,
    marginBottom: 10,
  },
  dateBtn: { padding: 8 },
  dateText: { fontSize: 15, fontWeight: "600", color: C.text },
  reqNote: { fontSize: 12, color: C.muted, marginBottom: 10 },
  reqStar: { color: C.red, fontWeight: "700" },
  error: { color: C.red, fontSize: 13, marginBottom: 10 },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14 },
  deleteText: { color: C.red, fontSize: 15, fontWeight: "600" },
});
