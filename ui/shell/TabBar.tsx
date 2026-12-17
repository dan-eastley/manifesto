"use client";
/** Four tabs: Home · Manifesto · Check-Ins · Settings. Manifesto and Check-Ins are the emphasised, larger actions. */
import { Pressable, Text, View } from "react-native";
import { t } from "@/config/i18n";
import { Icon, type IconName } from "../components/icons";
import { routes, useNav, usePath } from "../platform/nav";
import { C } from "@/ui/palette";

const TABS: { href: string; icon: IconName; label: () => string; primary?: boolean }[] = [
  { href: routes.home, icon: "home", label: () => t("nav.home") },
  { href: routes.manifesto, icon: "tree", label: () => t("nav.manifesto"), primary: true },
  { href: routes.checkins, icon: "checkins", label: () => t("nav.checkins"), primary: true },
  { href: routes.settings, icon: "cog", label: () => t("nav.settings") },
];

export function TabBar() {
  const path = usePath();
  const nav = useNav();
  return (
    <View role="navigation" className="fixed bottom-0 left-0 right-0 z-10 px-4 pb-4">
      <View className="w-full max-w-content self-center flex-row items-center rounded-3xl bg-surface px-2 py-2">
        {TABS.map((tab) => {
          const on = path === tab.href || path.startsWith(`${tab.href}/`);
          return (
            <Pressable
              key={tab.href}
              role="link"
              aria-current={on ? "page" : undefined}
              aria-label={tab.label()}
              onPress={() => nav.push(tab.href)}
              className="min-h-[56px] flex-1 items-center justify-center"
            >
              {tab.primary ? (
                <View className={`h-10 w-10 items-center justify-center rounded-full ${on ? "bg-ink" : "bg-sage"}`}>
                  <Icon name={tab.icon} size={24} color={on ? C.surface : C.ink} />
                </View>
              ) : (
                <Icon name={tab.icon} size={24} color={on ? C.ink : C.muted} />
              )}
              <Text
                className={`mt-1 font-sans text-xs ${tab.primary ? "font-semibold" : ""} ${on ? "font-semibold text-ink" : "text-muted"}`}
              >
                {tab.label()}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
