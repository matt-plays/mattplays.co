import { redirect } from "next/navigation";

/**
 * The snake prototype was promoted to the home page, so this is only here to
 * keep the URL it was reviewed at from 404ing. Safe to delete.
 */
export default function HomeTest() {
  redirect("/");
}
