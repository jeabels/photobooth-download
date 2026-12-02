# Snaps Studio website: switch on "Send us files"

The "Send us files" section on the website lets buyers send you:

- **Order details**: business name, logo, design ideas and delivery address
- **Proof of payment**: GCash, Maya or bank screenshot, amount and reference number
- **Proof of delivery or pick-up**: photos or a video of the booth and its items when they receive it, who received it, the time and its condition
- **Feedback and video**: a star rating, comments, and a video of their booth or photos of their prints

Everything lands in your own Google Sheet, and the files go into your Google Drive
(folder "Snaps Studio uploads", one folder per buyer). Only you can open them.
You also get an email for each new upload.

Until this is set up, the section still works: it copies the buyer's details and opens
Messenger, where they attach their files themselves. The order form works the same way.

## 1. Make the sheet (about 5 minutes)

1. Go to **sheets.google.com** and create a blank sheet, e.g. "Snaps Studio Orders".
2. Click **Extensions → Apps Script**.
3. Delete what's in the editor, paste in all of `Code.gs`, and press **Ctrl + S**.
4. At the top, choose **setup** and click **Run**. Google asks for permission:
   choose your account, then **Advanced → Go to (project) (unsafe) → Allow**.
   It's your own script, so the warning is expected.
5. Click **Deploy → New deployment**, the gear icon → **Web app**. Set **Execute as: Me** and
   **Who has access: Anyone**, then **Deploy**.
6. Copy the **Web app URL** (`https://script.google.com/macros/s/…/exec`).

## 2. Connect the website

In `booth/index.html`, find the `STUDIO` block near the bottom and paste the URL:

```js
sheet: "https://script.google.com/macros/s/…/exec",
```

## 3. Using the sheet

| Tab | What's in it |
|---|---|
| **Orders** | Orders from the website: booth, delivery or pick-up, address, business name for the prints. Set **Status** (New, Replied, Paid, Delivered, Picked up, Cancelled). |
| **Details** | Order details and links to the files the buyer sent. |
| **Payments** | Amount, method, reference no. and a link to the screenshot. Set **Checked** to Confirmed once the money is in. |
| **Handover** | Proof of delivery or pick-up: who received the booth, when, where, condition notes and the photos or videos. |
| **Feedback** | Ratings, comments and videos. Set **Show on website** to **Yes** to show it as a review on the website (only if the buyer ticked "OK to post"). Only their first name is shown. |
| **Settings** | The email that gets notified, and your studio name. |

**Videos:** the website takes videos up to 25 MB each (about 30 seconds from a phone).
For longer videos, buyers can paste a Google Drive or Google Photos link in the feedback form.

**After changing `Code.gs`:** Deploy → Manage deployments → edit (pencil) → Version: **New version** → Deploy.
The web app URL stays the same.
