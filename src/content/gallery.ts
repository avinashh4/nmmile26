// The full set of photos lives in the press drive. The page shows a few favourites.
export const galleryDrive = "https://drive.google.com/drive/folders/13Dx23kpA-b3P5ePi1syBl0FBh7tDnwd0?usp=sharing";

// Photos live in /public/gallery/. w and h are the image's pixel size (keeps its shape on the page).
export const gallery: { src: string; caption: string; w: number; h: number }[] = [
  { src: "/gallery/opening.webp", caption: "Opening ceremony", w: 1600, h: 1066 },
  { src: "/gallery/committee.webp", caption: "Committee, day two", w: 1548, h: 1032 },
  { src: "/gallery/caucus.webp", caption: "Unmoderated caucus", w: 1548, h: 1032 },
  { src: "/gallery/veritas.webp", caption: "VERITAS at work", w: 1548, h: 1032 },
  { src: "/gallery/voting.webp", caption: "Voting procedure", w: 1548, h: 1032 },
  { src: "/gallery/awards.webp", caption: "Awards", w: 1548, h: 1032 },
  { src: "/gallery/between-sessions.webp", caption: "Between sessions", w: 1544, h: 1032 },
  { src: "/gallery/lunch.webp", caption: "Lunch, finally", w: 1376, h: 1032 },
  { src: "/gallery/closing.webp", caption: "Closing ceremony", w: 1548, h: 1032 },
];
