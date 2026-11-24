import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const index = defineCollection({
	loader: glob({ pattern: "**/index.md", base: "./src/content/index" }),
	schema: ({ image }) => z.object({
		title: z.string(),
		titleBrief: z.string().optional(),
		type: z.enum(["publication", "project", "art", "other"]),
		description: z.string().optional(),
		year: z.number(),
		month: z.number().min(1).max(12).default(1),
		day: z.number().min(1).max(31).optional(),
		tags: z.array(z.string()).default([]),
		links: z.record(z.string()).default({}),
		// Frontmatter gives a root-relative path (src/content/index/projects/X/hero.png);
		// the image lives beside index.md, so resolve it by filename relative to the entry.
		image: z
			.preprocess((v) => (typeof v === "string" ? `./${v.split("/").pop()}` : v), image())
			.optional(),
		// Art only: sketch files (next to index.md) run in order on /art/<slug>, after p5
		// and the shared /art/lib/util.js + colors.js. `libs` adds optional shared scripts.
		sketch: z.array(z.string()).optional(),
		libs: z.array(z.enum(["quadtree", "perlin", "rampensau", "modfield"])).default([]),
		variant: z.string().default("default"),
		featured: z.boolean().default(false),
		publicationMetadata: z
			.object({
				authors: z.array(z.string()).default([]),
				venue: z.string().optional(),
				special: z.string().optional(),
				abstract: z.string().optional(),
			})
			.optional(),
	}),
});

export const collections = { index };
