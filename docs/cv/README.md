The general CV. It isn't on the site: publishing it is an owner step.

| File | Use |
| --- | --- |
| `cv.html` | The source. Its facts come from `docs/content.md` and the owner's LinkedIn profile |
| `sheikh-showhanur-rahman-cv.pdf` | One A4 page, made from the source |

It names only the clients and games in ADR-003 and has no phone number. After changing `cv.html`, make the PDF again
from `apps/web`:

    bunx playwright pdf --paper-format A4 "file://$PWD/../../docs/cv/cv.html" ../../docs/cv/sheikh-showhanur-rahman-cv.pdf
