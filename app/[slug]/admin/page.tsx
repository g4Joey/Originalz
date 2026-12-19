import { redirect } from "next/navigation";

/** /<store>/admin is a natural guess for the admin; send it to the real one. */
export default function StoreAdminRedirect() {
  redirect("/admin");
}
