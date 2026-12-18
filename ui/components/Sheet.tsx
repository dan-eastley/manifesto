"use client";
import type { ReactNode } from "react";
import { Modal, Pressable, View, type ViewStyle } from "react-native";
import { t } from "@/config/i18n";
import { Heading } from "./primitives";

/**
 * Dialog, centred on the device over a darkened, softly blurred backdrop (v1.5).
 * Escape and backdrop close it. The title appears once, here.
 */
const BACKDROP = { backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" } as unknown as ViewStyle;

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-ink/40 px-4" style={BACKDROP}>
        <Pressable aria-label={t("common.close")} className="absolute inset-0" onPress={onClose} />
        <View role="dialog" aria-modal aria-label={title} className="w-full max-w-content rounded-3xl bg-paper p-6">
          <Heading level={2}>{title}</Heading>
          {children}
        </View>
      </View>
    </Modal>
  );
}
