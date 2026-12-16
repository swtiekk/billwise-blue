import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Pressable, ScrollView, RefreshControl, StyleSheet } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { C, sh, fmt } from "../theme";
import { Text } from "../ui/Text";
import { ScreenHeader } from "../components/ScreenHeader";
import { FocusedStatusBar } from "../components/FocusedStatusBar";
import { SkeletonCard } from "../components/SkeletonCard";
import { getYearReport, type YearReport } from "../api/reports";
import { errorMessage } from "../api/client";
import { MONTHS_LONG, MONTHS_SHORT } from "../utils/dates";
import type { RootStackParamList } from "../navigation/routes";

type Props = NativeStackScreenProps<RootStackParamList, "Reports">;

// One color per slice, in order of size.
const SLICE_COLORS = ["#1F6FFF", "#0B8F6A", "#E07B1F", "#6D4AE8", "#D6304A", "#00A3B4", "#B57F00", "#9DB4E0"];
const PREV_BAR = "#B9D0F5";
const MAX_SLICES = 7; // the rest go into "Other categories"
const CHIP_W = 64; // width of one month chip, including the gap

export default function ReportsScreen({ navigation }: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState<YearReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (y: number) => {
    setError(null);
    try {
      setData(await getYearReport(y));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    setData(null);
    load(year);
  }, [year, load]);

  const refresh = async () => {
    setRefreshing(true);
    await load(year);
    setRefreshing(false);
  };

  const thisYear = now.getFullYear(); // NEW
  const firstYear = Math.min(data?.first_year ?? year, thisYear - 1);
  const canPrevYear = year > firstYear;
  // NEW: next year can be opened only when projected (sample) months exist
  const canNextYear = year < thisYear + (data?.includes_sample ? 1 : 0);
  // NEW: months after today can be picked only when projected (sample) months exist
  const lastMonth = year === thisYear && !data?.includes_sample ? now.getMonth() + 1 : 12;
  const changeYear = (by: number) => {
    const y = year + by;
    setYear(y);
    // NEW: next year starts at January
    setMonth(y === thisYear ? now.getMonth() + 1 : y > thisYear ? 1 : 12);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FocusedStatusBar style="dark" />
      <ScreenHeader title="Reports" subtitle="Your spending over the year" onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.primary} />}
      >
        <Stepper
          label={String(year)}
          onPrev={canPrevYear ? () => changeYear(-1) : undefined}
          onNext={canNextYear ? () => changeYear(1) : undefined}
        />

        {/* shown only while demo (sample) history is part of the numbers */}
        {data?.includes_sample ? (
          <Text style={styles.sample}>
            {/* NEW wording */}
            Sample history and projected months are shown for the demo. Real records replace them month by month.
          </Text>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!data && !error ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : null}

        {data ? (
          <>
            <Text style={styles.section}>Year-end comparison</Text>
            <YearCard data={data} />

            {data.changes.length > 0 ? (
              <>
                <Text style={styles.section}>{`Biggest changes from ${data.year - 1}`}</Text>
                <View style={[styles.card, sh.sm]}>
                  {data.changes.map((c) => (
                    <View key={c.category} style={styles.row}>
                      <Text style={styles.rowLabel} numberOfLines={1}>{c.category}</Text>
                      <Text style={[styles.rowValue, { color: c.change > 0 ? C.red : c.change < 0 ? C.green : C.muted }]}>
                        {c.change > 0 ? "▲ " : c.change < 0 ? "▼ " : ""}
                        {fmt(Math.abs(Math.round(c.change)))}
                      </Text>
                    </View>
                  ))}
                  <Text style={styles.note}>Red means you spent more than the year before; green means less.</Text>
                </View>
              </>
            ) : null}

            <Text style={styles.section}>Spending by category</Text>
            <MonthPicker year={year} month={month} onPick={setMonth} lastMonth={lastMonth} />
            <MonthCard data={data} month={month} />
          </>
        ) : null}

        <Text style={styles.footnote}>
          Bills count in the month they're due, at the amount on the bill (or the highest of its range). Food and
          transport are estimated from your daily amounts. Past months fill in as you keep using BillWise.
        </Text>
      </ScrollView>
    </View>
  );
}

