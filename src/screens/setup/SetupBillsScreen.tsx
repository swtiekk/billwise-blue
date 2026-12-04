import React, { useEffect, useState } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { ScanLine, Plus, Trash2 } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { C, fmt } from "../../theme";
import { Text } from "../../ui/Text";
import { Group, GroupRow, Note, PillButton, RowBadge, SectionLabel } from "../../components/Grouped";
import { CategoryIcon } from "../../components/CategoryIcon";
import { SetupLayout } from "../../components/SetupLayout";
import { useSetup } from "../../context/SetupContext";
import { subscribeBill } from "../../navigation/billBus";
import { categoryFromText } from "../../api/bills";
import { dayLabel } from "../../constants/options";
import type { RootStackParamList } from "../../navigation/routes";

type Props = NativeStackScreenProps<RootStackParamList, "SetupBills">;

export default function SetupBillsScreen({ navigation }: Props) {
  const { draft, addBill, removeBill } = useSetup();
  const [error, setError] = useState<string | null>(null);

  // Bills confirmed in the Scan / Add Bill screens arrive here.
  useEffect(() => subscribeBill(addBill), [addBill]);

  const next = () => {
    if (draft.bills.length === 0) {
      setError("Add at least one bill to continue.");
      return;
    }
    setError(null);
    navigation.navigate("SetupRanges");
  };

  const amount = (b: (typeof draft.bills)[number]) =>
    (Number(b.min) === Number(b.max) ? fmt(Number(b.min)) : `${fmt(Number(b.min))} – ${fmt(Number(b.max))}`) +
    (b.isDaily ? " a day" : "");
  const when = (b: (typeof draft.bills)[number]) =>
    `${b.category}${b.isDaily ? " · daily cost" : b.reminderDay ? ` · every ${dayLabel(b.reminderDay)}` : ""}`;

  return (
    <SetupLayout
      step={3}
      title="What bills do you pay?"
      subtitle="Scan a bill or pick the biller, like CEPALCO or COWD."
      onBack={() => navigation.goBack()}
      onNext={next}
      error={error}
    >
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <PillButton icon={<ScanLine size={18} color={C.primary} strokeWidth={2} />} label="Scan a bill" onPress={() => navigation.navigate("ScanBill")} />
        </View>
        <View style={{ flex: 1 }}>
          <PillButton icon={<Plus size={18} color={C.primary} strokeWidth={2} />} label="Add a biller" onPress={() => navigation.navigate("AddBiller")} />
        </View>
      </View>

      <SectionLabel>{`Your bills (${draft.bills.length})`}</SectionLabel>
      <Group>
        {draft.bills.map((b, i) => (
          <GroupRow
            key={b.id}
            last={i === draft.bills.length - 1}
            left={
              <RowBadge>
                <CategoryIcon category={categoryFromText(`${b.category} ${b.name}`)} size={20} />
              </RowBadge>
            }
            title={b.name}
            sub={when(b)}
            right={
              <View style={styles.right}>
                <Text style={styles.amount}>{amount(b)}</Text>
                <Pressable onPress={() => removeBill(b.id)} hitSlop={10} accessibilityLabel={`Remove ${b.name}`}>
                  <Trash2 size={18} color={C.muted} strokeWidth={1.8} />
                </Pressable>
              </View>
            }
          />
        ))}
        {draft.bills.length === 0 ? <GroupRow last title="No bills yet" sub="Add each bill you pay every month." /> : null}
      </Group>
      <Note>Food and everyday fare come next, as daily costs.</Note>
    </SetupLayout>
  );
}

const styles = StyleSheet.create({
  right: { flexDirection: "row", alignItems: "center", gap: 12 },
  amount: { fontSize: 14, fontWeight: "700", color: C.text },
});
