"use client";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, View, type ViewStyle } from "react-native";
import { Heading } from "./primitives";

/**
 * Dialog over a darkened, softly blurred backdrop, anchored near the top so a phone keyboard
 * rising from the bottom never covers it. Escape and backdrop close it. Focus moves into the
 * dialog on open and back on close (RNW Modal). The title appears once, here.
 */
const BACKDROP = { backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" } as unknown as ViewStyle;

/** Scrolling inside a long dialog never scrolls the page behind it. */
const CONTAIN = { overscrollBehavior: "contain" } as unknown as ViewStyle;

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  // RNW hands focus back on close to whatever had it on open. If that was a text field, a phone
  // would pop its keyboard up as the dialog leaves, so let go of the field before opening.
  // Done during render, on the closed → open step only: RNW records the focused element as its
  // Modal mounts, before any effect of ours would run.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && typeof document !== "undefined") blurTextField();
  }
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-start bg-ink/40 px-4 pt-16" style={BACKDROP}>
        {/*
         * Pointer-only: tap outside to close. Hidden from the keyboard and screen readers, which
         * use Escape (and each sheet's own close action), so focus lands in the dialog itself.
         */}
        <Pressable testID="sheet-backdrop" aria-hidden tabIndex={-1} className="absolute inset-0" onPress={onClose} />
        <View
          role="dialog"
          aria-modal
          aria-label={title}
          className="max-h-[calc(100dvh-8rem)] w-full max-w-content overflow-y-auto rounded-3xl bg-paper p-6"
          style={CONTAIN}
        >
          <Heading level={2}>{title}</Heading>
          {children}
        </View>
      </View>
    </Modal>
  );
}

function blurTextField() {
  const el = document.activeElement;
  if (el instanceof HTMLElement && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) el.blur();
}
