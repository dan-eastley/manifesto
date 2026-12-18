"use client";
/** After submitting: the optional conversation prompts — celebrations as prominent as concerns (§2.10). */
import { useState } from "react";
import { View } from "react-native";
import type { Author } from "@/config/constants";
import { t } from "@/config/i18n";
import { Icon } from "../../components/icons";
import { Body, Button, Card, Heading, Small } from "../../components/primitives";
import { promptText } from "../../lib/copy";
import { routes, useNav } from "../../platform/nav";
import type { Prompts } from "./model";
import { Wrap } from "./parts";

export function Summary({ prompts, author }: { prompts: Prompts; author: Author }) {
  const nav = useNav();
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());
  const visible = prompts.map((p, i) => ({ p, i })).filter(({ i }) => !dismissed.has(i));
  return (
    <Wrap>
      <Heading>{t("prompts.title")}</Heading>
      <Small>{t("prompts.subtitle")}</Small>
      {visible.length === 0 ? <Body className="mt-4">{t("prompts.none")}</Body> : null}
      {visible.map(({ p, i }) => (
        <Card key={i} className={p.tone === "celebrate" ? "bg-sage-soft" : ""}>
          <View className="flex-row items-start">
            <View className="mr-3">
              <Icon name="prompt" size={24} />
            </View>
            <Body className="flex-1">{promptText(p, author)}</Body>
          </View>
          <View className="mt-3 flex-row">
            <Button
              variant="secondary"
              className="mr-2"
              label={t("prompts.open")}
              href={p.nodeId ? routes.node(p.nodeId) : routes.manifesto}
            />
            <Button variant="ghost" label={t("prompts.notNow")} onPress={() => setDismissed((d) => new Set(d).add(i))} />
          </View>
        </Card>
      ))}
      <Button className="mt-6" label={t("checkins.done")} onPress={() => nav.replace(routes.checkins)} />
    </Wrap>
  );
}
