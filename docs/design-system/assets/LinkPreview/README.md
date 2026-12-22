The picture shown when someone shares a link to the site, 1200 x 630.

| File | Use |
| --- | --- |
| `link-preview.png` | Every page, unless the page has its own |
| `source.html` | What it is drawn from: the Frozen dark theme, the hero line and the emblem in cyan |

After changing `source.html`, draw it again with the preview server from the main README running:

    bunx playwright screenshot --viewport-size=1200,630 --wait-for-timeout=500 \
      http://localhost:8000/design-system/assets/LinkPreview/source.html \
      docs/design-system/assets/LinkPreview/link-preview.png
