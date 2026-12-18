"use client";
/** The Check-In flow's dialogs: what this level is, an item's details, and leaving part-way. */
import type { Level } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { Body, Button } from "../../components/primitives";
import { Sheet } from "../../components/Sheet";
import { termOf } from "../../lib/copy";
import { routes, useNav } from "../../platform/nav";
import type { Item } from "./model";
import { ItemDetails } from "./parts";

export function HelpSheet({ level, open, onClose }: { level: Level; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={tx(`checkins.about.${level}.title`)}>
      <Body className="mt-2">{tx(`checkins.about.${level}.body`)}</Body>
      <Button className="mt-4" variant="secondary" leadingCarat="close" label={t("common.close")} onPress={onClose} />
    </Sheet>
  );
}

export function DetailsSheet({ item, open, onClose }: { item: Item; open: boolean; onClose: () => void }) {
  const nav = useNav();
  return (
    <Sheet open={open} onClose={onClose} title={item.name}>
      <ItemDetails item={item} />
      <Button
        className="mt-4"
        variant="secondary"
        label={t("checkins.detailsOpen", { term: termOf(item.type) })}
        onPress={() => {
          onClose();
          nav.push(routes.node(item.id));
        }}
      />
      <Button className="mt-2" variant="ghost" leadingCarat="close" label={t("common.close")} onPress={onClose} />
    </Sheet>
  );
}

export function LeaveSheet({
  open,
  onStay,
  onSave,
  onDiscard,
}: {
  open: boolean;
  onStay: () => void;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <Sheet open={open} onClose={onStay} title={t("checkins.leaveTitle")}>
      <Body className="mt-2">{t("checkins.leaveBody")}</Body>
      <Button className="mt-4" label={t("checkins.leaveSave")} onPress={onSave} />
      <Button className="mt-2" variant="secondary" label={t("checkins.leaveStay")} onPress={onStay} />
      <Button className="mt-2" variant="ghost" label={t("checkins.leaveDiscard")} onPress={onDiscard} />
    </Sheet>
  );
}
