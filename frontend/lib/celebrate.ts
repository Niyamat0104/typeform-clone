/** Fired when a form goes live, so the whole app can play the publish animation. */
export const PUBLISH_EVENT = "formora:published";
export const celebratePublish = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PUBLISH_EVENT));
};
