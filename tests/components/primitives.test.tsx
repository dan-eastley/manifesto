// @vitest-environment jsdom
/**
 * Primitives: behaviour and accessibility contracts (roles, names, states, keyboard), rendered
 * through react-native-web as in the app. Styling isn't asserted here.
 */
import { router } from "../helpers/component-setup";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import {
  Breadcrumb,
  BulletListField,
  Button,
  Card,
  Collapsible,
  RadioGroup,
  RowLink,
  Segmented,
  TextField,
  toBullets,
} from "@/ui/components/primitives";
import { Sheet } from "@/ui/components/Sheet";

describe("Button", () => {
  test("is a labelled button that fires onPress", () => {
    const onPress = vi.fn();
    render(<Button label="Save" onPress={onPress} />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  test("busy and disabled block presses and are announced", () => {
    const onPress = vi.fn();
    render(<Button label="Save" busy onPress={onPress} />);
    const b = screen.getByRole("button", { name: "Save" });
    expect(b.getAttribute("aria-busy")).toBe("true");
    expect(b.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(b);
    expect(onPress).not.toHaveBeenCalled();
  });

  test("with href it's a real link that navigates client-side", () => {
    render(<Button label="Open" href="/manifesto" />);
    const a = screen.getByRole("link", { name: "Open" });
    expect(a.getAttribute("href")).toBe("/manifesto");
    fireEvent.click(a);
    expect(router.push).toHaveBeenCalledWith("/manifesto");
  });

  test("a modified click is left to the browser (new tab)", () => {
    render(<Button label="Open" href="/manifesto" />);
    // jsdom can't open tabs: cancel the default (the component never looks at it).
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener("click", stop, true);
    fireEvent.click(screen.getByRole("link", { name: "Open" }), { metaKey: true });
    window.removeEventListener("click", stop, true);
    expect(router.push).not.toHaveBeenCalled();
  });

  test("a disabled link doesn't navigate", () => {
    render(<Button label="Edit" href="/edit" disabled />);
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("links", () => {
  test("Breadcrumb is a link to its parent", () => {
    render(<Breadcrumb label="Horizon · Home" href="/manifesto/node/1" />);
    expect(screen.getByRole("link", { name: "Horizon · Home" }).getAttribute("href")).toBe("/manifesto/node/1");
  });

  test("RowLink is a link with href, a button with onPress, and inert without either", () => {
    const onPress = vi.fn();
    render(
      <>
        <RowLink label="Invite" href="/settings/invite" />
        <RowLink label="About" onPress={onPress} />
        <RowLink label="Email" value="a@b.c" />
      </>,
    );
    expect(screen.getByRole("link", { name: "Invite" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "About" }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Email" })).toBeNull();
    expect(screen.getByText("a@b.c")).toBeTruthy();
  });

  test("RowLink's accessible name includes the visible value (WCAG 2.5.3 label in name)", () => {
    render(<RowLink label="Display name" value="Sam" onPress={() => {}} />);
    expect(screen.getByRole("button", { name: /^Display name\s*Sam$/ })).toBeTruthy();
  });
});

describe("TextField", () => {
  test("is named by its label and reports errors", () => {
    render(<TextField label="Name" value="" onChangeText={() => {}} error="Give it a short name" />);
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toBe("Give it a short name");
  });

  test("passes typed text to onChangeText", () => {
    const onChangeText = vi.fn();
    render(<TextField label="Name" value="" onChangeText={onChangeText} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Grow" } });
    expect(onChangeText).toHaveBeenCalledWith("Grow");
  });

  test("autoFocus only takes focus with a fine pointer (desktop)", () => {
    const fine = (matches: boolean) => vi.spyOn(window, "matchMedia").mockReturnValue({ matches } as MediaQueryList);
    fine(false);
    const { unmount } = render(<TextField label="Phone" value="" onChangeText={() => {}} autoFocus />);
    expect(document.activeElement).not.toBe(screen.getByRole("textbox", { name: "Phone" }));
    unmount();
    fine(true);
    render(<TextField label="Desk" value="" onChangeText={() => {}} autoFocus />);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Desk" }));
  });
});

describe("RadioGroup and Segmented", () => {
  const options = [
    { value: "shared" as const, label: "Together" },
    { value: "individual" as const, label: "Personal" },
  ];

  test.each([
    ["RadioGroup", RadioGroup],
    ["Segmented", Segmented],
  ] as const)("%s exposes one checked radio and reports changes", (_, Group) => {
    const onChange = vi.fn();
    render(<Group label="Belongs to" options={options} value="shared" onChange={onChange} />);
    expect(screen.getByRole("radiogroup", { name: "Belongs to" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Together" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Personal" }).getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByRole("radio", { name: "Personal" }));
    expect(onChange).toHaveBeenCalledWith("individual");
  });

  test("a disabled RadioGroup ignores presses", () => {
    const onChange = vi.fn();
    render(<RadioGroup label="Belongs to" options={options} value="shared" onChange={onChange} disabled />);
    fireEvent.click(screen.getByRole("radio", { name: "Personal" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("Collapsible", () => {
  test("toggles with aria-expanded and remembers the choice on this device", () => {
    const { unmount } = render(
      <Collapsible title="History" persistKey="t-history">
        <span>inside</span>
      </Collapsible>,
    );
    const toggle = screen.getByRole("button", { name: "History" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("inside")).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("inside")).toBeTruthy();
    unmount();
    render(
      <Collapsible title="History" persistKey="t-history">
        <span>inside</span>
      </Collapsible>,
    );
    expect(screen.getByText("inside")).toBeTruthy();
  });

  test("openNow forces it open", () => {
    render(
      <Collapsible title="Activity" persistKey="t-activity" openNow>
        <span>feed</span>
      </Collapsible>,
    );
    expect(screen.getByText("feed")).toBeTruthy();
  });
});

describe("BulletListField", () => {
  function Harness({ initial = "", onValue }: { initial?: string; onValue?: (v: string) => void }) {
    const [v, setV] = useState(initial);
    return (
      <BulletListField
        label="Why"
        value={v}
        onChange={(n) => {
          setV(n);
          onValue?.(n);
        }}
        pointA11y={(n) => `Why, point ${n}`}
      />
    );
  }

  test("toBullets strips markers and blank lines", () => {
    expect(toBullets("• one\n- two\n\n * three \n")).toEqual(["one", "two", "three"]);
  });

  test("starts from stored lines, each named for its position", () => {
    render(<Harness initial={"one\ntwo"} />);
    expect((screen.getByRole("textbox", { name: "Why" }) as HTMLTextAreaElement).value).toBe("one");
    expect((screen.getByRole("textbox", { name: "Why, point 2" }) as HTMLTextAreaElement).value).toBe("two");
  });

  test("Enter adds a bullet after this one and focuses it; Backspace on an empty one removes it", () => {
    const onValue = vi.fn();
    render(<Harness initial="one" onValue={onValue} />);
    const first = screen.getByRole("textbox", { name: "Why" });
    fireEvent.keyDown(first, { key: "Enter" });
    const second = screen.getByRole("textbox", { name: "Why, point 2" });
    expect(document.activeElement).toBe(second);
    expect(onValue).toHaveBeenLastCalledWith("one\n");
    fireEvent.keyDown(second, { key: "Backspace" });
    expect(screen.queryByRole("textbox", { name: "Why, point 2" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Why" }));
    expect(onValue).toHaveBeenLastCalledWith("one");
  });

  test("editing a middle bullet keeps the others in place", () => {
    const onValue = vi.fn();
    render(<Harness initial={"a\nb\nc"} onValue={onValue} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Why, point 2" }), { target: { value: "B" } });
    expect(onValue).toHaveBeenLastCalledWith("a\nB\nc");
  });
});

describe("Sheet", () => {
  test("is a labelled modal dialog; the backdrop closes it but is hidden from keyboard and screen readers", async () => {
    const onClose = vi.fn();
    render(
      <Sheet open title="Remove this Horizon?" onClose={onClose}>
        <button>Keep</button>
      </Sheet>,
    );
    await act(async () => {});
    const dialog = screen.getByRole("dialog", { name: "Remove this Horizon?" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    const backdrop = screen.getByTestId("sheet-backdrop");
    expect(backdrop.getAttribute("tabindex")).toBe("-1");
    expect(backdrop.getAttribute("aria-hidden")).toBe("true");
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledOnce();
  });

  test("Escape closes it", async () => {
    const onClose = vi.fn();
    render(
      <Sheet open title="Help" onClose={onClose}>
        <button>OK</button>
      </Sheet>,
    );
    await act(async () => {});
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  test("renders nothing when closed", () => {
    render(
      <Sheet open={false} title="Hidden" onClose={() => {}}>
        <span>x</span>
      </Sheet>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("lets go of a focused text field on open, so closing can't hand focus (and a keyboard) back to it", async () => {
    // jsdom never ends the fade, so "closed" here means unmounted: that's when RNW hands focus back.
    function Harness() {
      const [open, setOpen] = useState(false);
      const [mounted, setMounted] = useState(true);
      return (
        <>
          <input aria-label="Note" />
          <button onClick={() => setOpen(true)}>Help</button>
          {mounted ? (
            <Sheet open={open} title="Help" onClose={() => setMounted(false)}>
              <button onClick={() => setMounted(false)}>Close</button>
            </Sheet>
          ) : null}
        </>
      );
    }
    render(<Harness />);
    const note = screen.getByRole("textbox", { name: "Note" });
    note.focus();
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await act(async () => {});
    expect(screen.queryAllByRole("dialog")).toHaveLength(0);
    expect(document.activeElement).not.toBe(note);
  });
});

describe("Card", () => {
  test("a title comes with its tagline", () => {
    render(
      <Card title="Rhythm" tagline="How often Check-Ins come round">
        <span>body</span>
      </Card>,
    );
    expect(screen.getByRole("heading", { name: "Rhythm" })).toBeTruthy();
    expect(screen.getByText("How often Check-Ins come round")).toBeTruthy();
  });
});
