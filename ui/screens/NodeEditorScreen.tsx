"use client";
/**
 * B6 Node Editor: quick-add (belongs-to + name) → elaborate (all four fields + time horizon).
 * Edits send ONLY changed fields (field-level last-write-wins, §4.9). While editing an
 * existing entry we heartbeat an advisory presence signal — it never locks.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { LAYERS, NODE_TYPES, PRESENCE_HEARTBEAT_MS, type MemberRef, type NodeType, type Ownership } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { LIMITS } from "@/config/validation";
import { Body, Button, Heading, RadioGroup, Small, TextField } from "../components/primitives";
import { QueryState } from "../components/states";
import { useToast } from "../components/Toast";
import { termOf } from "../lib/copy";
import { friendly } from "../lib/errors";
import { useOnline } from "../providers/online";
import { routes, useNav, useParam, useSearchParam } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

type Form = {
  name: string;
  statement: string;
  implication: string;
  rationale: string;
  ownership: Ownership;
  ownerRef: MemberRef | null;
  horizonValue: string;
};

export function NodeEditorScreen() {
  const editId = useParam("id");
  const typeParam = useSearchParam("type");
  const parentId = useSearchParam("parent");
  const trpc = useTRPC();
  const existing = useQuery({ ...trpc.node.get.queryOptions({ nodeId: editId ?? "" }), enabled: !!editId });

  if (editId) {
    return (
      <Wrap>
        <QueryState isPending={existing.isPending} isError={existing.isError} refetch={() => void existing.refetch()} lines={6}>
          {existing.data ? (
            <Editor type={existing.data.node.type} parentId={existing.data.node.parentId} original={existing.data.node} />
          ) : null}
        </QueryState>
      </Wrap>
    );
  }
  const type = (NODE_TYPES as readonly string[]).includes(typeParam ?? "") ? (typeParam as NodeType) : "strategy";
  return (
    <Wrap>
      <Editor type={type} parentId={type === "strategy" ? null : parentId} />
    </Wrap>
  );
}

const Wrap = ({ children }: { children: React.ReactNode }) => (
  <View className="w-full max-w-content self-center px-5 pb-28 pt-2">{children}</View>
);

function Editor({
  type,
  parentId,
  original,
}: {
  type: NodeType;
  parentId: string | null;
  original?: Omit<Form, "horizonValue"> & { id: string; horizonValue: number };
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const nav = useNav();
  const s = useSession();
  const toast = useToast();
  const online = useOnline();
  const layer = LAYERS[type];
  const term = termOf(type);
  const defaultOwner: MemberRef = s.activeAuthor === "together" ? s.me : s.activeAuthor;

  const [form, setForm] = useState<Form>(() =>
    original
      ? { ...original, horizonValue: String(original.horizonValue) }
      : {
          name: "",
          statement: "",
          implication: "",
          rationale: "",
          ownership: "shared",
          ownerRef: null,
          horizonValue: String(layer.defaultValue),
        },
  );
  const [expanded, setExpanded] = useState(!!original);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const create = useMutation(trpc.node.create.mutationOptions());
  const update = useMutation(trpc.node.update.mutationOptions());
  const presence = useMutation(trpc.node.presence.mutationOptions());
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  // Advisory presence heartbeat while editing an existing entry.
  const presenceRef = useRef(presence.mutate);
  presenceRef.current = presence.mutate;
  const originalId = original?.id;
  useEffect(() => {
    if (!originalId) return;
    const signal = (editing: boolean) => presenceRef.current({ nodeId: originalId, author: s.activeAuthor, editing });
    signal(true);
    const id = setInterval(() => signal(true), PRESENCE_HEARTBEAT_MS);
    return () => {
      clearInterval(id);
      signal(false);
    };
  }, [originalId, s.activeAuthor]);

  const validate = () => {
    const e: typeof errors = {};
    const name = form.name.trim();
    if (!name) e.name = t("editor.nameRequired");
    else if (name.length > LIMITS.name) e.name = t("editor.tooLong");
    for (const f of ["statement", "implication", "rationale"] as const) if (form[f].trim().length > LIMITS.text) e[f] = t("editor.tooLong");
    const v = Number(form.horizonValue);
    if (!Number.isInteger(v) || v < layer.min || v > layer.max) {
      e.horizonValue = t("editor.valueRange", { min: layer.min, max: layer.max });
      setExpanded(true);
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    setFormError(null);
    if (!validate()) return;
    const ownerRef = form.ownership === "individual" ? (s.paired ? (form.ownerRef ?? defaultOwner) : s.me) : null;
    const values = {
      name: form.name.trim(),
      statement: form.statement.trim(),
      implication: form.implication.trim(),
      rationale: form.rationale.trim(),
      ownership: form.ownership,
      ownerRef,
      horizonValue: Number(form.horizonValue),
    };
    try {
      if (original) {
        const patch: Partial<typeof values> = {};
        for (const k of ["name", "statement", "implication", "rationale", "horizonValue"] as const) {
          if (values[k] !== original[k]) (patch as Record<string, unknown>)[k] = values[k];
        }
        if (values.ownership !== original.ownership || values.ownerRef !== original.ownerRef) {
          patch.ownership = values.ownership;
          patch.ownerRef = values.ownerRef;
        }
        await update.mutateAsync({ nodeId: original.id, author: s.activeAuthor, patch });
        await qc.invalidateQueries();
        toast(t("editor.saved"));
        nav.replace(routes.node(original.id));
      } else {
        const n = await create.mutateAsync({ ...values, author: s.activeAuthor, type, parentId });
        await qc.invalidateQueries();
        toast(t("editor.saved"));
        nav.replace(routes.node(n.id));
      }
    } catch (e) {
      setFormError(friendly(e));
    }
  };

  const busy = create.isPending || update.isPending;
  const unitWord = tx(`timeUnits.${layer.unit}.${Number(form.horizonValue) === 1 ? "one" : "other"}`);

  return (
    <>
      <View className="flex-row items-center justify-between">
        <Button
          variant="ghost"
          label={`‹ ${t("editor.cancel")}`}
          onPress={() => nav.back(original ? routes.node(original.id) : routes.manifesto)}
        />
      </View>
      <Heading>{original ? t("editor.editTitle", { term }) : t("editor.newTitle", { term })}</Heading>

      <View className="mt-4">
        <Text className="font-sans text-sm font-semibold text-ink">{t("fields.belongsTo.label")}</Text>
        <RadioGroup
          label={t("fields.belongsTo.label")}
          value={form.ownership}
          onChange={(v) => set("ownership", v)}
          options={[
            { value: "shared", label: t("ownership.shared") },
            { value: "individual", label: t("ownership.individual") },
          ]}
        />
        {form.ownership === "individual" ? <Small>{t("ownership.clarify")}</Small> : null}
        {form.ownership === "individual" && s.paired ? (
          <RadioGroup
            label={t("fields.whose.label")}
            value={form.ownerRef ?? defaultOwner}
            onChange={(v) => set("ownerRef", v)}
            options={s.members.map((m) => ({ value: m.memberRef, label: m.displayName }))}
          />
        ) : null}
      </View>

      <View className="mt-4">
        <TextField
          label={t("fields.name.label")}
          example={t("fields.name.example")}
          value={form.name}
          onChangeText={(v) => set("name", v)}
          error={errors.name}
          maxLength={LIMITS.name + 20}
          autoFocus={!original}
          onSubmitEditing={() => void save()}
        />
      </View>

      {expanded ? (
        <>
          {(["statement", "implication", "rationale"] as const).map((f) => (
            <View key={f} className="mt-4">
              <TextField
                label={tx(`fields.${f}.label`)}
                helper={tx(`fields.${f}.helper`)}
                example={tx(`fields.${f}.example`)}
                value={form[f]}
                onChangeText={(v) => set(f, v)}
                error={errors[f]}
                multiline
                numberOfLines={3}
              />
            </View>
          ))}
          <View className="mt-4 flex-row items-end">
            <View className="w-28">
              <TextField
                label={t("fields.horizonValue.label")}
                value={form.horizonValue}
                onChangeText={(v) => set("horizonValue", v.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={3}
              />
            </View>
            <Body className="mb-3 ml-3">{unitWord}</Body>
          </View>
          {errors.horizonValue ? <Small className="text-earth">{errors.horizonValue}</Small> : null}
        </>
      ) : null}

      {formError ? <Body className="mt-3 text-earth">{formError}</Body> : null}
      <Button
        className="mt-5"
        label={busy ? t("editor.saving") : t("editor.save")}
        busy={busy}
        disabled={!online}
        onPress={() => void save()}
      />
      <Button
        className="mt-2"
        variant="ghost"
        label={expanded ? t("editor.lessDetail") : t("editor.addDetail")}
        onPress={() => setExpanded((v) => !v)}
      />
    </>
  );
}
