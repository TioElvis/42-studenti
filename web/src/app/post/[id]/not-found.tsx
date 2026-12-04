import { NotFoundContent } from "@/components/not-found-content";

/** Malformed post links (e.g. /post/abc) get the same screen as a missing post. */
export default function PostNotFound() {
  return <NotFoundContent variant="post" />;
}
