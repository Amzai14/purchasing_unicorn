export function normalizeIdValue(candidate) {
  if (!candidate) {
    return null;
  }

  if (typeof candidate === "string") {
    const trimmed = candidate.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof candidate === "number" || typeof candidate === "bigint") {
    return candidate.toString();
  }

  if (typeof candidate === "object") {
    if (typeof candidate["#text"] === "string" && candidate["#text"].trim()) {
      return candidate["#text"].trim();
    }

    if (typeof candidate.text === "string" && candidate.text.trim()) {
      return candidate.text.trim();
    }

    if (typeof candidate.value === "string" && candidate.value.trim()) {
      return candidate.value.trim();
    }

    if (typeof candidate.toHexString === "function") {
      const hex = candidate.toHexString();
      if (typeof hex === "string" && hex.trim()) {
        return hex.trim();
      }
    }

    if (typeof candidate.id === "string" && candidate.id.trim()) {
      return candidate.id.trim();
    }

    if (typeof candidate.toString === "function") {
      const asString = candidate.toString();
      if (typeof asString === "string" && asString && asString !== "[object Object]") {
        return asString;
      }
    }
  }

  return null;
}

export function resolveArticleId(article) {
  if (!article || typeof article !== "object") {
    return null;
  }

  const candidates = [
    article._modalArticleId,
    article.articleId,
    article._id,
    article.id,
    article.guid,
    article.hash,
    article.link,
    article.url,
    article.googleNewsLink
  ];

  for (const candidate of candidates) {
    const normalized = normalizeIdValue(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return null;
}

export function resolveArticleKey(article, index) {
  const id = resolveArticleId(article);
  if (id) {
    return id;
  }

  const title = typeof article?.title === "string" ? article.title.trim() : "";
  if (title) {
    return `${title}-${index}`;
  }

  return `article-${index}`;
}
