import FeedArticlesClient from "./FeedArticlesClient";

export default function FeedArticlesPage({ params }) {
  return <FeedArticlesClient feedId={params.id} showHeader />;
}
