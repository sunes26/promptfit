import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0033_board_search_images.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0033 board search + images (static)", () => {
  it("search RPC runs as the caller so board_posts RLS still applies, and rechecks visibility", () => {
    const fn = CODE.slice(CODE.indexOf("create function public.board_search_posts"), CODE.indexOf("revoke all on function public.board_search_posts"));
    expect(fn).toContain("security invoker");
    expect(fn).toContain("set search_path = ''");
    expect(fn).toContain("p.status = 'visible'");
    expect(fn).not.toContain("security definer");
  });

  it("escapes LIKE wildcards and caps terms and length", () => {
    expect(CODE).toContain(`replace(replace(replace(t.term, '\\', '\\\\'), '%', '\\%'), '_', '\\_')`);
    expect(CODE).toContain("[1:5]");
    expect(CODE).toContain("between 1 and 50");
  });

  it("indexes only visible posts with pg_trgm in the extensions schema", () => {
    expect(CODE).toContain("create extension if not exists pg_trgm with schema extensions;");
    expect(CODE).toMatch(/using gin \(title extensions\.gin_trgm_ops\) where status = 'visible'/);
    expect(CODE).toMatch(/using gin \(body extensions\.gin_trgm_ops\) where status = 'visible'/);
  });

  it("keeps the image bucket private with size and type limits", () => {
    expect(CODE).toMatch(
      /values \('board-images', 'board-images', false, 5242880, array\['image\/jpeg', 'image\/png', 'image\/webp', 'image\/gif'\]\)/,
    );
  });

  it("lets members write only their own unattached rows and own folder", () => {
    expect(CODE).toContain("grant insert (id, owner_id, ext, bytes) on public.board_images to authenticated;");
    expect(CODE).toMatch(/board_images_insert_own[\s\S]*owner_id = \(select auth\.uid\(\)\)[\s\S]*post_id is null/);
    expect(CODE).toMatch(/\(storage\.foldername\(name\)\)\[1\] = \(select auth\.uid\(\)\)::text/);
    expect(CODE).not.toMatch(/grant (update|delete)[^;]*board_images/);
  });

  it("shows images only to the owner or while the attached post is visible", () => {
    expect(CODE).toMatch(
      /board_images_select_readable[\s\S]*owner_id = \(select auth\.uid\(\)\)[\s\S]*p\.status = 'visible'/,
    );
  });

  it("attaches only the author's own images, at most 10 per post", () => {
    const fn = CODE.slice(CODE.indexOf("create function private.attach_board_images"), CODE.indexOf("create trigger board_posts_attach_images"));
    expect(fn).toContain("[1:10]");
    expect(fn).toContain("owner_id = new.author_id");
    expect(fn).toContain("post_id is null");
  });
});
