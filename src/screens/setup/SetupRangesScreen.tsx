import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { Bus, UtensilsCrossed } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { C, fmt } from "../../theme";
import { Text } from "../../ui/Text";
import { AmountRow, Group, GroupRow, Note, PickerRow, RequiredNote, RowBadge, SectionLabel } from "../../components/Grouped";
import { EXPENSE_PERIODS, toPerDay, type ExpensePeriod } from "../../constants/options";
import { SetupLayout } from "../../components/SetupLayout";
import { ScreenLoading } from "../../components/ScreenLoading";
import { useSetup, combinedIncome } from "../../context/SetupContext";
import { useSession } from "../../context/SessionContext";
import { useLoadDraft } from "../../hooks/useLoadDraft";
import { buildSetupPayload, submitSetup } from "../../api/setup";
import { saveRangesEdit } from "../../api/edit";
import { errorMessage } from "../../api/client";
import { monthYear } from "../../utils/dates";
import { nextPaydayISO } from "../../utils/payday";
import type { RootStackParamList } from "../../navigation/routes";

type Props = NativeStackScreenProps<RootStackParamList, "SetupRanges" | "EditRanges">;

const money = (v: string) => v.replace(/[^0-9.]/g, "");

export default function SetupRangesScreen({ navigation, route }: Props) {
  const edit = route.name === "EditRanges";
  const { draft, patch, reset } = useSetup();
  const { setUser } = useSession();
  const { loading: loadingDraft, error: loadError, reload } = useLoadDraft(edit);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const combined = combinedIncome(draft.earners);
  const firstPayday = draft.earners.map((e) => nextPaydayISO(e)).filter((d): d is string => !!d).sort()[0];

  const fail = (msg: string) => setError(msg);

  const submit = async () => {
    if (loading) return;

    // A bill's estimated cost is entered and edited in its own form (My billers), not here.
    if (draft.dailyFood === "" || !Number.isFinite(Number(draft.dailyFood))) return fail("Enter how much you spend on food.");
    if (draft.dailyTransport === "" || !Number.isFinite(Number(draft.dailyTransport))) return fail("Enter how much you spend on transportation.");

    setLoading(true);
    setError(null);
    try {
      if (edit) {
        await saveRangesEdit(draft);
        navigation.goBack(); // back to Profile
        return;
      } else {
        await submitSetup(buildSetupPayload(draft));
        reset();
        setUser((u) => (u ? { ...u, setupCompleted: true } : u));
      }
      // After the first setup: reset() so the back button can't return to these screens; Analysis then opens Home
      navigation.reset({ index: 0, routes: [{ name: "Analysis" }] });
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  };

  if (edit && (loadingDraft || loadError)) {
    return <ScreenLoading error={loadError} onRetry={reload} onBack={() => navigation.goBack()} />;
  }

  // Whatever period was chosen, the risk assessment uses the amount per day (week ÷ 7, month ÷ 30).
  const foodPerDay = toPerDay(Number(draft.dailyFood) || 0, draft.foodPeriod);
  const transportPerDay = toPerDay(Number(draft.dailyTransport) || 0, draft.transportPeriod);
  const perDay = foodPerDay + transportPerDay;
  const perDayHint = (amount: string, period: ExpensePeriod) =>
    period === "Per day" || !amount ? undefined : `About ${fmt(toPerDay(Number(amount) || 0, period))} a day`;

  return (
    <SetupLayout
      step={edit ? undefined : 4}
      title={edit ? "Daily costs" : "What do you spend on food and transport?"}
      subtitle={
        edit
          ? `${fmt(perDay)} a day`
          : "Enter it per day, per week or per month, whichever is easier. We work out the amount per day for you."
      }
      onBack={() => navigation.goBack()}
      onNext={submit}
      nextLabel={edit ? (loading ? "Saving…" : "Save changes") : loading ? "Submitting…" : "Submit setup"}
      error={error}
    >
      <SectionLabel>Food</SectionLabel>
      <Group>
        <AmountRow
          left={
            <RowBadge>
              <UtensilsCrossed size={18} color={C.primary} strokeWidth={1.8} />
            </RowBadge>
          }
          label="Food"
          value={draft.dailyFood}
          onChange={(v) => patch({ dailyFood: money(v) })}
          required
        />
        <PickerRow
          label="How often"
          value={draft.foodPeriod}
          options={[...EXPENSE_PERIODS]}
          onChange={(v) => patch({ foodPeriod: v as ExpensePeriod })}
          required
          last
        />
      </Group>
      {perDayHint(draft.dailyFood, draft.foodPeriod) ? <Note>{perDayHint(draft.dailyFood, draft.foodPeriod)}</Note> : null}

      <SectionLabel>Transport</SectionLabel>
      <Group>
        <AmountRow
          left={
            <RowBadge>
              <Bus size={18} color={C.primary} strokeWidth={1.8} />
            </RowBadge>
          }
          label="Transport"
          value={draft.dailyTransport}
          onChange={(v) => patch({ dailyTransport: money(v) })}
          required
        />
        <PickerRow
          label="How often"
          value={draft.transportPeriod}
          options={[...EXPENSE_PERIODS]}
          onChange={(v) => patch({ transportPeriod: v as ExpensePeriod })}
          required
          last
        />
      </Group>
      {perDayHint(draft.dailyTransport, draft.transportPeriod) ? (
        <Note>{perDayHint(draft.dailyTransport, draft.transportPeriod)}</Note>
      ) : null}
      <Note>
        Used to check whether your money lasts until payday. Everyday fare goes here; monthly transport bills (like a school
        service) go in My billers, with the other bill amounts. A week counts as 7 days and a month as 30 days.
      </Note>
      <RequiredNote />

      <SectionLabel>{firstPayday ? `Budget period · ${monthYear(firstPayday)}` : "Budget period"}</SectionLabel>
      <Group>
        <GroupRow
          last
          title="Combined income"
          sub="Per pay period, all earners"
          right={<Text style={styles.combined}>{combined === 0 ? "—" : fmt(combined)}</Text>}
        />
      </Group>
    </SetupLayout>
  );
}

const styles = StyleSheet.create({
  combined: { fontSize: 15, fontWeight: "800", color: C.text },
});
