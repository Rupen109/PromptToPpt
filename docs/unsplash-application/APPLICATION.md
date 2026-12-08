# Unsplash "Apply for production": what to enter and upload

Prepared 2026-12-08. The form's checklist has five points; the screenshot box is for the last one (attribution).

## 1. Application name and description (the form says: "name and description are accurate")

**Application name:** SlidesDone

**Description (paste this):**

> SlidesDone (https://slidesdone.app) is an AI presentation maker. People write a topic or upload their notes and documents, and the app builds an editable slide deck that they refine in an online editor and then present, share or export to PowerPoint and PDF.
>
> Unsplash is used in two places, both inside this larger product (we are not an Unsplash client or a wallpaper app):
> 1. **Media library in the editor.** A person searches free photos (Unsplash search API), picks one and adds it to their slide.
> 2. **Pictures for a new deck.** When a deck is created from a prompt, the app searches Unsplash with the slide's topic words and proposes a photo for each picture slide. The person can replace any photo, remove it, or choose another from the Media library.
>
> Photos are always shown from Unsplash's own image address (hotlinked, with the `ixid` parameter kept); we never copy or re-host an Unsplash photo. When a photo is used on a slide we call its download endpoint. Every Unsplash photo carries the credit "Photo by <photographer> on Unsplash", with the photographer's name linked to their Unsplash profile and "Unsplash" linked to unsplash.com, both with `utm_source=slidesdone&utm_medium=referral`, in the editor, in present mode and on shared links. API keys stay on our server. Requests are cached for 30 minutes and limited per user so one person cannot use up the hourly quota.

## 2. The checklist, point by point (use this if the form or a reviewer asks)

| Checklist item | How SlidesDone meets it |
|---|---|
| **Hotlink photos** | The slide stores the `urls.regular` address returned by the API (`images.unsplash.com/...&ixid=...`), resized only with the supported `w`, `q` and `fm` parameters. Nothing is downloaded or stored by us. Example saved on a slide: `https://images.unsplash.com/photo-1572021335469-31706a17aaef?...&ixid=M3wxMDg1MDAy...&w=1920&q=80&fm=jpg`. |
| **Trigger downloads** | When a person adds a photo (Media library, or a photo the app proposes), our server sends the request to the photo's `links.download_location` (with our Client-ID) in the background. |
| **No Unsplash logo, no similar name** | The app is called SlidesDone. It does not use the Unsplash logo and looks nothing like Unsplash. |
| **Accurate name and description** | See section 1. |
| **Attribute photographer and Unsplash** | See the screenshots below: "Photo by <name> on Unsplash", name linked to the photographer's profile, "Unsplash" linked to unsplash.com, both with our UTM tag. |

Other guideline points: the Access Key and Secret Key are only on our server (never sent to the browser); users do not need an Unsplash account; photos are not sold or used for machine learning; the app does not recreate Unsplash's own experience (photos are one part of a presentation tool).

## 3. Screenshots to upload (the box on the form), in this order

Files are in this folder (2880 x 1800 pixels each).

1. `1-media-library-credit.png`: the Media library inside the editor. Every photo tile is captioned "Photo by <photographer> on Unsplash", and the selected photo's line below the grid names and links the photographer.
2. `2-editor-slide-with-credit.png`: the photo added to a slide; the credit "Photo by Jud Mackrill on Unsplash" sits on the picture, with the name and "Unsplash" underlined as links.
3. `3-present-mode-with-credit.png`: the same slide in present mode (this is what a viewer sees, also on shared links).

If the form takes only one screenshot, upload number 2 (or number 3).

Optional, if they ask for proof of hotlinking: open the browser's DevTools, Network tab, filter `images.unsplash.com`, and screenshot the picture requests (their addresses begin `https://images.unsplash.com/photo-...` and carry `ixid=`).

## 4. Before you press "Apply for production"

- The credit and hotlink changes are only on this computer until they are deployed. Deploy them first (commit, push, approve the production deploy), then check one Unsplash photo on https://slidesdone.app, so a reviewer who opens the live app sees the same thing as the screenshots.
- After approval: set `UNSPLASH_HOURLY_LIMIT=1000` in the live settings (Parameter Store) and redeploy.
- Questions to Unsplash: api@unsplash.com.
