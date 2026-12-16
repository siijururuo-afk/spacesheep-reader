# Updating the Spacesheep archive

- Read sources.json before checking for updates. It lists both saved rooms. Check every room, including jq7iRGxRfAkdr7Lhsm3JO.
- Keep the original room and its message anchors. Each room has its own reading-position key.
- Preserve month and day filtering, room switching, latest-message navigation, bilingual text and media.
- Fetch public messages through the empty next page and deduplicate by messageId.
- Compare against each room's own raw capture. Preserve reviewed translations of unchanged messages.
- Do not export raw user IDs, client IDs or database IDs into published archives.
