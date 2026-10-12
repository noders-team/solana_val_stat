/**
 * The click handler of a link that navigates with the router. A modifier click or a middle click
 * keeps the browser link behavior (a new tab or window), as next/link does.
 */
export function softNavigate(router: { push: (href: string) => void }, href: string) {
  return (event: { preventDefault: () => void; nativeEvent: MouseEvent }) => {
    const native = event.nativeEvent;
    if (native.metaKey || native.ctrlKey || native.shiftKey || native.altKey || native.button !== 0) return;
    event.preventDefault();
    router.push(href);
  };
}
