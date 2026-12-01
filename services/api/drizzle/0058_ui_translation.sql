CREATE TABLE "ui_translation" (
	"lang" text NOT NULL,
	"hash" text NOT NULL,
	"source" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ui_translation_lang_hash_pk" PRIMARY KEY("lang","hash")
);
