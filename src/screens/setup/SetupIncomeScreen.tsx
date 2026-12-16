import React, { useState } from "react";
import { View, Pressable, ScrollView, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { C, fmt } from "../../theme";
import { Text } from "../../ui/Text";
import { AmountRow, Group, GroupRow, Note, PickerRow, RequiredNote, SectionLabel } from "../../components/Grouped";
import { SetupLayout } from "../../components/SetupLayout";
import { ExtraIncomeSection } from "../../components/ExtraIncomeSection";
import { ScreenLoading } from "../../components/ScreenLoading";
import { useSetup, combinedIncome } from "../../context/SetupContext";
import { useLoadDraft } from "../../hooks/useLoadDraft";
import { saveIncomeEdit } from "../../api/edit";
import { errorMessage } from "../../api/client";
import {
  DAY_OPTIONS,
  FREQUENCIES,
  PAYDAY_PRESETS,
  WEEKDAYS,
  dayFromLabel,
  dayLabel,
} from "../../constants/options";
import { nextPaydayISO, scheduleComplete } from "../../utils/payday";
import { formatLong, fromISO } from "../../utils/dates";
import type { RootStackParamList } from "../../navigation/routes";

type Props = NativeStackScreenProps<RootStackParamList, "SetupIncome" | "EditIncome">;

export default function SetupIncomeScreen({ navigation, route }: Props) {
  const edit = route.name === "EditIncome";
  const { draft, updateEarner } = useSetup();
  const { loading, error: loadError, reload } = useLoadDraft(edit);
  const [activeId, setActiveId] = useState<string | undefined>(draft.earners[0]?.id);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [customDays, setCustomDays] = useState<Record<string, boolean>>({});
  const [extraTotal, setExtraTotal] = useState(0); // extra income that counts this pay period (edit mode)

  const earner = draft.earners.find((e) => e.id === activeId) ?? draft.earners[0];
  const combined = combinedIncome(draft.earners);

  const next = async () => {
    if (saving) return;
    for (const e of draft.earners) {
      const amount = Number(e.income);
      if (e.income.trim() === "" || !Number.isFinite(amount) || amount < 0) {
        setActiveId(e.id);
        setError(`Enter how much ${e.firstName} receives each payday.`);
        return;
      }
      if (!scheduleComplete(e)) {
        setActiveId(e.id);
        setError(`Choose how often and which payday(s) for ${e.firstName}.`);
        return;
      }
    }
    setError(null);

    if (!edit) {
      navigation.navigate("SetupBills");
      return;
    }

    setSaving(true);
    try {
      await saveIncomeEdit(draft);
      navigation.goBack(); // back to Profile; the next screen that loads gets the updated results
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  if (edit && (loading || loadError)) {
    return <ScreenLoading error={loadError} onRetry={reload} onBack={() => navigation.goBack()} />;
  }

  const PRESET = PAYDAY_PRESETS[0];
  const PRESET_SHORT = "15th and end of month";
  const AMOUNT_LABEL: Record<string, string> = { Weekly: "Each week", "Twice a month": "Each payday", Monthly: "Each month" };

  return (
    <SetupLayout
      step={edit ? undefined : 2}
      title={edit ? "Income and paydays" : "How does money come in?"}
      subtitle={
        edit
          ? combined === 0
            ? "What each earner brings in, and when."
            : `Combined ${fmt(combined)}`
          : "How much does each earner bring in, and when?"
      }
      onBack={() => navigation.goBack()}
      onNext={next}
      nextLabel={edit ? (saving ? "Saving…" : "Save changes") : "Next"}
      error={error}
    >
      {/* which earner */}
      {draft.earners.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {draft.earners.map((e) => {
            const on = e.id === earner?.id;
            return (
              <Pressable key={e.id} onPress={() => setActiveId(e.id)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && { color: "#FFF" }]}>{e.firstName}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {earner
        ? (() => {
            const matchesPreset = earner.payday1 === PRESET.days[0] && earner.payday2 === PRESET.days[1];
            const custom = !!customDays[earner.id] || (earner.payday1 != null && !matchesPreset);
            const iso = nextPaydayISO(earner);
            return (
              <>
                <SectionLabel>{`${earner.firstName}'s pay`}</SectionLabel>
                <Group>
                  <PickerRow
                    required
                    label="How often"
                    value={earner.frequency || null}
                    options={FREQUENCIES}
                    onChange={(f) =>
                      f === earner.frequency
                        ? null
                        : updateEarner(earner.id, { frequency: f, paydayWeekday: null, payday1: null, payday2: null })
                    }
                  />
                  <AmountRow
                    required
                    label={AMOUNT_LABEL[earner.frequency] ?? "Each payday"}
                    value={earner.income}
                    onChange={(v) => updateEarner(earner.id, { income: v.replace(/[^0-9.]/g, "") })}
                  />

                  {earner.frequency === "Weekly" ? (
                    <PickerRow
                      required
                      label="Payday"
                      value={earner.paydayWeekday != null ? WEEKDAYS[earner.paydayWeekday] : null}
                      placeholder="Choose day"
                      options={WEEKDAYS}
                      onChange={(v) => updateEarner(earner.id, { paydayWeekday: WEEKDAYS.indexOf(v) })}
                      last={!iso}
                    />
                  ) : null}

                  {earner.frequency === "Monthly" ? (
                    <PickerRow
                      required
                      label="Payday"
                      value={earner.payday1 ? dayLabel(earner.payday1) : null}
                      placeholder="Choose day"
                      options={DAY_OPTIONS}
                      onChange={(v) => updateEarner(earner.id, { payday1: dayFromLabel(v) })}
                      last={!iso}
                    />
                  ) : null}

                  {earner.frequency === "Twice a month" ? (
                    <>
                      <PickerRow
                        required
                        label="Paydays"
                        value={custom ? "Other days" : matchesPreset ? PRESET.label : null}
                        placeholder="Choose days"
                        options={[PRESET.label, "Other days"]}
                        display={(v) => (v === PRESET.label ? PRESET_SHORT : v)}
                        onChange={(v) => {
                          if (v === "Other days") {
                            setCustomDays((c) => ({ ...c, [earner.id]: true }));
                          } else {
                            setCustomDays((c) => ({ ...c, [earner.id]: false }));
                            updateEarner(earner.id, { payday1: PRESET.days[0], payday2: PRESET.days[1] });
                          }
                        }}
                        last={!custom && !iso}
                      />
                      {custom ? (
                        <>
                          <PickerRow
                            required
                            label="First payday"
                            value={earner.payday1 ? dayLabel(earner.payday1) : null}
                            placeholder="Choose day"
                            options={DAY_OPTIONS}
                            onChange={(v) => updateEarner(earner.id, { payday1: dayFromLabel(v) })}
                          />
                          <PickerRow
                            required
                            label="Second payday"
                            value={earner.payday2 ? dayLabel(earner.payday2) : null}
                            placeholder="Choose day"
                            options={DAY_OPTIONS}
                            onChange={(v) => updateEarner(earner.id, { payday2: dayFromLabel(v) })}
                            last={!iso}
                          />
                        </>
                      ) : null}
                    </>
                  ) : null}

                  {iso ? (
                    <GroupRow
                      last
                      title="Next payday"
                      right={
                        <Text style={styles.nextPay}>
                          {WEEKDAYS[(fromISO(iso).getDay() + 6) % 7].slice(0, 3)}, {formatLong(iso)}
                        </Text>
                      }
                    />
                  ) : null}
                </Group>
                <Note>
                  {earner.frequency === "Twice a month"
                    ? "Enter the exact take-home pay for one payday: ₱32,000 a month paid twice is ₱16,000 each payday. Some offices pay on other days, like the 12th and 27th. "
                    : ""}
                  {earner.frequency !== "Weekly" ? "If a payday falls on a weekend or a holiday, we count the working day before." : "If a payday falls on a holiday, we count the working day before."}
                </Note>
              </>
            );
          })()
        : null}

      {edit ? <ExtraIncomeSection earners={draft.earners} onTotal={setExtraTotal} /> : null}

      <RequiredNote />

      {/* everyone together */}
      <SectionLabel>All earners</SectionLabel>
      <Group>
        <GroupRow
          last
          title="Combined income"
          sub={extraTotal > 0 ? `This pay period, with ${fmt(extraTotal)} extra` : "Per pay period"}
          right={<Text style={styles.combined}>{combined + extraTotal === 0 ? "—" : fmt(combined + extraTotal)}</Text>}
        />
      </Group>
    </SetupLayout>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 99, backgroundColor: C.surface, borderWidth: 1.5, borderColor: "#D3E1FA" },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: C.sub },
  nextPay: { fontSize: 15, fontWeight: "700", color: C.primary },
  combined: { fontSize: 15, fontWeight: "800", color: C.text },
});
