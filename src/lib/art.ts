import type { CollectionEntry } from "astro:content";

type Entry = CollectionEntry<"index">;

/** Entries that get their own /art/<slug> page running a p5 sketch. */
export const hasSketch = (entry: Entry) => entry.data.type === "art" && !!entry.data.sketch?.length;

/** URL slug for an art page, from its folder name (e.g. art/treeshadows -> treeshadows). */
export const artSlug = (entry: Entry) => entry.id.split("/").pop()!;

/** Newest first. */
export const byRecency = (a: Entry, b: Entry) =>
	b.data.year - a.data.year || b.data.month - a.data.month || (b.data.day ?? 0) - (a.data.day ?? 0);

export const formatDate = ({ year, month, day }: Entry["data"]) =>
	new Date(year, month - 1, day ?? 1).toLocaleString("en-US", {
		month: "short",
		...(day ? { day: "numeric" } : {}),
		year: "numeric",
	});
