# USSmock

[Open Pages CMS](https://app.pagescms.org/github/streamitmail22/USSmock/main) · [View the GitHub Pages preview](https://streamitmail22.github.io/USSmock/)

This public repository hosts the USS preview. Save edits on `main` to update the preview after the GitHub Pages build. Check the [deployment history](https://github.com/streamitmail22/USSmock/actions) if the previous version is still visible. The production site is managed separately.

## Editing in Pages CMS

- **[Our Team](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/team)** — Expand a card to edit the name, position, photo or profile link. Put a second position on a new line. Drag cards into the desired order. The original Media and Operations vacancies are still listed alongside named officers. Remove the vacancy cards once the appointments are confirmed. Add general members with their year and committees, or group photos under Cohort photos.
- **[Home and FAQs](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/home)** — Edit the cover, text, statistics and questions. Under **Our History in Numbers**, select **Add item**, fill in **Number** and **Label**, then save. Each entry creates a box. Drag entries to reorder them or remove all entries to hide the section. An empty answer hides a question, including the draft fleet question. Select “Also show on Apply to USS” to share an answer across both pages.
- **[Apply to USS](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/apply)** — Edit the announcement and cover. A full HTTPS form link enables the application button. Clear the link when applications close.
- **[Photos](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/photos)** — Reorder or replace slideshow and gallery photos independently. Keep at least one slideshow image. Use the media library to upload photos approved for public use. Removing a file from the library may break other pages.
- **[Achievements](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/achievements)** — Add YFC group photos with names in photo order, Silver and Bronze recipients, and each member’s A/B/C badges. Enable the menu link when ready. Hidden content remains visible in GitHub.

- **[Become a Sponsor](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/sponsors)** — Each logo has an optional website. Use a complete HTTPS address to make it clickable. Add a description for a featured row. Use the separate names list for text-only supporters. The donation link is independent.
- **[Contributor Showcase](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/contributors)** — Update the introduction, photographs and contributor cards. Put each role on its own line.
- **[Publications](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/publications)** — Add, reorder and edit publication titles, summaries and HTTPS links.
- **[Contact](https://app.pagescms.org/github/streamitmail22/USSmock/main/file/contact)** — Update the pictures, form messages and shared email and social links. The public address also appears on the sponsor page. The form still delivers through the existing Nicepage service.

### Editing images

In **Home and FAQs**, open **Home gallery**. Add a photo and image description per tile, drag items to reorder or remove a tile to hide it. An empty list hides the strip. The Photos page has its own lists.

Open the [framing tool](https://streamitmail22.github.io/USSmock/Image-framing.html) and choose a published image. Each white bar crops one edge. Drag inside the crop to move it, or set its width and height as percentages of the original. Click your subject or drag the blue target. Use Zoom to enlarge the image without changing the crop.

The four percentages above the photo are the amounts removed from the left, top, right and bottom. These are the first four numbers in the framing code. **Exact crop** shows just this selection, before zoom or Fill. **Website** shows the final framing. The Apply page in Full photo mode and free-height group photos follow the cropped proportions.

The Website preview displays the selected page at the requested browser size with the draft framing applied. Use **Enlarge** and **Scroll page** to inspect the page without editing it. **Vertical position** slides the crop up or down. When the full height is selected, it pans within the available zoom or Fill area. Trim the top or bottom first if there is no vertical travel. Try **This window**, a screen preset or custom dimensions. The site fills the frame around your subject and shifts the view near the edges to avoid gaps. This can hide additional parts of the crop. The preview includes the site text and shading. Interactive scripts are disabled.

- Click **Copy settings** once. Open the page in Pages CMS and paste the complete code into the **framing code** field under the matching image. Save the page. Clearing the field restores the template defaults.
- The same code contains any phone override. At widths up to 575 CSS pixels the site uses the phone settings when present. To revert to automatic framing, choose **Use desktop** in the phone preview, then copy and save the updated code.
- The tool previews edits and never changes the source file. Save before switching pages or closing the tool.
- For **Apply to USS**, Full photo follows the photo proportions. Tall and Short use banner frames. Adjust the shading to keep white text readable.
- For **Become a Sponsor**, the donation and email links stay underlined. Set each link effect to Raised, Outline or Plain.

### Editing text and appearance

Edit page copy in its page editor. The shared questions on Home and Apply live under **Home and FAQs**. Menu labels and the copyright line live under **Navigation and footer**. Open a list item to edit its individual text and styling.

Under **Text styles**, choose **Add item** and select **Text to change**. Fill in only the appearance settings you want to override. Font sizes use pixels. Phone size applies up to 575 pixels wide. Color takes six hexadecimal digits, such as `#FFFFFF`. Opacity ranges from 0 (invisible) to 100 (fully visible). Use one style per target. If you add duplicates, the last wins. Remove a style entry and save to restore that text’s original appearance.

## Website files

GitHub Pages builds the Jekyll templates from the root of `main`. The fields in `.pages.yml` correspond to the JSON files in `_data`. Shared templates live in `_includes`. For a local build with Jekyll installed, run `jekyll serve` from the repository root. Opening the HTML source directly will show Liquid template tags.

The original Nicepage project archives, previous versions and model files are preserved in Git and excluded from the preview. The original domain file is stored in `_production/CNAME`. Keep the mock repository's custom domain blank.
