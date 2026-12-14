import { redirect } from "next/navigation";
export default function LegacyAccountRedirect(){redirect("/login?error=pos_access");}