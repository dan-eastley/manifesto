"use client";
import { Pressable, Text, View } from "react-native";
import { t } from "@/config/i18n";
import { Icon, type IconName } from "../components/icons";
import { routes, useNav, usePath } from "../platform/nav";

const TABS: { href: string; icon: IconName; label: () => string }[] = [
  { href: routes.home, icon: "home", label: () => t("nav.home") },
  { href: routes.manifesto, icon: "tree", label: () => t("nav.manifesto") },
  { href: routes.checkins, icon: "checkins", label: () => t("nav.checkins") },
  { href: routes.activity, icon: "activity", label: () => t("nav.activity") },
  { href: routes.settings, icon: "cog", label: () => t("nav.settings") },
];

export function TabBar() {
  const path = usePath();
  const nav = useNav();
  return (
    <View role="navigation" className="fixed bottom-0 left-0 right-0 border-t border-line bg-surface">
      <View className="w-full max-w-content self-center flex-row">
        {TABS.map((tab) => {
          const on = path === tab.href || path.startsWith(`${tab.href}/`);
          return (
            <Pressable
              key={tab.href}
              role="link"
              aria-current={on ? "page" : undefined}
              aria-label={tab.label()}
              onPress={() => nav.push(tab.href)}
              className="min-h-[56px] flex-1 items-center justify-center py-1"
            >
              <Icon name={tab.icon} color={on ? "#3D5537" : "#5E5B50"} />
              <Text className={`mt-0.5 font-sans text-xs ${on ? "font-semibold text-moss-deep" : "text-muted"}`}>{tab.label()}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
