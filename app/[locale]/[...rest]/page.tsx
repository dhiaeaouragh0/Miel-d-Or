import { notFound } from "next/navigation";

/** Any address that does not exist gets the shop's own 404 page. */
export default function UnknownPage() {
  notFound();
}
