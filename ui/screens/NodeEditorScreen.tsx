"use client";
/**
 * B6 Node Editor: quick-add (belongs-to + name) → elaborate (meaning, why, time horizon).
 * v1.2: "What this means for me/us" and "Why it matters to me/us" are bullet lists stored as
 * newline-separated text; the time horizon is a slider; new entries can "Save & add another".
 * Edits send ONLY changed fields (field-level last-write-wins, §4.9). While editing an
 * existing entry we heartbeat an advisory presence signal — it never locks.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { LAYERS, NODE_TYPES, PRESENCE_HEARTBEAT_MS, type MemberRef, type NodeType, type Ownership } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { LIMITS } from "@/config/limits";
import { Icon } from "../components/icons";
import {
  Body,
  Breadcrumb,
  BulletListField,
  Button,
  ButtonRow,
  PageTitle,
  RadioGroup,
  TextField,
  toBullets,
} from "../components/primitives";
import { Sheet } from "../components/Sheet";
import { Slider } from "../components/Slider";
import { QueryState } from "../components/states";
import { useToast } from "../components/Toast";
import { termOf } from "../lib/copy";
import { friendly } from "../lib/errors";
import { useOnline } from "../providers/online";
import { useLeaveGuard } from "../platform/guard";
import { routes, useNav, useParam, useSearchParam } from "../platform/nav";
import { Plant } from "../components/Plant";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

type Form = {
  name: string;
  statement: string;
  rationale: string;
  ownership: Ownership;
  ownerRef: MemberRef | null;
  horizonValue: number;
};
type Original = Omit<Form, "horizonValue"> & { id: string; horizonValue: number };

export function NodeEditorScreen() {
  const editId = useParam("id");
  const typeParam = useSearchParam("type");
  const parentParam = useSearchParam("parent");
  const trpc = useTRPC();
  const existing = useQuery({ ...trpc.node.get.queryOptions({ nodeId: editId ?? "" }), enabled: !!editId });

  if (editId) {
    return (
      <Wrap>
        <QueryState isPending={existing.isPending} isError={existing.isError} refetch={() => void existing.refetch()} lines={6}>
          {existing.data ? (
            <Editor
              type={existing.data.node.type}
              parentId={existing.data.node.parentId}
              parent={existing.data.parent}
              original={existing.data.node}
            />
          ) : null}
        </QueryState>
      </Wrap>
    );
  }
  const type = (NODE_TYPES as readonly string[]).includes(typeParam ?? "") ? (typeParam as NodeType) : "strategy";
  const parentId = type === "strategy" ? null : parentParam;
  return (
    <Wrap>
      <NewEditor type={type} parentId={parentId} />
    </Wrap>
  );
}

const Wrap = ({ children }: { children: React.ReactNode }) => (
  <View className="w-full max-w-content self-center px-4 pb-[26rem] pt-4">{children}</View>
);

/** New entries look up their parent for the breadcrumb. */
function NewEditor({ type, parentId }: { type: NodeType; parentId: string | null }) {
  const trpc = useTRPC();
  const parent = useQuery({ ...trpc.node.get.queryOptions({ nodeId: parentId ?? "" }), enabled: !!parentId });
  return (
    <Editor
      type={type}
      parentId={parentId}
      parent={parent.data ? { id: parent.data.node.id, name: parent.data.node.name, type: parent.data.node.type } : null}
    />
  );
}

/** Stored text → bullet lines; written back without bullet glyphs. */
const cleanBullets = (text: string) => toBullets(text).join("\n");

/** Same content, ignoring whitespace and bullet tidying the editor does on its own. */
function sameForm(a: Form, b: Form) {
  return (
    a.name.trim() === b.name.trim() &&
    cleanBullets(a.statement) === cleanBullets(b.statement) &&
    cleanBullets(a.rationale) === cleanBullets(b.rationale) &&
    a.ownership === b.ownership &&
    a.ownerRef === b.ownerRef &&
    a.horizonValue === b.horizonValue
  );
}

