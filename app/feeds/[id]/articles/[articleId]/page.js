import FeedArticlesClient from "../../FeedArticlesClient";

export default function FeedArticleModalPage({ params }) {
  return (
    <FeedArticlesClient
      feedId={params.id}
      articleId={params.articleId}
      showHeader
    />
  );
}
