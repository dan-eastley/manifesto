"use client";
import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
import { t } from "@/config/i18n";
import { Heading } from "./primitives";

/** Bottom sheet / dialog. Escape and backdrop close it. The title appears once, here. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-ink/40 md:items-center md:justify-center">
        <Pressable aria-label={t("common.close")} className="absolute inset-0" onPress={onClose} />
        <View role="dialog" aria-modal aria-label={title} className="w-full max-w-content rounded-t-3xl bg-paper p-6 pb-8 md:rounded-3xl">
          <Heading level={2}>{title}</Heading>
          {children}
        </View>
      </View>
    </Modal>
  );
}
