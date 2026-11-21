// Display metadata per content type. Class strings are written out in full
// so Tailwind can detect them.
export const TYPES = {
	publication: { label: "Publication", plural: "Publications", dot: "bg-sky-500", chip: "bg-sky-600 text-white" },
	project: { label: "Project", plural: "Projects", dot: "bg-emerald-500", chip: "bg-emerald-600 text-white" },
	art: { label: "Art", plural: "Art", dot: "bg-fuchsia-500", chip: "bg-fuchsia-600 text-white" },
	other: { label: "Other", plural: "Other", dot: "bg-amber-500", chip: "bg-amber-500 text-white" },
} as const;

export type EntryType = keyof typeof TYPES;
