-- Antes desta migração só existiam Crianças de seed e de teste (o cadastro chega nela, #15), e ainda não
-- havia produção. Elas saem para as colunas obrigatórias entrarem; rode `pnpm db:seed` de novo no banco local.
DELETE FROM "children";--> statement-breakpoint
ALTER TABLE "children" ADD COLUMN "birth_year" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "children" ADD COLUMN "avatar_tone" text NOT NULL;--> statement-breakpoint
ALTER TABLE "children" ADD COLUMN "photo_key" text;