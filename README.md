# CareWise Assistant

CareWise Assistant is a static personal health website built with Next.js and Tailwind CSS. It helps a user maintain disease history, medicine reminders, emergency doctor contacts, medicine stock, health tips, and adaptive health explanations.

## Included

- Personal profile with health goal and explanation pace
- Disease history with condition notes and attention level
- Medicine schedule, one-tap taken/skipped/missed logs, and stock thresholds
- Emergency doctor list with priority labels and tap-to-call links
- Personalized health tips based on saved conditions
- Adaptive assistant that changes tone and detail based on user pace and understanding
- Light and dark mode
- Local storage persistence, no backend required
- Static export output in `out/`

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build Static Site

```bash
npm run build
```

The static website is exported to `out/`.
