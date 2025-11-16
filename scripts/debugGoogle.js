import { load } from "cheerio";

async function main() {
  const url =
    "https://news.google.com/rss/articles/CBMiXkFVX3lxTE9seVhkWXZoc2c3UkNvRDh3UUJ6UVp3VjhYZE5NVy1KemdtZ2lXLVFhaGhhdFdDNXZPczY4bzJhTndwZ1NLeWZpXy05bVktbmt1NGE0Z0lvcFVId2k5V3fSAWNBVV95cUxQOE5Xa3BWTi1jQzVOMWRDNWdJaXkyWmlNeE5KVi1ISkxWVmtVLXZYWlphUVFPcUxzLXlpUVVyaENqeFNBQU10THVwd3hHZzBieWhBMHhnNDJWdXp0NUZvN2czdWM?oc=5";

  const resp = await fetch(url);
  const html = await resp.text();
  console.log("HTML length", html.length);

  const escapedMatches = Array.from(
    new Set(
      (html.match(new RegExp("https:\\\\/\\\\/[^\"\\\\]+", "g")) || []).map(
        (raw) => raw.replace(/\\u0026/g, "&")
      )
    )
  );

  console.log(
    "Escaped matches (non-google)",
    escapedMatches.filter((m) => !m.includes("google.com")).slice(0, 10)
  );

  const normalized = html
    .replace(/\\u003c/g, "<")
    .replace(/\\u003e/g, ">")
    .replace(/\\u003d/g, "=")
    .replace(/\\u0026/g, "&")
    .replace(/\\u0027/g, "'")
    .replace(/\\\//g, "/");

  const $ = load(normalized);
  $("script").each((idx, el) => {
    const text = $(el).html();
    if (!text) return;
    if (text.includes("http")) {
      const urls = Array.from(
        new Set(
          (
            text.match(new RegExp("https?:\\/\\/[^\"\\\\]+", "g")) || []
          ).filter((m) => !m.includes("google.com"))
        )
      );
      if (urls.length > 0) {
        console.log("script", idx, "urls", urls.slice(0, 5));
      }
    }
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
