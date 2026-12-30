import { router, type Href } from 'expo-router';

/** Goes back, or to a sensible page when the screen was opened directly. */
export function goBack(fallback: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

/** Leaves the add-goal flow with nothing behind it to swipe back to. */
export function finishAt(href: Href): void {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}