function Stepper({ label, onPrev, onNext }: { label: string; onPrev?: () => void; onNext?: () => void }) {
  return (
    <View style={[styles.stepper, sh.sm]}>
      <Pressable onPress={onPrev} disabled={!onPrev} hitSlop={8} style={styles.stepBtn} accessibilityLabel="Previous">
        <ChevronLeft size={20} color={onPrev ? C.primary : "#C9D7EF"} strokeWidth={2.2} />
      </Pressable>
      <Text style={styles.stepLabel}>{label}</Text>
      <Pressable onPress={onNext} disabled={!onNext} hitSlop={8} style={styles.stepBtn} accessibilityLabel="Next">
        <ChevronRight size={20} color={onNext ? C.primary : "#C9D7EF"} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}

/** Pick any month of the chosen year. Months after lastMonth are greyed out. */
function MonthPicker({
  year,
  month,
  lastMonth,
  onPick,
}: {
  year: number;
  month: number;
  lastMonth: number;
  onPick: (m: number) => void;
}) {
  const scroller = useRef<ScrollView>(null);

  // keep the selected month in view (also when the year changes)
  useEffect(() => {
    const t = setTimeout(() => scroller.current?.scrollTo({ x: Math.max(0, (month - 1) * CHIP_W - 120), animated: true }), 50);
    return () => clearTimeout(t);
  }, [month, year]);

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      accessibilityLabel={`Choose a month of ${year}`}
    >
      {MONTHS_SHORT.map((name, i) => {
        const m = i + 1;
        const disabled = m > lastMonth;
        const selected = m === month;
        return (
          <Pressable
            key={name}
            disabled={disabled}
            onPress={() => onPick(m)}
            style={[styles.chip, selected && styles.chipOn, disabled && { opacity: 0.4 }]}
            accessibilityLabel={`${MONTHS_LONG[i]} ${year}`}
            accessibilityState={{ selected, disabled }}
          >
            <Text style={[styles.chipText, selected && styles.chipTextOn]}>{name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** #10: total per month, this year next to the year before. */
function YearCard({ data }: { data: YearReport }) {
  const [w, setW] = useState(0);
  const H = 120;
  const max = Math.max(1, ...data.months.flatMap((m) => [m.total, m.previous_total]));
  const slot = w / 12;
  const bar = Math.max(3, Math.min(10, slot / 2 - 2));
  const diff = data.previous_total > 0 ? Math.round(((data.total - data.previous_total) / data.previous_total) * 100) : null;
  const future = data.year > new Date().getFullYear(); // NEW

  return (
    <View style={[styles.card, sh.sm]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View>
          {/* NEW: "Expected" for a year that has not happened yet */}
          <Text style={styles.muted}>{`${future ? "Expected total in" : "Total spent in"} ${data.year}`}</Text>
          <Text style={styles.big}>{fmt(Math.round(data.total))}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.muted}>{`vs ${data.year - 1}`}</Text>
          {diff == null ? (
            <Text style={[styles.diff, { color: C.muted }]}>No data</Text>
          ) : (
            <Text style={[styles.diff, { color: diff > 0 ? C.red : C.green }]}>
              {diff > 0 ? "▲" : diff < 0 ? "▼" : ""} {Math.abs(diff)}%
            </Text>
          )}
        </View>
      </View>

      <View style={{ height: H, marginTop: 12 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 ? (
          <Svg width={w} height={H}>
            {data.months.map((m, i) => {
              const x = i * slot + slot / 2;
              const hp = (m.previous_total / max) * (H - 4);
              const hc = (m.total / max) * (H - 4);
              return (
                <React.Fragment key={m.month}>
                  {hp > 0 ? <Rect x={x - bar - 1} y={H - hp} width={bar} height={hp} rx={2} fill={PREV_BAR} /> : null}
                  {hc > 0 ? <Rect x={x + 1} y={H - hc} width={bar} height={hc} rx={2} fill={C.primary} /> : null}
                </React.Fragment>
              );
            })}
          </Svg>
        ) : null}
      </View>
      <View style={styles.axis}>
        {MONTHS_SHORT.map((m) => (
          <Text key={m} style={styles.axisLabel}>{m[0]}</Text>
        ))}
      </View>
      <View style={styles.legend}>
        <Legend color={PREV_BAR} label={String(data.year - 1)} />
        <Legend color={C.primary} label={String(data.year)} />
      </View>
    </View>
  );
}

/** A point on a circle; angle in degrees, 0 = three o'clock. */
const polar = (cx: number, cy: number, r: number, deg: number) => ({
  x: cx + r * Math.cos((deg * Math.PI) / 180),
  y: cy + r * Math.sin((deg * Math.PI) / 180),
});

/** One pie slice from startDeg to endDeg (a wedge from the centre). */
function slicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const a = polar(cx, cy, r, startDeg);
  const b = polar(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y} Z`;
}

/** #11: one month's spending split by category, as a pie chart. */
function MonthCard({ data, month }: { data: YearReport; month: number }) {
  const m = data.months[month - 1];
  const cats = m?.categories ?? [];
  const shown = cats.slice(0, MAX_SLICES);
  const rest = cats.slice(MAX_SLICES).reduce((s, c) => s + c.amount, 0);
  const slices = rest > 0 ? [...shown, { category: "Other categories", amount: rest }] : shown;
  const total = m?.total ?? 0;

  // NEW: a month that has not happened yet is a projection
  const nowD = new Date();
  const projected = data.year > nowD.getFullYear() || (data.year === nowD.getFullYear() && month > nowD.getMonth() + 1);

  const SIZE = 200;
  const R = 92;
  const CX = SIZE / 2;

  // start angle of each slice: start at 12 o'clock and go clockwise
  let acc = -90;
  const wedges = slices.map((s, i) => {
    const sweep = (s.amount / total) * 360;
    const start = acc;
    acc += sweep;
    return { ...s, start, end: acc, color: SLICE_COLORS[i % SLICE_COLORS.length] };
  });

  return (
    <View style={[styles.card, sh.sm]}>
      {total <= 0 ? (
        <Text style={styles.empty}>No spending saved for this month yet.</Text>
      ) : (
        <>
          <Text style={styles.pieTitle}>{`${MONTHS_LONG[month - 1]} ${data.year}${projected ? " · projected" : ""}`}</Text>
          <Text style={styles.pieTotal}>{fmt(Math.round(total))}</Text>
          <Text style={[styles.muted, { textAlign: "center" }]}>{projected ? "expected this month" : "spent this month"}</Text>

          <View style={{ alignItems: "center", marginVertical: 14 }}>
            <Svg width={SIZE} height={SIZE}>
              {wedges.length === 1 ? (
                // a single category is the whole pie
                <Circle cx={CX} cy={CX} r={R} fill={wedges[0].color} />
              ) : (
                wedges.map((w) => (
                  <Path
                    key={w.category}
                    d={slicePath(CX, CX, R, w.start, w.end)}
                    fill={w.color}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                ))
              )}
            </Svg>
          </View>

          {wedges.map((w) => (
            <View key={w.category} style={styles.row}>
              <View style={[styles.dot, { backgroundColor: w.color }]} />
              <Text style={styles.rowLabel} numberOfLines={1}>{w.category}</Text>
              <Text style={styles.pct}>{Math.round((w.amount / total) * 100)}%</Text>
              <Text style={styles.rowValue}>{fmt(Math.round(w.amount))}</Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  section: { fontSize: 18, fontWeight: "700", color: C.text, marginTop: 8 },
  card: { backgroundColor: C.surface, borderRadius: 24, padding: 16 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.surface,
    borderRadius: 99,
    paddingHorizontal: 8,
    height: 46,
  },
  stepBtn: { padding: 8 },
  stepLabel: { fontSize: 15, fontWeight: "700", color: C.text },
  chips: { gap: 8, paddingVertical: 2, paddingRight: 8 },
  chip: {
    width: CHIP_W - 8,
    height: 40,
    borderRadius: 99,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { backgroundColor: C.primary },
  chipText: { fontSize: 14, fontWeight: "700", color: C.text },
  chipTextOn: { color: "#FFFFFF" },
  muted: { fontSize: 12, color: C.muted },
  big: { fontSize: 24, fontWeight: "800", color: C.text, marginTop: 2 },
  diff: { fontSize: 15, fontWeight: "800", marginTop: 4 },
  axis: { flexDirection: "row", marginTop: 4 },
  axisLabel: { flex: 1, textAlign: "center", fontSize: 11, color: C.muted },
  legend: { flexDirection: "row", gap: 16, marginTop: 10 },
  dot: { width: 10, height: 10, borderRadius: 3 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 },
  rowLabel: { flex: 1, fontSize: 14, color: C.text },
  rowValue: { fontSize: 14, fontWeight: "700", color: C.text, minWidth: 80, textAlign: "right" },
  pct: { fontSize: 12, color: C.muted, width: 36, textAlign: "right" },
  pieTitle: { fontSize: 14, fontWeight: "700", color: C.sub, textAlign: "center" },
  pieTotal: { fontSize: 26, fontWeight: "800", color: C.text, textAlign: "center", marginTop: 2 },
  note: { fontSize: 11, color: C.muted, marginTop: 6 },
  empty: { fontSize: 13, color: C.sub, textAlign: "center", paddingVertical: 24 },
  error: { color: C.red, fontSize: 13 },
  sample: { fontSize: 12, color: C.muted, textAlign: "center" },
  footnote: { fontSize: 11, color: C.muted, lineHeight: 17, marginTop: 4 },
});