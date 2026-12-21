import teaRoomStylesheet from "../styles/tea-room.css?url";
import { mountTeaRoom, teaRoomSceneMarkup } from "./tea-room-controller.mjs";

export { mountTeaRoom };

const STYLESHEET_TIMEOUT_MS = 5000;

function ensureTeaRoomStylesheet(doc, href) {
  const links = [...doc.querySelectorAll("link[data-tea-room-styles]")];
  let link = links.find((item) => item.getAttribute("href") === href || item.href === href);
  if (link?.sheet) return Promise.resolve(true);

  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const finish = (ready, failed = false) => {
      if (settled) return;
      settled = true;
      if (timer !== null) globalThis.clearTimeout(timer);
      link.removeEventListener("load", onLoad);
      link.removeEventListener("error", onError);
      if (failed) link.remove?.();
      resolve(ready);
    };
    const onLoad = () => finish(true);
    const onError = () => finish(false, true);

    if (!link) {
      link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.teaRoomStyles = "true";
    }
    link.addEventListener("load", onLoad, { once: true });
    link.addEventListener("error", onError, { once: true });
    if (!link.isConnected) doc.head.append(link);
    if (link.sheet) {
      finish(true);
      return;
    }
    timer = globalThis.setTimeout(() => finish(Boolean(link.sheet)), STYLESHEET_TIMEOUT_MS);
  });
}

export async function hydrateTeaRoom(root) {
  if (!root || !document.head) return () => {};
  root.setAttribute("aria-busy", "true");
  try {
    const stylesheetReady = await ensureTeaRoomStylesheet(document, teaRoomStylesheet);
    if (!stylesheetReady) throw new Error("Tea room stylesheet did not load.");
    root.classList.add("tea-room");
    root.classList.remove("tea-room-shell");
    root.innerHTML = teaRoomSceneMarkup;
    root.dataset.teaRoomReady = "true";
    const cleanup = mountTeaRoom(root);
    root.setAttribute("aria-busy", "false");
    return cleanup;
  } catch (error) {
    root.setAttribute("aria-busy", "false");
    throw error;
  }
}