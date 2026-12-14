# FLY BUS — Project notes

## Visual direction
- Desktop: calm editorial transport identity; spacious navigation; large real-vehicle photograph; clear two-column hero; composed cards and booking workspace.
- Mobile: preserve the approved vertical road video as the full-screen hero.
- Palette: warm ivory, muted sage, soft grey-green, graphite. No highly saturated turquoise backgrounds.
- Geometry: moderate corner radii (buttons ~15px, cards ~20–23px, fields ~12px); avoid both sharp square controls and excessive pill shapes.
- Media: use supplied FLY BUS logo, vehicle photos, cabin photo/video and supplied vertical road video. Do not invent fleet, route or service claims.

## Site sections
1. Hero and primary booking CTA.
2. Passenger transport and parcel delivery services.
3. Passenger / parcel request forms.
4. Route cities based on supplied Instagram material, pending company confirmation.
5. Vehicle/cabin video and known comfort points.
6. About FLY BUS.
7. FAQ and contact footer.

## Lead handling
- WhatsApp recipient: +380 97 127 69 27 (`380971276927` in wa.me URL).
- Passenger and parcel forms build separate prefilled WhatsApp messages.
- Visitors must press Send in WhatsApp. This front-end does not store a server-side lead or claim successful delivery.
- Optional future addition: server-side backup to Google Sheets/CRM, requiring account/endpoint authorization.

## Still to confirm before production
- Fares, exact schedules, pickup/dropoff addresses, luggage rules, parcel rates/limits and prohibited items.
- Whether all listed cities are still served.
- Original high-resolution photos and any further video footage.
- Production domain, analytics identifiers and any CRM/Sheets destination.

## Rose background direction (2026-12-14)
- Client-approved palette reference: `#ecbcb4` (soft dusty rose).
- Added `rose-theme.css` after the existing desktop polish stylesheet so the complete visual system uses warm ivory, pale blush surfaces, muted rose accents, and warm graphite typography.
- The strongest rose is used as a background/surface accent, not as a high-saturation full-page fill. Body copy and primary controls retain readable contrast.
- Mobile full-screen road-video hero remains intact; other mobile sections inherit the blush palette.
