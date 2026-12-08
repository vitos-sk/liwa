/** Bildauswahl für Beiträge (bis eigene Fotos hochgeladen werden können). */
export const PHOTO_LIBRARY = [
  { src: "/photos/schnitt.jpg", label: "Schnitt" },
  { src: "/photos/damen.jpg", label: "Damen" },
  { src: "/photos/barber.jpg", label: "Barber" },
  { src: "/photos/barber-fenster.jpg", label: "Barber am Fenster" },
  { src: "/photos/fade.jpg", label: "Fade" },
  { src: "/photos/blond.jpg", label: "Blond / Farbe" },
  { src: "/photos/pflege.jpg", label: "Pflege" },
  { src: "/photos/salon.jpg", label: "Salon" },
  { src: "/photos/scheren.jpg", label: "Scheren" },
  { src: "/photos/werkzeug.jpg", label: "Werkzeug" },
] as const;

export const isLibraryPhoto = (src: string | null | undefined) => PHOTO_LIBRARY.some((p) => p.src === src);

const dateFmt = new Intl.DateTimeFormat("de-DE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Berlin",
});
export const formatPostDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : "");
