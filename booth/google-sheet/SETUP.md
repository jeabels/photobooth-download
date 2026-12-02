# RESIBOOTH website: settings, proof and feedback

The website (`booth/`) shows your booths, and two sections that build trust:

- **Proof of transactions**: payments received, booths delivered, booths picked up
- **Feedback**: what buyers said, with screenshots, photos or videos

You upload these, and change the website itself (brand name, tagline, announcement strip,
main colour, logo, contact details, and each booth's price and inclusions), on the
**owner page**, `booth/owner/`:

```
https://jeabels.github.io/photobooth-download/booth/owner/
```

Uploads are kept in your own Google Sheet, and the files in your Google Drive
(folder "Snaps Studio website proof"). The files are viewable by anyone with the link,
so the website can show them. Until the sheet is connected, the two sections stay hidden.

## 1. Make the sheet (about 5 minutes)

1. Go to **sheets.google.com** and create a blank sheet, e.g. "Snaps Studio Website".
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

The owner page reads it from there, so you only set it once.

## 3. Upload

1. Open the owner page and type your **owner code**. It's in the sheet's **Settings** tab.
   Keep it private: anyone with it can add to your website. To change it, type a new one there.
2. Choose **Proof** (Payment, Delivery or Pick-up) or **Feedback**, add the photos or videos,
   and press **Upload to website**. It shows on the website within a minute.

**Payment screenshots:** cover the buyer's full name, mobile number and account or reference
number before you upload. Anyone who visits the website can see them.

**Videos:** up to 25 MB each (about 30 seconds from a phone).

## 4. Change the website

On the owner page, open the **Website** tab: change the brand, colour, logo, booths and
prices, then press **Save website**. You can also edit the **Settings** and **Packages**
tabs of the sheet directly (one item per line in "Included").

## 5. Take something down

In the sheet's **Proofs** or **Feedback** tab, set **Show on website** to **No**, or delete the row.

| Tab | What's in it |
|---|---|
| **Proofs** | Type (Payment, Delivery, Pick-up), booth, caption, date, links to the files |
| **Feedback** | Buyer's name, booth, stars, what they said, date, links to the files |
| **Packages** | Each booth: price, old price (for a sale), prints, what's included, best for, best seller, shown or not, demo |
| **Settings** | Your owner code, brand name, tagline, announcement, main colour, logo, contact details |

**After changing `Code.gs`:** Deploy → Manage deployments → edit (pencil) → Version: **New version** → Deploy.
The web app URL stays the same.
