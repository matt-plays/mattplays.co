import { NextResponse } from "next/server";
import { siteIndexText } from "@/lib/markdown/llms";

/*
 * llms.txt — the front door for anything reading rather than looking.
 *
 * It says what the site is, how to get the markdown edition of any page,
 * and lists every page that has one. An agent that reads this needs nothing
 * else to crawl the whole site in markdown. The words are written in
 * lib/markdown/llms.ts.
 */

export const revalidate = 3600;

export async function GET() {
  return new NextResponse(await siteIndexText(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
