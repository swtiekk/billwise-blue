import React, { useEffect, useState } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { Plus, Trash2, Users, ChevronRight } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { C } from "../../theme";
import { Text } from "../../ui/Text";
import { Field, Btn } from "../../components/Atoms";
import { Group, GroupRow, Note, PickerRow, PillButton, RowBadge, SectionLabel } from "../../components/Grouped";
import { Sheet } from "../../components/Sheet";
import { SetupLayout } from "../../components/SetupLayout";
import { ScreenLoading } from "../../components/ScreenLoading";
import { useSetup } from "../../context/SetupContext";
import { useSession } from "../../context/SessionContext";
import { useLoadDraft } from "../../hooks/useLoadDraft";
import { saveHouseholdEdit } from "../../api/edit";
import { errorMessage } from "../../api/client";
import { confirmAction } from "../../utils/confirm";
import { HOUSING_TYPES, DEPENDENT_RELATIONSHIPS } from "../../constants/options";
import type { RootStackParamList } from "../../navigation/routes";

type Props = NativeStackScreenProps<RootStackParamList, "SetupHousehold" | "EditHousehold">;

export default function SetupHouseholdScreen({ navigation, route }: Props) {
  const edit = route.name === "EditHousehold";
  const { draft, patch, addEarner, removeEarner, addDependent, removeDependent } = useSetup();
  const { user } = useSession();
  const { loading, error: loadError, reload } = useLoadDraft(edit);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Add Earner modal
  const [modal, setModal] = useState(false);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  // Add Dependent sheet: the only input is the relationship
  const [depModal, setDepModal] = useState(false);

  // The person who registered is automatically the first earner (setup only; edit loads saved earners).
  useEffect(() => {
    if (!edit && user && draft.earners.length === 0) addEarner(user.firstName, user.lastName);
  }, [edit, user, draft.earners.length, addEarner]);

  const householdSize = draft.earners.length + draft.dependents.length;

  const saveEarner = () => {
    if (!first.trim() || !last.trim()) {
      setModalError("Enter the earner's first and last name.");
      return;
    }
    addEarner(first.trim(), last.trim());
    setFirst("");
    setLast("");
    setModalError(null);
    setModal(false);
  };

  const askRemove = (id: string, serverId: number | undefined, name: string) => {
    if (!edit || serverId == null) return removeEarner(id);
    confirmAction(
      `Remove ${name}?`,
      "Their income details are removed. Your bills are kept and moved to another earner.",
      "Remove",
      () => removeEarner(id)
    );
  };

  const validate = (): string | null => {
    if (!draft.housing) return "Tell us if you are renting or not.";
    if (draft.earners.length === 0) return "Add at least one earner.";
    return null;
  };

  const next = async () => {
    if (saving) return;
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);

    if (!edit) {
      navigation.navigate("SetupIncome");
      return;
    }

    setSaving(true);
    try {
      await saveHouseholdEdit(draft);
      navigation.goBack(); // back to Profile; the next screen that loads gets the updated results
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  if (edit && (loading || loadError)) {
    return <ScreenLoading error={loadError} onRetry={reload} onBack={() => navigation.goBack()} />;
  }

  const members = `${householdSize} member${householdSize === 1 ? "" : "s"}${draft.housing ? ` · ${draft.housing}` : ""}`;

  return (
    <SetupLayout
      step={edit ? undefined : 1}
      title={edit ? "Household" : "Who's in your household?"}
      subtitle={edit ? members : "Tell us about your family so we can plan your budget."}
      onBack={edit ? () => navigation.goBack() : undefined}
      onNext={next}
      nextLabel={edit ? (saving ? "Saving…" : "Save changes") : "Next"}
      error={error}
    >
      {/* earners */}
      <SectionLabel>Earners</SectionLabel>
      <Group>
        {draft.earners.map((e, i) => (
          <GroupRow
            key={e.id}
            last={i === draft.earners.length - 1}
            left={
              <RowBadge>
                <Text style={styles.initials}>
                  {(e.firstName[0] ?? "").toUpperCase()}
                  {(e.lastName[0] ?? "").toUpperCase()}
                </Text>
              </RowBadge>
            }
            title={`${e.firstName} ${e.lastName}`}
            right={
              i === 0 ? (
                <Text style={styles.youTag}>You</Text>
              ) : (
                <Pressable
                  onPress={() => askRemove(e.id, e.serverId, `${e.firstName} ${e.lastName}`)}
                  hitSlop={10}
                  accessibilityLabel={`Remove ${e.firstName}`}
                >
                  <Trash2 size={18} color={C.muted} strokeWidth={1.8} />
                </Pressable>
              )
            }
          />
        ))}
        {draft.earners.length === 0 ? <GroupRow last title="No earners yet" sub="Add the people who bring in income." /> : null}
      </Group>
      <PillButton icon={<Plus size={18} color={C.primary} strokeWidth={2.4} />} label="Add earner" onPress={() => setModal(true)} />
      <Note>
        {edit ? "You are added automatically. New earners start with ₱0 income: set it in Income and paydays." : "You are added automatically. Add anyone else who brings in income."}
      </Note>

      {/* dependents */}
      <SectionLabel>Dependents</SectionLabel>
      {draft.dependents.length > 0 ? (
        <Group>
          {draft.dependents.map((d, i) => (
            <GroupRow
              key={d.id}
              last={i === draft.dependents.length - 1}
              left={
                <RowBadge>
                  <Users size={18} color={C.primary} strokeWidth={1.8} />
                </RowBadge>
              }
              title={d.relationship}
              right={
                <Pressable onPress={() => removeDependent(d.id)} hitSlop={10} accessibilityLabel={`Remove ${d.relationship}`}>
                  <Trash2 size={18} color={C.muted} strokeWidth={1.8} />
                </Pressable>
              }
            />
          ))}
        </Group>
      ) : null}
      <PillButton icon={<Plus size={18} color={C.primary} strokeWidth={2.4} />} label="Add dependent" onPress={() => setDepModal(true)} />
      <Note>Family members who rely on your income. Just pick their relationship to you.</Note>

      {/* housing */}
      <SectionLabel>Housing</SectionLabel>
      <Group>
        <PickerRow
          label="Are you renting?"
          value={draft.housing || null}
          placeholder="Choose"
          options={HOUSING_TYPES}
          onChange={(v) => patch({ housing: v })}
          last
        />
      </Group>
      <Note>Choose Not renting if you own the house or live in a relative's house. A housing loan is not rent: add it as a Loans bill.</Note>

      <Sheet visible={depModal} onClose={() => setDepModal(false)} title="Add dependent">
        <Text style={styles.help}>Who is this to you? They are counted under all your earners.</Text>
        {DEPENDENT_RELATIONSHIPS.map((r) => (
          <Pressable
            key={r}
            onPress={() => {
              addDependent(r);
              setDepModal(false);
            }}
            style={({ pressed }) => [styles.relRow, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.relText}>{r}</Text>
            <ChevronRight size={18} color={C.muted} strokeWidth={2} />
          </Pressable>
        ))}
      </Sheet>

      <Sheet visible={modal} onClose={() => setModal(false)} title="Add earner">
        <Field label="First name" value={first} onChange={setFirst} placeholder="Juan" />
        <Field label="Last name" value={last} onChange={setLast} placeholder="dela Cruz" />
        {modalError ? <Text style={styles.modalError}>{modalError}</Text> : null}
        <Btn onPress={saveEarner}>Save</Btn>
      </Sheet>
    </SetupLayout>
  );
}

const styles = StyleSheet.create({
  initials: { fontSize: 13, fontWeight: "700", color: C.primary },
  youTag: { fontSize: 12, fontWeight: "700", color: C.primary },
  help: { fontSize: 12, color: C.muted, marginBottom: 10 },
  relRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 52, borderRadius: 16, paddingHorizontal: 16, backgroundColor: C.primaryLt, marginBottom: 10 },
  relText: { fontSize: 15, fontWeight: "600", color: C.primary },
  modalError: { color: C.red, fontSize: 13, marginBottom: 10 },
});
