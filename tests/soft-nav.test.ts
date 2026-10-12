import { describe, expect, it, vi } from "vitest";
import { softNavigate } from "@/lib/soft-nav";

const click = (init: Partial<MouseEvent> = {}) => {
  const preventDefault = vi.fn();
  return { preventDefault, nativeEvent: { metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, button: 0, ...init } as MouseEvent };
};

describe("softNavigate", () => {
  it("pushes the route and prevents the link on a plain click", () => {
    const push = vi.fn();
    const event = click();
    softNavigate({ push }, "/mainnet")(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/mainnet");
  });

  it.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])("keeps the browser link behavior for %j", (init) => {
    const push = vi.fn();
    const event = click(init);
    softNavigate({ push }, "/mainnet")(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});
