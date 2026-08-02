# Cake Image Migration Dry Run

- Generated: 2026-07-21T10:53:15.364Z
- Mode: apply
- Scope: Services records with `category: cakes` and the separate Cakes collection.
- No UI, API, Gallery, Event, or non-cake Service data is included.

## Summary

- Image files inspected: 210
- Cake Services inspected: 10
- Separate Cakes inspected: 5
- Matched Cake Services: 10
- Matched separate Cakes: 0
- Unmatched Cake records: 5
- Ambiguous records: 0
- Duplicate filenames: 0
- Unused cake image files: 10

## Matched Records

| Collection | Record ID | Cake title | Current image path | Proposed image path |
| --- | --- | --- | --- | --- |
| Services | 6a54637a0125c3ee7e4187de | Elegant Vanilla Blossom | /images/Elegant-Vanilla-Blossom.jfif | /images/Elegant-Vanilla-Blossom.jfif |
| Services | 6a54637a0125c3ee7e4187df | Royal Chocolate Luxe | /images/Royal-Chocolate-Luxe.jfif | /images/Royal-Chocolate-Luxe.jfif |
| Services | 6a54637a0125c3ee7e4187e0 | Red Velvet Romance | /images/Red-Velvet-Romance.jfif | /images/Red-Velvet-Romance.jfif |
| Services | 6a54637a0125c3ee7e4187e1 | Floral Nikkah Cake | /images/Floral-Nikkah-Cake.webp | /images/Floral-Nikkah-Cake.webp |
| Services | 6a54637a0125c3ee7e4187e2 | Golden Walima Cake | /images/Golden-Walima-Cake.jfif | /images/Golden-Walima-Cake.jfif |
| Services | 6a54637a0125c3ee7e4187e3 | Pearl White Wedding Cake | /images/Pearl-White-Wedding-Cake.webp | /images/Pearl-White-Wedding-Cake.webp |
| Services | 6a54637a0125c3ee7e4187e4 | Kids Rainbow Cake | /images/Kids-Rainbow-Cake.webp | /images/Kids-Rainbow-Cake.webp |
| Services | 6a54637a0125c3ee7e4187e5 | Corporate Elegance Cake | /images/Corporate-Elegance-Cake.jfif | /images/Corporate-Elegance-Cake.jfif |
| Services | 6a54637a0125c3ee7e4187e6 | Black Forest Celebration | /images/Black-Forest-Celebration.jfif | /images/Black-Forest-Celebration.jfif |
| Services | 6a54637a0125c3ee7e4187e7 | Luxury Pistachio Delight | /images/Luxury-Pistachio-Delight.jfif | /images/Luxury-Pistachio-Delight.jfif |

## Unmatched Cake Records

- Cakes: Birthday AI Cake (6a5cb8e189a63529e4ac9e49) | current: http://localhost:5000/uploads/cakes/ai-cake-1784461537099-y9rbpb.png
- Cakes: Wedding AI Cake (6a5cbc2d89a63529e4ac9e5c) | current: http://localhost:5000/uploads/cakes/ai-cake-1784462381389-s49fyz.png
- Cakes: Birthday AI Cake (6a5cd99676a766cbda5b1781) | current: http://localhost:5000/uploads/cakes/ai-cake-1784469910587-74rzuk.png
- Cakes: Wedding AI Cake (6a5dc729854539373be8048f) | current: http://localhost:5000/uploads/cakes/ai-cake-1784530728979-uoyuvc.png
- Cakes: Wedding AI Cake (6a5e04075619e01159af0ad9) | current: http://localhost:5000/uploads/cakes/ai-cake-1784546311693-lm9d5z.png

## Duplicate Matches

None

## Unused Cake Images

- /images/gall-Cake-Smash-Session.png
- /images/gall-Chocolate-Drip-Cake.png
- /images/gall-Elegant-White-Wedding-Cake.png
- /images/gall-Gold-Leaf-Birthday-Cake.png
- /images/gall-Naked-Cake-with-Berries.jfif
- /images/gall-Rainbow-Layer-Cake.png
- /images/gall-Rose-Gold-Engagement-Cake.png
- /images/gall-Wedding-Cake-Table.png
- /images/Velvet-Baraat-Sherwani.webp
- /images/Velvet-Wedding-Loafers.jfif

## Migration Safety

- Matching uses only the cake title and local filename stem.
- Matching ignores case, spaces, hyphens, underscores, brackets, parentheses, apostrophes, punctuation, and extensions.
- Services updates are limited to `images.0`.
- Separate Cake updates are limited to `image`.
- Unmatched, ambiguous, AI-generated, and already-correct records are skipped.
- No update runs unless the script is passed `--apply`.
