import { initLive } from "./live";
import { initMotion } from "./motion";
import { initCopy, initMenu, initSchedule, initVideoFacades } from "./widgets";

for (const init of [initMotion, initMenu, initSchedule, initCopy, initVideoFacades, initLive]) {
  try {
    init();
  } catch (err) {
    console.error(err);
    document.documentElement.classList.add("reveal-all");
  }
}
