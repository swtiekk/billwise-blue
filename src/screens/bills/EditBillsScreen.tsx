import React, { useCallback, useEffect } from "react";
import { View, Pressable, ScrollView, RefreshControl, StyleSheet } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { ScanLine, Plus, ChevronRight } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { C, sh, fmt } from "../../theme";
import { Text } from "../../ui/Text";
import { Btn } from "../../components/Atoms";
import { CategoryIcon } from "../../components/CategoryIcon";
import { Piso } from "../../components/Piso";
import { ScreenHeader } from "../../components/ScreenHeader";
import { BottomAction } from "../../components/BottomAction";
import { FocusedStatusBar } from "../../components/FocusedStatusBar";
import { useBills } from "../../hooks/useBills";
import { BudgetBill, amountLabel } from "../../api/bills";
import { createSetupBill, updateSetupBill } from "../../api/edit";
import { errorMessage } from "../../api/client";
import { showMessage } from "../../utils/confirm";
import { subscribeBill } from "../../navigation/billBus";
import { BILL_CATEGORIES, END_OF_MONTH, dayLabel } from "../../constants/options";
import type { RootStackParamList } from "../../navigation/routes";
import { FadeIn, PressableScale } from "../../components/Motion";
import { SkeletonCard } from "../../components/SkeletonCard";

type Props = NativeStackScreenProps<RootStackParamList, "EditBills">;

const PRIORITY_COLOR = { High: C.red, Medium: C.amber, Low: C.sub } as const;
const DAYS_PER_MONTH = 30; // a daily cost is stored as its monthly equivalent (setup_views.py)

/** "Electricity · every 3rd" */
const whenText = (b: BudgetBill) => {
  const day = b.reminderDay ?? b.dueDay ?? (b.dueDate ? Number(b.dueDate.slice(8, 10)) : null);
  if (!day) return b.categoryDesc;
  return `${b.categoryDesc} · ${day === END_OF_MONTH ? "end of month" : `every ${dayLabel(day)}`}`;
};

/** Daily costs show the per-day amount, like the Bills tab. */
const amountText = (b: BudgetBill) =>
  b.isDaily ? `${fmt(Math.round((b.amountMin / DAYS_PER_MONTH) * 100) / 100)} a day` : amountLabel(b);

export default function EditBillsScreen({ navigation }: Props) {
  const { bills, loading, error, refresh } = useBills();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  // Bills confirmed in the Add Bill form / scanner arrive here and are saved right away.
  useEffect(
    () =>
      subscribeBill(async (b) => {
        try {
          if (b.id) await updateSetupBill(b.id, b);
          else await createSetupBill(b);
          await refresh();
        } catch (e) {
          showMessage("Couldn't save the bill", errorMessage(e));
        }
      }),
    [refresh]
  );

  const edit = (b: BudgetBill) =>
    navigation.navigate("BillForm", {
      edit: {
        id: b.id,
        name: b.name,
        category: BILL_CATEGORIES.includes(b.categoryDesc) ? b.categoryDesc : "Others",
        dueDay: b.dueDay ?? (b.dueDate ? Number(b.dueDate.slice(8, 10)) : 1),
        graceDays: b.graceDays,
        hasPenalty: b.hasPenalty,
        billerId: b.billerId,
        reminderDay: b.reminderDay,
        isDaily: b.isDaily,
        min: b.amountMin,
        max: b.amountMax,
      },
      canDelete: true,
    });

  const monthly = bills.filter((b) => !b.isDaily);
  const daily = bills.filter((b) => b.isDaily);

  const row = (b: BudgetBill, last: boolean) => (
    <Pressable
      key={b.id}
      onPress={() => edit(b)}
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.iconWrap}>
        <CategoryIcon category={b.category} size={20} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.name} numberOfLines={1}>{b.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>{b.isDaily ? "Daily cost" : whenText(b)}</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={styles.amount}>{amountText(b)}</Text>
        {b.priority ? <Text style={[styles.priority, { color: PRIORITY_COLOR[b.priority] }]}>{b.priority}</Text> : null}
      </View>
      <ChevronRight size={18} color={C.muted} strokeWidth={2} />
    </Pressable>
  );

  const group = (title: string, list: BudgetBill[]) =>
    list.length === 0 ? null : (
      <View style={{ gap: 6 }}>
        <Text style={styles.groupTitle}>{title}</Text>
        <View style={[styles.group, sh.sm]}>{list.map((b, i) => row(b, i === list.length - 1))}</View>
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FocusedStatusBar style="dark" />
      <ScreenHeader
        title="My billers"
        subtitle={`${bills.length} bill${bills.length === 1 ? "" : "s"}`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
      >
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={{ flexDirection: "row", gap: 10 }}>
          <PressableScale onPress={() => navigation.navigate("ScanBill")} style={styles.pill}>
            <ScanLine size={18} color={C.primary} strokeWidth={2} />
            <Text style={styles.pillLabel}>Scan a bill</Text>
          </PressableScale>
          <PressableScale onPress={() => navigation.navigate("AddBiller")} style={styles.pill}>
            <Plus size={18} color={C.primary} strokeWidth={2} />
            <Text style={styles.pillLabel}>Add a biller</Text>
          </PressableScale>
        </View>

        {bills.length === 0 && loading ? (
          <View style={{ gap: 10 }}>
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : null}
        <FadeIn index={0}>{group("Monthly bills", monthly)}</FadeIn>
        <FadeIn index={1}>{group("Daily costs", daily)}</FadeIn>

        {bills.length === 0 && !loading ? (
          <View style={styles.empty}>
            <Piso size={64} mood="happy" />
            <Text style={styles.emptyTitle}>Add your first biller</Text>
          </View>
        ) : null}

        {bills.length > 0 ? <Text style={styles.hint}>Tap a bill to edit or delete it. Changes are saved right away.</Text> : null}
      </ScrollView>

      <BottomAction>
        <View style={{ flex: 1 }}>
          {/* every change is already saved as it's made, so this just returns to Profile */}
          <Btn onPress={() => navigation.goBack()}>Done</Btn>
        </View>
      </BottomAction>
    </View>
  );
}

const styles = StyleSheet.create({
  errorText: { color: C.red, fontSize: 12 },
  pill: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: C.surface, borderRadius: 99, paddingVertical: 12, borderWidth: 1, borderColor: "#D3E1FA" },
  pillLabel: { fontSize: 14, fontWeight: "700", color: C.primary },
  groupTitle: { fontSize: 13, fontWeight: "600", color: C.sub, marginLeft: 4 },
  group: { backgroundColor: C.surface, borderRadius: 22, paddingHorizontal: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: "#E6EEFB" },
  iconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.primaryLt, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 15, fontWeight: "600", color: C.text },
  sub: { fontSize: 12, color: C.muted, marginTop: 2 },
  amount: { fontSize: 14, fontWeight: "700", color: C.text },
  priority: { fontSize: 11, fontWeight: "600", marginTop: 2 },
  empty: { alignItems: "center", paddingVertical: 32, gap: 8 },
  emptyTitle: { fontSize: 14, fontWeight: "600", color: C.sub },
  hint: { fontSize: 12, color: C.muted, textAlign: "center", lineHeight: 18 },
});