function Editor({
  type,
  parentId,
  parent,
  original,
}: {
  type: NodeType;
  parentId: string | null;
  parent?: { id: string; name: string; type: NodeType } | null;
  original?: Original;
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

  const blank = (): Form => ({
    name: "",
    statement: "",
    rationale: "",
    ownership: "shared",
    ownerRef: null,
    horizonValue: layer.defaultValue,
  });
  const [form, setForm] = useState<Form>(() =>
    original
      ? {
          name: original.name,
          statement: original.statement,
          rationale: original.rationale,
          ownership: original.ownership,
          ownerRef: original.ownerRef,
          horizonValue: original.horizonValue,
        }
      : blank(),
  );
  // What "unchanged" means: the form as loaded, or as reset after "Save & add another".
  const [baseline, setBaseline] = useState(form);
  const [saved, setSaved] = useState(false);
  const dirty = !saved && !sameForm(form, baseline);
  const guard = useLeaveGuard(dirty);
  // Bullet editors keep their own row state; bumping the key remounts them after a reset.
  const [formKey, setFormKey] = useState(0);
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
    for (const f of ["statement", "rationale"] as const) if (cleanBullets(form[f]).length > LIMITS.text) e[f] = t("editor.tooLong");
    const v = form.horizonValue;
    if (!Number.isInteger(v) || v < layer.min || v > layer.max) {
      e.horizonValue = t("editor.valueRange", { min: layer.min, max: layer.max });
      setExpanded(true);
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (another = false) => {
    setFormError(null);
    if (!validate()) return;
    const ownerRef = form.ownership === "individual" ? (s.paired ? (form.ownerRef ?? defaultOwner) : s.me) : null;
    const values = {
      name: form.name.trim(),
      statement: cleanBullets(form.statement),
      rationale: cleanBullets(form.rationale),
      ownership: form.ownership,
      ownerRef,
      horizonValue: form.horizonValue,
    };
    try {
      if (original) {
        const patch: Partial<typeof values> = {};
        for (const k of ["name", "horizonValue"] as const) {
          if (values[k] !== original[k]) (patch as Record<string, unknown>)[k] = values[k];
        }
        // Compare text by content so re-bulleting untouched legacy text isn't a change.
        for (const k of ["statement", "rationale"] as const) {
          if (values[k] !== cleanBullets(original[k])) patch[k] = values[k];
        }
        if (values.ownership !== original.ownership || values.ownerRef !== original.ownerRef) {
          patch.ownership = values.ownership;
          patch.ownerRef = values.ownerRef;
        }
        await update.mutateAsync({ nodeId: original.id, author: s.activeAuthor, patch });
        setSaved(true);
        await qc.invalidateQueries();
        toast(t("editor.saved"));
        nav.replace(routes.node(original.id));
      } else {
        const n = await create.mutateAsync({ ...values, author: s.activeAuthor, type, parentId });
        await qc.invalidateQueries();
        toast(t("editor.saved"));
        if (another) {
          // Keep belongs-to and the time horizon — the next one is usually similar.
          const next = { ...blank(), ownership: form.ownership, ownerRef: form.ownerRef, horizonValue: form.horizonValue };
          setForm(next);
          setBaseline(next);
          setFormKey((k) => k + 1);
          setErrors({});
        } else {
          setSaved(true);
          nav.replace(routes.node(n.id));
        }
      }
    } catch (e) {
      setFormError(friendly(e));
    }
  };

  const busy = create.isPending || update.isPending;
  const unit = (n: number) => tx(`timeUnits.${layer.unit}.${n === 1 ? "one" : "other"}`);
  const voice = form.ownership === "individual" ? "individual" : "shared";

  return (
    <>
      <View className="flex-row items-center justify-between">
        <Button
          variant="ghost"
          leadingCarat="back"
          label={t("editor.cancel")}
          onPress={() =>
            guard.request(() => nav.back(original ? routes.node(original.id) : parent ? routes.node(parent.id) : routes.manifesto))
          }
        />
      </View>
      <PageTitle
        title={original ? t("editor.editTitle", { term }) : t("editor.newTitle", { term })}
        tagline={tx(`editor.tagline.${type}`)}
      />
      {parent ? (
        <Breadcrumb label={t("editor.parentCrumb", { term: termOf(parent.type), name: parent.name })} href={routes.node(parent.id)} />
      ) : null}

      <RadioGroup
        layout="row"
        label={t("fields.belongsTo.label")}
        value={form.ownership}
        onChange={(v) => set("ownership", v)}
        options={[
          {
            value: "shared",
            label: t("ownership.shared"),
            description: t("ownership.sharedDesc"),
            icon: <Plant name="together" size={48} />,
          },
          {
            value: "individual",
            label: t("ownership.individual"),
            description: t("ownership.individualDesc"),
            icon: <Plant name="personal" size={48} />,
          },
        ]}
      />
      {form.ownership === "individual" && s.paired ? (
        // Stacked one per row, so it holds more than two people later (v1.5).
        <RadioGroup
          label={t("fields.whose.label")}
          value={form.ownerRef ?? defaultOwner}
          onChange={(v) => set("ownerRef", v)}
          options={s.members.map((m) => ({ value: m.memberRef, label: m.displayName, icon: <Icon name="person" size={24} /> }))}
        />
      ) : null}

      <TextField
        label={t("fields.name.label")}
        example={tx(`fields.name.example.${type}`)}
        value={form.name}
        onChangeText={(v) => set("name", v.replace(/\n/g, " "))}
        error={errors.name}
        maxLength={LIMITS.name + 20}
        autoFocus={!original}
        autoGrow
        onSubmitEditing={() => void save()}
      />

      {expanded ? (
        <View key={formKey}>
          {(["statement", "rationale"] as const).map((f) => {
            const label = tx(`fields.${f}.label.${voice}`);
            return (
              <BulletListField
                key={f}
                label={label}
                helper={tx(`fields.${f}.helper`)}
                example={tx(`fields.${f}.example`)}
                value={form[f]}
                onChange={(v) => set(f, v)}
                error={errors[f]}
                pointA11y={(n) => t("fields.point", { label, n })}
              />
            );
          })}
          <Slider
            label={tx(`fields.horizonValue.label.${type}`)}
            value={form.horizonValue}
            min={layer.min}
            max={layer.max}
            onChange={(v) => set("horizonValue", v)}
            valueText={`${form.horizonValue} ${unit(form.horizonValue)}`}
            minLabel={`${layer.min} ${unit(layer.min)}`}
            maxLabel={`${layer.max} ${unit(layer.max)}`}
          />
          {errors.horizonValue ? <Body className="mt-2 text-earth">{errors.horizonValue}</Body> : null}
        </View>
      ) : null}

      <Button
        className="mt-4 self-start"
        variant="ghost"
        leadingCarat={expanded ? "chevronUp" : "plus"}
        label={expanded ? t("editor.lessDetail") : t("editor.addDetail")}
        onPress={() => setExpanded((v) => !v)}
      />

      {formError ? <Body className="mt-4 text-earth">{formError}</Body> : null}
      <ButtonRow className="mt-4">
        <Button
          className="flex-1"
          label={busy ? t("editor.saving") : t("editor.save")}
          a11yLabel={t("editor.save")}
          busy={busy}
          disabled={!online}
          onPress={() => void save()}
        />
        {original ? null : (
          <Button
            className="flex-1"
            variant="secondary"
            label={t("editor.saveAndAnother")}
            busy={busy}
            disabled={!online}
            onPress={() => void save(true)}
          />
        )}
      </ButtonRow>

      <Sheet open={guard.leaving} onClose={guard.stay} title={t("editor.leaveTitle")}>
        <Body className="mt-2">{t("editor.leaveBody", { term })}</Body>
        <View className="mt-6 flex-row">
          <Button variant="danger" label={t("editor.discard")} className="mr-2" onPress={guard.leave} />
          <Button variant="secondary" label={t("editor.keepEditing")} onPress={guard.stay} />
        </View>
      </Sheet>
    </>
  );
}
