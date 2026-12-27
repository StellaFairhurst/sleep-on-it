# Sleep on It

A Chrome extension that helps me stop impulse buying. When I want something, I put it on a wait list. When the time is up, it asks if I still want it.

## What it does

- Reads the item's name and price from the page, where the shop provides them
- Waits 24 hours, 48 hours, 1 week or 30 days
- Sends a notification when an item is ready to decide on
- Adds up the money I didn't spend

## Install it

1. Download this repository and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.

## Permissions and privacy

The list is stored in your browser and is not sent anywhere. The extension can only read a page when you click its icon.

| Permission | Why it is needed |
|---|---|
| `activeTab`, `scripting` | Read the product on the page you clicked from |
| `storage` | Save the wait list |
| `alarms`, `notifications` | Tell you when an item is ready |

## Files

- `manifest.json`: the extension's name, permissions and files
- `extract.js`: finds the product name and price
- `popup.html`, `popup.css`, `popup.js`: the window that opens from the icon
- `background.js`: notifications and the number on the icon
