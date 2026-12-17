"use client";
/**
 * Four equal tabs: Home · Manifesto · Check-Ins · Settings. A full-width bar fixed to the
 * bottom edge; the landscape sits directly above it (see `html:has(#tabbar)` in globals.css),
 * so the bar never covers the meadow.
 */
import { Pressable, Text, View } from "react-native";
import { t } from "@/config/i18n";
import { Icon, type IconName } from "../components/icons";
import { routes, useNav, usePath } from "../platform/nav";
import { C } from "@/ui/palette";

const TABS: { href: string; icon: IconName; label: () => string }[] = [
  { href: routes.home, icon: "home", label: () => t("nav.home") },
  { href: routes.manifesto, icon: "tree", label: () => t("nav.manifesto") },
  { href: routes.checkins, icon: "checkins", label: () => t("nav.checkins") },
  { href: routes.settings, icon: "cog", label: () => t("nav.settings") },
];

export function TabBar() {
  const path = usePath();
  const nav = useNav();
  return (
    <View role="navigation" nativeID="tabbar" className="fixed bottom-0 left-0 right-0 z-10 border-t border-line bg-surface">
      <View className="h-[76px] w-full max-w-content flex-row items-center self-center px-2">
        {TABS.map((tab) => {
          const on = path === tab.href || path.startsWith(`${tab.href}/`);
          return (
            <Pressable
              key={tab.href}
              role="link"
              aria-current={on ? "page" : undefined}
              aria-label={tab.label()}
              onPress={() => nav.push(tab.href)}
              className="h-full flex-1 items-center justify-center"
            >
              <View className={`h-10 w-10 items-center justify-center rounded-full ${on ? "bg-ink" : "bg-sage"}`}>
                <Icon name={tab.icon} size={24} color={on ? C.surface : C.ink} />
              </View>
              <Text className={`mt-1 font-sans text-xs font-semibold ${on ? "text-ink" : "text-muted"}`}>{tab.label()}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
