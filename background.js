// Runs in the background: tells you when an item is ready, and updates the badge.
async function sync() {
  const all = await chrome.storage.local.get(null);
  const waiting = Object.values(all).filter((v) => v?.status === "waiting");
  const now = Date.now();
  const ready = waiting.filter((item) => item.readyAt <= now);

  for (const item of ready) {
    if (all["notified:" + item.id]) continue;
    await chrome.storage.local.set({ ["notified:" + item.id]: true });
    chrome.notifications.create(item.id, {
      type: "basic",
      iconUrl: "icons/128.png",
      title: "Still want it?",
      message: item.name,
    });
  }

  await chrome.action.setBadgeBackgroundColor({ color: "#a3134d" });
  await chrome.action.setBadgeText({ text: ready.length ? String(ready.length) : "" });

  // One alarm is enough: set it for whichever item is ready next.
  const next = Math.min(...waiting.filter((i) => i.readyAt > now).map((i) => i.readyAt));
  if (Number.isFinite(next)) await chrome.alarms.create("next-item", { when: next });
  else await chrome.alarms.clear("next-item");
}

chrome.runtime.onInstalled.addListener(sync);
chrome.runtime.onStartup.addListener(sync);
chrome.storage.onChanged.addListener(sync);
chrome.alarms.onAlarm.addListener(sync);
chrome.notifications.onClicked.addListener((id) => {
  chrome.notifications.clear(id);
  chrome.tabs.create({ url: "popup.html" });
});
