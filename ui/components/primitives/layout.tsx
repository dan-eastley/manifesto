"use client";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <View className="flex-1">
      <ScrollView className="flex-1" contentContainerClassName="w-full max-w-content self-center px-4 pb-[32rem] pt-4">
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

/** Standard page container: top-aligned, centred column. The deep bottom padding clears the tab bar and leaves room to see the landscape at the end of the page. */
export function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <View className={`w-full max-w-content self-center px-4 pb-[32rem] pt-4 ${className}`}>{children}</View>;
}

/** Two actions side by side, equal width. */
export function ButtonRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <View className={`mt-6 flex-row gap-2 ${className}`}>{children}</View>;
}

export function Divider({ className = "my-2" }: { className?: string }) {
  return <View className={`h-px bg-line ${className}`} />;
}
